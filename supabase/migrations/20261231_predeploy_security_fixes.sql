-- ============================================================================
-- NYXDRIPSTORE — Pre-Deployment Security & Integrity Fixes Migration
--   FIX 1: Replace unreliable `current_user` checks inside SECURITY DEFINER
--          triggers (`prevent_profile_role_escalation` & `protect_coupon_used_count`)
--          with SECURITY INVOKER + JWT claim / session / current_user validation.
--   FIX 2: Enforce `COALESCE(is_visible, true)` inside legacy
--          `public.calculate_order_totals(jsonb)` while preserving ₹99/unit shipping.
--   FIX 3: Provide transactional atomic `public.batch_update_stock_quantities(jsonb)`
--          RPC for admin-only bulk inventory updates.
--   FIX 4: Explicitly set `security_invoker = false` on `public.public_products`
--          where supported by PostgreSQL (15+).
--
-- Strictly idempotent and non-destructive. Does not overwrite previous migrations.
-- Run inside: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- Ensure visibility column exists for standalone idempotency (matches prior upgrade migration).
alter table public.products
  add column if not exists is_visible boolean not null default true;

-- ============================================================================
-- 1. FIX 1 — SECURE ROLE-CHANGE & COUPON `used_count` PROTECTION TRIGGERS
-- ============================================================================
-- Important: Triggers below use `security invoker` so `current_user` reflects the
-- actual executing role, AND also validate PostgREST JWT role claims so even calls
-- routed through a SECURITY DEFINER function cannot bypass restrictions when the
-- request originates from an `anon` or `authenticated` JWT.

create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_session_role text := lower(coalesce(current_setting('role', true), ''));
  v_jwt_role text;
  v_claims_raw text;
  v_is_trusted boolean := false;
begin
  if new.role is not distinct from old.role then
    return new;
  end if;

  v_jwt_role := lower(nullif(trim(coalesce(current_setting('request.jwt.claim.role', true), '')), ''));
  if v_jwt_role is null then
    v_claims_raw := nullif(trim(coalesce(current_setting('request.jwt.claims', true), '')), '');
    if v_claims_raw is not null then
      begin
        v_jwt_role := lower(nullif(trim(coalesce(v_claims_raw::jsonb ->> 'role', '')), ''));
      exception when others then
        v_jwt_role := 'invalid';
      end;
    end if;
  end if;

  -- If a PostgREST JWT claim is present, allow strictly only `service_role`.
  if v_jwt_role is not null then
    v_is_trusted := (v_jwt_role = 'service_role');
  elsif current_user in ('anon', 'authenticated')
     or v_session_role in ('anon', 'authenticated')
     or session_user in ('anon', 'authenticated', 'authenticator')
  then
    v_is_trusted := false;
  else
    -- Direct SQL editor / migration owner / Supabase Auth admin / service_role session.
    v_is_trusted :=
      current_user in ('postgres', 'supabase_admin', 'supabase_auth_admin', 'service_role')
      and session_user in ('postgres', 'supabase_admin', 'supabase_auth_admin', 'service_role');
  end if;

  if not v_is_trusted then
    raise exception 'Role cannot be changed by client users.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_role_escalation on public.profiles;
create trigger trg_prevent_profile_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_role_escalation();

-- Protect `public.coupons.used_count` on both INSERT and UPDATE (guarded safely if table exists).
do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'coupons'
  ) then
    execute $fn$
      create or replace function public.protect_coupon_used_count()
      returns trigger
      language plpgsql
      security invoker
      set search_path = public
      as $body$
      declare
        v_session_role text := lower(coalesce(current_setting('role', true), ''));
        v_jwt_role text;
        v_claims_raw text;
        v_is_trusted boolean := false;
      begin
        if tg_op = 'INSERT' and coalesce(new.used_count, 0) = 0 then
          return new;
        end if;
        if tg_op = 'UPDATE' and new.used_count is not distinct from old.used_count then
          return new;
        end if;

        v_jwt_role := lower(nullif(trim(coalesce(current_setting('request.jwt.claim.role', true), '')), ''));
        if v_jwt_role is null then
          v_claims_raw := nullif(trim(coalesce(current_setting('request.jwt.claims', true), '')), '');
          if v_claims_raw is not null then
            begin
              v_jwt_role := lower(nullif(trim(coalesce(v_claims_raw::jsonb ->> 'role', '')), ''));
            exception when others then
              v_jwt_role := 'invalid';
            end;
          end if;
        end if;

        -- If a PostgREST JWT claim is present, allow strictly only `service_role`.
        -- This preserves `redeem_discount_code()` executed via `service_role` while
        -- blocking direct or wrapped edits by `anon` / `authenticated` (including admins).
        if v_jwt_role is not null then
          v_is_trusted := (v_jwt_role = 'service_role');
        elsif current_user in ('anon', 'authenticated')
           or v_session_role in ('anon', 'authenticated')
           or session_user in ('anon', 'authenticated', 'authenticator')
        then
          v_is_trusted := false;
        else
          -- Direct SQL editor / migration owner / service_role session.
          v_is_trusted :=
            current_user in ('postgres', 'supabase_admin', 'service_role')
            and session_user in ('postgres', 'supabase_admin', 'service_role');
        end if;

        if not v_is_trusted then
          raise exception 'Coupon used_count is managed strictly server-side.';
        end if;

        return new;
      end;
      $body$;
    $fn$;

    execute 'drop trigger if exists trg_protect_coupon_used_count on public.coupons;';
    execute 'create trigger trg_protect_coupon_used_count
      before insert or update on public.coupons
      for each row execute function public.protect_coupon_used_count();';
  end if;
