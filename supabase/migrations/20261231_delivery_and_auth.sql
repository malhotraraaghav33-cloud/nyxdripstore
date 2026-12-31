-- ============================================================================
-- NYXDRIPSTORE Migration:
--   1. Fixed ₹99 per-product delivery charge enforced on backend (orders & RPC)
--   2. Safe account-existence check RPC for strict Sign In vs Register flow
-- Run in Supabase Dashboard -> SQL Editor -> New Query.
-- Does NOT modify product information or payment/Razorpay integration.
-- ============================================================================

-- 1. Authoritative backend order total calculation RPC (₹99 per unit quantity)
--    Never trusts client-supplied prices or delivery charges.
--    Never exposes internal `stock_quantity`.
create or replace function public.calculate_order_totals(p_items jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_product_id text;
  v_qty integer;
  v_price integer;
  v_in_stock boolean;
  v_item_count integer := 0;
  v_subtotal integer := 0;
  v_delivery_per_item constant integer := 99;
  v_delivery_charge integer := 0;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    return jsonb_build_object(
      'item_count', 0,
      'delivery_per_item', v_delivery_per_item,
      'subtotal', 0,
      'delivery_charge', 0,
      'total_amount', 0
    );
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := trim(coalesce(v_item->>'product_id', ''));
    if v_product_id = '' then
      raise exception 'Invalid product_id in order items.';
    end if;

    begin
      v_qty := (v_item->>'quantity')::integer;
    exception when others then
      raise exception 'Invalid quantity for product %.', v_product_id;
    end;

    if v_qty is null or v_qty <= 0 or v_qty > 100 then
      raise exception 'Quantity must be between 1 and 100 for product %.', v_product_id;
    end if;

    select p.price, p.in_stock
      into v_price, v_in_stock
    from public.products p
    where p.id = v_product_id;

    if not found then
      raise exception 'Product not found: %.', v_product_id;
    end if;

    if not v_in_stock then
      raise exception 'Product is currently out of stock: %.', v_product_id;
    end if;

    v_item_count := v_item_count + v_qty;
    v_subtotal := v_subtotal + (v_price * v_qty);
  end loop;

  v_delivery_charge := v_item_count * v_delivery_per_item;

  return jsonb_build_object(
    'item_count', v_item_count,
    'delivery_per_item', v_delivery_per_item,
    'subtotal', v_subtotal,
    'delivery_charge', v_delivery_charge,
    'total_amount', v_subtotal + v_delivery_charge
  );
end;
$$;

grant execute on function public.calculate_order_totals(jsonb) to anon, authenticated;

-- 2. Enforce ₹99 per-product delivery charge & final amount on `orders` / `order_items`
create or replace function public.recompute_order_totals_from_items()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_qty integer := 0;
  v_subtotal integer := 0;
  v_delivery_charge integer := 0;
  v_delivery_per_item constant integer := 99;
begin
  v_order_id := coalesce(new.order_id, old.order_id);

  select coalesce(sum(oi.quantity), 0), coalesce(sum(oi.line_total), 0)
    into v_qty, v_subtotal
  from public.order_items oi
  where oi.order_id = v_order_id;

  v_delivery_charge := v_qty * v_delivery_per_item;

  update public.orders o
  set
    subtotal = v_subtotal,
    shipping_total = v_delivery_charge,
    total_amount = case
      when v_subtotal > 0 then greatest(0, v_subtotal - coalesce(o.discount_total, 0)) + v_delivery_charge
      else 0
    end,
    updated_at = timezone('utc', now())
  where o.id = v_order_id;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_recompute_order_totals_from_items on public.order_items;
create trigger trg_recompute_order_totals_from_items
  after insert or update or delete on public.order_items
  for each row execute function public.recompute_order_totals_from_items();

-- Guard direct updates to `orders` so `total_amount` always stays consistent with
-- `subtotal - discount_total + shipping_total` (and ₹99/unit when items exist).
create or replace function public.enforce_order_totals_consistency()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_qty integer := 0;
  v_subtotal integer := 0;
  v_delivery_per_item constant integer := 99;
begin
  if tg_op = 'UPDATE' then
    select coalesce(sum(oi.quantity), 0), coalesce(sum(oi.line_total), 0)
      into v_qty, v_subtotal
    from public.order_items oi
    where oi.order_id = new.id;

    if v_qty > 0 then
      new.subtotal := v_subtotal;
      new.shipping_total := v_qty * v_delivery_per_item;
    end if;
  end if;

  new.discount_total := greatest(0, coalesce(new.discount_total, 0));
  new.shipping_total := greatest(0, coalesce(new.shipping_total, 0));
  new.total_amount := case
    when new.subtotal > 0 then greatest(0, new.subtotal - new.discount_total) + new.shipping_total
    else 0
  end;

  return new;
end;
$$;

drop trigger if exists trg_enforce_order_totals_consistency on public.orders;
create trigger trg_enforce_order_totals_consistency
  before insert or update on public.orders
  for each row execute function public.enforce_order_totals_consistency();

-- 3. Strict Sign In check: returns ONLY a boolean (no PII, roles, or passwords)
--    so Sign In can distinguish an unregistered email ("Account not found. Please register first.")
--    from an incorrect password, without ever auto-creating accounts.
create or replace function public.check_account_exists(p_email text)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from auth.users u
    where lower(u.email) = lower(trim(coalesce(p_email, '')))
  );
$$;

grant execute on function public.check_account_exists(text) to anon, authenticated;
