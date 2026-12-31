-- ============================================================================
-- NYXDRIPSTORE — Admin Upgrade Migration:
--   1. Product visibility (`is_visible`) + safe `public_products` view update
--   2. Supabase Storage bucket `product-images` with admin-only write RLS
--   3. Inventory auto-deduction trigger on order confirmation (negative-safe)
--   4. Referral / Discount Codes (`public.coupons`, `public.coupon_redemptions`)
--   5. Server-side validation RPCs & atomic usage-limit enforcement
--
-- Strictly idempotent and non-destructive.
-- Run inside: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. PRODUCT VISIBILITY COLUMN & SAFE PUBLIC VIEW
-- ============================================================================
alter table public.products
  add column if not exists is_visible boolean not null default true;

create index if not exists idx_products_is_visible
  on public.products (is_visible);

-- Recreate public_products view so hidden products never appear on the storefront
-- and raw `stock_quantity` is NEVER exposed to public/customers.
create or replace view public.public_products as
select
  id,
  slug,
  sku,
  name,
  subtitle,
  category,
  price,
  original_price,
  currency,
  in_stock,
  is_featured,
  is_best_seller,
  is_new_arrival,
  release_order,
  images,
  description,
  care,
  created_at,
  updated_at
from public.products
where is_visible = true;

grant select on public.public_products to anon, authenticated;

-- ============================================================================
-- 2. SUPABASE STORAGE BUCKET: `product-images` (Admin Upload / Public Read)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880, -- 5 MB max per image
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

-- Storage RLS policies on storage.objects
drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read"
  on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

-- ============================================================================
-- 3. AUTOMATIC STOCK DEDUCTION ON ORDER FULFILLMENT (Negative-Safe & Idempotent)
-- ============================================================================
alter table public.orders
  add column if not exists stock_deducted boolean not null default false,
  add column if not exists coupon_code text,
  add column if not exists coupon_id uuid;

create or replace function public.handle_order_stock_sync()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item record;
  v_updated integer;
begin
  -- Deduct stock atomically once when order enters confirmed/preparing/in_transit/delivered
  if (not coalesce(old.stock_deducted, false))
     and new.order_status in ('confirmed', 'preparing', 'in_transit', 'delivered')
     and old.order_status is distinct from new.order_status
  then
    for v_item in
      select product_id, sum(quantity)::integer as qty
      from public.order_items
      where order_id = new.id
        and product_id is not null
      group by product_id
    loop
      update public.products
      set stock_quantity = stock_quantity - v_item.qty,
          updated_at = timezone('utc', now())
      where id = v_item.product_id
        and stock_quantity >= v_item.qty;

      get diagnostics v_updated = row_count;
      if v_updated = 0 then
        raise exception 'Insufficient stock to fulfill product %.', v_item.product_id;
      end if;
    end loop;

    new.stock_deducted := true;
  end if;

  -- Restore stock once if a previously deducted order is cancelled
  if coalesce(old.stock_deducted, false)
     and new.order_status = 'cancelled'
     and old.order_status is distinct from 'cancelled'
  then
    for v_item in
      select product_id, sum(quantity)::integer as qty
      from public.order_items
      where order_id = new.id
        and product_id is not null
      group by product_id
    loop
      update public.products
      set stock_quantity = stock_quantity + v_item.qty,
          updated_at = timezone('utc', now())
      where id = v_item.product_id;
    end loop;

    new.stock_deducted := false;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_order_stock_sync on public.orders;
create trigger trg_order_stock_sync
  before update of order_status on public.orders
  for each row execute function public.handle_order_stock_sync();

-- ============================================================================
-- 4. REFERRAL & DISCOUNT CODES TABLES
-- ============================================================================
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  description text not null default '',
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  min_order_amount integer not null default 0 check (min_order_amount >= 0),
  max_discount_amount integer check (max_discount_amount is null or max_discount_amount >= 0),
  total_usage_limit integer check (total_usage_limit is null or total_usage_limit > 0),
  per_customer_usage_limit integer check (per_customer_usage_limit is null or per_customer_usage_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint coupons_percentage_range check (
    discount_type <> 'percentage' or (discount_value >= 1 and discount_value <= 100)
  ),
  constraint coupons_code_format check (
    code = upper(trim(code)) and code ~ '^[A-Z0-9_-]{3,32}$'
  ),
  constraint coupons_date_range check (
    expires_at is null or starts_at is null or expires_at > starts_at
  )
);

-- Enforce case-insensitive uniqueness on discount code
create unique index if not exists idx_coupons_code_upper
  on public.coupons (upper(code));

create index if not exists idx_coupons_active_expiry
  on public.coupons (is_active, expires_at);