end;
$$;

-- ============================================================================
-- 2. FIX 2 — REJECT HIDDEN PRODUCTS IN LEGACY `calculate_order_totals`
-- ============================================================================
-- Preserves exact ₹99 per-product-unit delivery rule and return JSON contract.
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
  v_is_visible boolean;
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

-- ============================================================================
-- 3. FIX 4 — ATOMIC TRANSACTIONAL BULK INVENTORY UPDATE RPC (ADMIN ONLY)
-- ============================================================================
-- Updates every supplied SKU inside a single database transaction. Any invalid
-- payload, duplicate ID, missing product, or unauthorized caller raises an
-- exception and rolls back the entire batch cleanly.
create or replace function public.batch_update_stock_quantities(p_updates jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_id text;
  v_qty_raw text;
  v_qty_num numeric;
  v_qty integer;
  v_seen_ids text[] := array[]::text[];
  v_updated_count integer := 0;
  v_row_count integer := 0;
  v_now timestamptz := timezone('utc', now());
begin
  -- Strict server-side admin verification (never trusts client role flags).
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Unauthorized: administrator access is required.';
  end if;

  if p_updates is null or jsonb_typeof(p_updates) <> 'array' then
    raise exception 'Invalid stock update payload: expected a JSON array.';
  end if;

  if jsonb_array_length(p_updates) = 0 then
    raise exception 'Stock update payload cannot be empty.';
  end if;

  if jsonb_array_length(p_updates) > 500 then
    raise exception 'Too many items in one batch (maximum 500).';
  end if;

  -- Pass 1: Validate every entry before mutating any row.
  for v_item in select * from jsonb_array_elements(p_updates)
  loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'Each stock update entry must be a JSON object.';
    end if;

    if jsonb_typeof(v_item->'id') <> 'string' then
      raise exception 'Each stock update entry must include a string product id.';
    end if;
    v_id := trim(v_item->>'id');
    if v_id = '' then
      raise exception 'Product id cannot be blank.';
    end if;

    if v_id = any(v_seen_ids) then
      raise exception 'Duplicate product id in batch update: %.', v_id;
    end if;
    v_seen_ids := array_append(v_seen_ids, v_id);

    if jsonb_typeof(v_item->'stock_quantity') <> 'number' then
      raise exception 'Stock quantity for product % must be a number.', v_id;
    end if;

    v_qty_raw := v_item->>'stock_quantity';
    v_qty_num := v_qty_raw::numeric;

    if v_qty_num < 0 or v_qty_num > 1000000 or v_qty_num <> trunc(v_qty_num) then
      raise exception 'Stock quantity for product % must be a whole integer between 0 and 1000000.', v_id;
    end if;
  end loop;

  -- Pass 2: Execute updates atomically (any missing product rolls back the entire call).
  for v_item in select * from jsonb_array_elements(p_updates)
  loop
    v_id := trim(v_item->>'id');
    v_qty := (v_item->>'stock_quantity')::numeric::integer;

    update public.products
    set stock_quantity = v_qty,
        updated_at = v_now
    where id = v_id;

    get diagnostics v_row_count = row_count;
    if v_row_count = 0 then
      raise exception 'Product not found for stock update: %.', v_id;
    end if;

    v_updated_count := v_updated_count + 1;
  end loop;

  return jsonb_build_object(
    'ok', true,
    'updated_count', v_updated_count
  );
end;
$$;

revoke execute on function public.batch_update_stock_quantities(jsonb) from public, anon;
grant execute on function public.batch_update_stock_quantities(jsonb) to authenticated;

-- ============================================================================
-- 4. EXPLICIT `security_invoker = false` ON `public.public_products` (PG 15+)
-- ============================================================================
-- Ensures anonymous storefront queries keep reading safe public columns
-- (never raw `stock_quantity`) while `public.products` stays admin-only.
do $$
begin
  if exists (
    select 1
    from pg_views
    where schemaname = 'public'
      and viewname = 'public_products'
  ) then
    begin
      execute 'alter view public.public_products set (security_invoker = false);';
    exception
      when undefined_parameter or invalid_parameter_value or syntax_error or feature_not_supported then
        -- Older PostgreSQL versions default views to owner privileges.
        null;
    end;
  end if;
end;
$$;