drop trigger if exists trg_coupons_updated_at on public.coupons;
create trigger trg_coupons_updated_at
  before update on public.coupons
  for each row execute function public.set_updated_at();

-- Add FK on orders.coupon_id cleanly if missing
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'orders_coupon_id_fkey'
  ) then
    alter table public.orders
      add constraint orders_coupon_id_fkey
      foreign key (coupon_id) references public.coupons(id) on delete set null;
  end if;
end;
$$;

-- Redemption audit ledger (tracks per-customer usage & prevents double redemption)
create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons(id) on delete restrict,
  code text not null,
  user_id uuid references auth.users(id) on delete set null,
  customer_email text not null default '',
  order_id uuid references public.orders(id) on delete set null,
  subtotal_amount integer not null check (subtotal_amount >= 0),
  discount_amount integer not null check (discount_amount >= 0),
  redeemed_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_coupon_redemptions_coupon_id
  on public.coupon_redemptions (coupon_id);
create index if not exists idx_coupon_redemptions_user_id
  on public.coupon_redemptions (coupon_id, user_id) where user_id is not null;
create index if not exists idx_coupon_redemptions_email
  on public.coupon_redemptions (coupon_id, lower(customer_email)) where customer_email <> '';
create unique index if not exists idx_coupon_redemptions_order_unique
  on public.coupon_redemptions (order_id) where order_id is not null;

-- Prevent clients from tampering with used_count directly on UPDATE unless admin explicitly keeps/resets?
-- Better: disallow arbitrary direct changes to used_count from non-server roles except keeping old value.
create or replace function public.protect_coupon_used_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_user not in ('postgres', 'supabase_admin', 'service_role') then
    new.used_count := old.used_count;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_coupon_used_count on public.coupons;
create trigger trg_protect_coupon_used_count
  before update on public.coupons
  for each row execute function public.protect_coupon_used_count();

-- ============================================================================
-- 5. STRICT RLS ON COUPONS & REDEMPTIONS
-- ============================================================================
alter table public.coupons enable row level security;
alter table public.coupon_redemptions enable row level security;

revoke all on public.coupons from anon, authenticated;
grant select, insert, update, delete on public.coupons to authenticated;

drop policy if exists "coupons_admin_select" on public.coupons;
create policy "coupons_admin_select"
  on public.coupons for select
  using (public.is_admin());

drop policy if exists "coupons_admin_insert" on public.coupons;
create policy "coupons_admin_insert"
  on public.coupons for insert
  with check (public.is_admin());

drop policy if exists "coupons_admin_update" on public.coupons;
create policy "coupons_admin_update"
  on public.coupons for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "coupons_admin_delete" on public.coupons;
create policy "coupons_admin_delete"
  on public.coupons for delete
  using (public.is_admin());

-- Redemptions: admins can inspect all; customers can read only their own; NO direct client writes
revoke all on public.coupon_redemptions from anon, authenticated;
grant select on public.coupon_redemptions to authenticated;

drop policy if exists "coupon_redemptions_select_own_or_admin" on public.coupon_redemptions;
create policy "coupon_redemptions_select_own_or_admin"
  on public.coupon_redemptions for select
  using (public.is_admin() or auth.uid() = user_id);

-- ============================================================================
-- 6. SERVER-SIDE DISCOUNT VALIDATION & ATOMIC REDEMPTION RPCs
-- ============================================================================

-- Internal helper to compute real cart subtotal + delivery (₹99/unit) from DB prices
create or replace function public.internal_compute_cart_subtotal(p_items jsonb)
returns table (
  item_count integer,
  subtotal integer
)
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
  v_is_visible boolean;
  v_item_count integer := 0;
  v_subtotal integer := 0;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    return query select 0, 0;
    return;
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
      raise exception 'Quantity must be between 1 and 100.';
    end if;

    select p.price, p.in_stock, p.is_visible
      into v_price, v_in_stock, v_is_visible
    from public.products p
    where p.id = v_product_id;

    if not found or not coalesce(v_is_visible, true) then
      raise exception 'Product not available: %.', v_product_id;
    end if;

    if not v_in_stock then
      raise exception 'Product is currently out of stock: %.', v_product_id;
    end if;

    v_item_count := v_item_count + v_qty;
    v_subtotal := v_subtotal + (v_price * v_qty);
  end loop;

  return query select v_item_count, v_subtotal;
end;
$$;

revoke execute on function public.internal_compute_cart_subtotal(jsonb) from public, anon, authenticated;

-- Public validation RPC (used by Cart & Checkout Apply button).
-- NEVER trusts client-supplied subtotal or discount amounts.
create or replace function public.validate_discount_code(
  p_code text,
  p_items jsonb,
  p_customer_email text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_coupon public.coupons%rowtype;
  v_now timestamptz := timezone('utc', now());
  v_item_count integer := 0;
  v_subtotal integer := 0;
  v_delivery_per_item constant integer := 99;
  v_delivery integer := 0;
  v_discount integer := 0;
  v_cust_uses integer := 0;
  v_email text := lower(trim(coalesce(p_customer_email, '')));
begin
  if v_code = '' or v_code !~ '^[A-Z0-9_-]{3,32}$' then
    return jsonb_build_object('valid', false, 'reason', 'Invalid discount code.');
  end if;

  select c.item_count, c.subtotal
    into v_item_count, v_subtotal
  from public.internal_compute_cart_subtotal(p_items) c;

  if v_item_count <= 0 or v_subtotal <= 0 then
    return jsonb_build_object('valid', false, 'reason', 'Add an in-stock item before applying a code.');
  end if;

  v_delivery := v_item_count * v_delivery_per_item;

  select * into v_coupon
  from public.coupons
  where upper(code) = v_code
  limit 1;

  if not found then
    return jsonb_build_object('valid', false, 'reason', 'Invalid discount code.');
  end if;

  if not v_coupon.is_active then
    return jsonb_build_object('valid', false, 'reason', 'This discount code is currently inactive.');
  end if;

  if v_coupon.starts_at is not null and v_now < v_coupon.starts_at then
    return jsonb_build_object('valid', false, 'reason', 'This discount code is not active yet.');
  end if;

  if v_coupon.expires_at is not null and v_now > v_coupon.expires_at then
    return jsonb_build_object('valid', false, 'reason', 'This discount code has expired.');
  end if;

  if v_coupon.total_usage_limit is not null and v_coupon.used_count >= v_coupon.total_usage_limit then
    return jsonb_build_object('valid', false, 'reason', 'This discount code has reached its usage limit.');
  end if;

  if v_coupon.per_customer_usage_limit is not null then
    if auth.uid() is not null then
      select count(*)::integer into v_cust_uses
      from public.coupon_redemptions r
      where r.coupon_id = v_coupon.id
        and r.user_id = auth.uid();
    elsif v_email <> '' then
      select count(*)::integer into v_cust_uses
      from public.coupon_redemptions r
      where r.coupon_id = v_coupon.id
        and lower(r.customer_email) = v_email;
    end if;

    if v_cust_uses >= v_coupon.per_customer_usage_limit then
      return jsonb_build_object('valid', false, 'reason', 'You have already reached the usage limit for this code.');
    end if;
  end if;

  if v_subtotal < v_coupon.min_order_amount then
    return jsonb_build_object(
      'valid', false,
      'reason', format('Minimum order amount of ₹%s is required for this code.', v_coupon.min_order_amount)
    );
  end if;

  if v_coupon.discount_type = 'percentage' then
    v_discount := floor((v_subtotal::numeric * v_coupon.discount_value::numeric) / 100.0)::integer;
  else
    v_discount := v_coupon.discount_value;
  end if;

  if v_coupon.max_discount_amount is not null then
    v_discount := least(v_discount, v_coupon.max_discount_amount);
  end if;

  v_discount := greatest(0, least(v_subtotal, v_discount));

  return jsonb_build_object(
    'valid', true,
    'code', v_coupon.code,
    'discount_type', v_coupon.discount_type,
    'discount_value', v_coupon.discount_value,
    'min_order_amount', v_coupon.min_order_amount,
    'max_discount_amount', v_coupon.max_discount_amount,
    'item_count', v_item_count,
    'delivery_per_item', v_delivery_per_item,
    'subtotal', v_subtotal,
    'discount_amount', v_discount,
    'delivery_charge', v_delivery,
    'total_amount', greatest(0, v_subtotal - v_discount) + v_delivery
  );
end;
$$;

grant execute on function public.validate_discount_code(text, jsonb, text) to anon, authenticated;

-- Combined totals verification RPC preserving ₹99/unit delivery + server-verified code
create or replace function public.calculate_order_totals_with_code(
  p_items jsonb,
  p_code text default null,
  p_customer_email text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_item_count integer := 0;
  v_subtotal integer := 0;
  v_delivery_per_item constant integer := 99;
  v_delivery integer := 0;
  v_check jsonb;
begin
  if trim(coalesce(p_code, '')) <> '' then
    v_check := public.validate_discount_code(p_code, p_items, p_customer_email);
    if coalesce((v_check->>'valid')::boolean, false) then
      return jsonb_build_object(
        'item_count', (v_check->>'item_count')::integer,
        'delivery_per_item', v_delivery_per_item,
        'subtotal', (v_check->>'subtotal')::integer,
        'discount_amount', (v_check->>'discount_amount')::integer,
        'discount_code', v_check->>'code',
        'discount_valid', true,
        'discount_reason', null,
        'delivery_charge', (v_check->>'delivery_charge')::integer,
        'total_amount', (v_check->>'total_amount')::integer
      );
    end if;
  end if;

  select c.item_count, c.subtotal
    into v_item_count, v_subtotal
  from public.internal_compute_cart_subtotal(p_items) c;

  v_delivery := v_item_count * v_delivery_per_item;

  return jsonb_build_object(
    'item_count', v_item_count,
    'delivery_per_item', v_delivery_per_item,
    'subtotal', v_subtotal,
    'discount_amount', 0,
    'discount_code', null,
    'discount_valid', case when trim(coalesce(p_code, '')) = '' then null else false end,
    'discount_reason', case when trim(coalesce(p_code, '')) = '' then null else v_check->>'reason' end,
    'delivery_charge', v_delivery,
    'total_amount', case when v_subtotal > 0 then v_subtotal + v_delivery else 0 end
  );
end;
$$;

grant execute on function public.calculate_order_totals_with_code(jsonb, text, text) to anon, authenticated;

-- Atomic server-only redemption function (called ONLY from trusted backend / service_role
-- after payment verification). Uses row locking (`FOR UPDATE`) to prevent race conditions.
create or replace function public.redeem_discount_code(
  p_code text,
  p_order_id uuid,
  p_user_id uuid,
  p_customer_email text,
  p_subtotal integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_coupon public.coupons%rowtype;
  v_now timestamptz := timezone('utc', now());
  v_cust_uses integer := 0;
  v_discount integer := 0;
  v_email text := lower(trim(coalesce(p_customer_email, '')));
begin
  if p_subtotal is null or p_subtotal <= 0 then
    raise exception 'Invalid order subtotal for coupon redemption.';
  end if;

  select * into v_coupon
  from public.coupons
  where upper(code) = v_code
  for update;

  if not found then
    raise exception 'Invalid discount code.';
  end if;
  if not v_coupon.is_active then
    raise exception 'This discount code is inactive.';
  end if;
  if v_coupon.starts_at is not null and v_now < v_coupon.starts_at then
    raise exception 'This discount code is not active yet.';
  end if;
  if v_coupon.expires_at is not null and v_now > v_coupon.expires_at then
    raise exception 'This discount code has expired.';
  end if;
  if v_coupon.total_usage_limit is not null and v_coupon.used_count >= v_coupon.total_usage_limit then
    raise exception 'This discount code has reached its total usage limit.';
  end if;
  if p_subtotal < v_coupon.min_order_amount then
    raise exception 'Minimum order amount of ₹% not met.', v_coupon.min_order_amount;
  end if;

  if v_coupon.per_customer_usage_limit is not null then
    select count(*)::integer into v_cust_uses
    from public.coupon_redemptions r
    where r.coupon_id = v_coupon.id
      and (
        (p_user_id is not null and r.user_id = p_user_id)
        or (v_email <> '' and lower(r.customer_email) = v_email)
      );
    if v_cust_uses >= v_coupon.per_customer_usage_limit then
      raise exception 'Per-customer usage limit reached for this code.';
    end if;
  end if;

  if v_coupon.discount_type = 'percentage' then
    v_discount := floor((p_subtotal::numeric * v_coupon.discount_value::numeric) / 100.0)::integer;
  else
    v_discount := v_coupon.discount_value;
  end if;

  if v_coupon.max_discount_amount is not null then
    v_discount := least(v_discount, v_coupon.max_discount_amount);
  end if;
  v_discount := greatest(0, least(p_subtotal, v_discount));

  insert into public.coupon_redemptions (
    coupon_id, code, user_id, customer_email, order_id, subtotal_amount, discount_amount
  ) values (
    v_coupon.id, v_coupon.code, p_user_id, v_email, p_order_id, p_subtotal, v_discount
  );

  update public.coupons
  set used_count = used_count + 1,
      updated_at = v_now
  where id = v_coupon.id;

  update public.orders
  set coupon_id = v_coupon.id,
      coupon_code = v_coupon.code,
      discount_total = v_discount
  where id = p_order_id;

  return jsonb_build_object(
    'ok', true,
    'coupon_id', v_coupon.id,
    'code', v_coupon.code,
    'discount_amount', v_discount
  );
end;
$$;

revoke execute on function public.redeem_discount_code(text, uuid, uuid, text, integer) from public, anon, authenticated;
grant execute on function public.redeem_discount_code(text, uuid, uuid, text, integer) to service_role;
