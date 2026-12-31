-- ============================================================================
-- NYXDRIPSTORE — Fresh Supabase Database Schema, RLS Policies & Product Seed
-- Run this entire script inside: Supabase Dashboard -> SQL Editor -> New Query
-- Safe to re-run (idempotent where supported).
-- ============================================================================

-- 1. EXTENSIONS
create extension if not exists pgcrypto;

-- 2. SHARED UPDATED_AT TRIGGER FUNCTION
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ============================================================================
-- 3. TABLES
-- ============================================================================

-- 3A. PRODUCTS (internal stock_quantity is NEVER exposed to public/customers)
create table if not exists public.products (
  id text primary key,
  slug text not null unique,
  sku text not null unique,
  name text not null,
  subtitle text not null default '',
  category text not null check (
    category in (
      'necklaces',
      'cross-pendants',
      'bracelets',
      'rings',
      'earrings',
      'glasses',
      'wallets',
      'caps',
      'other-accessories'
    )
  ),
  price integer not null check (price >= 0),
  original_price integer check (original_price is null or original_price >= 0),
  currency text not null default 'INR' check (currency in ('INR', 'USD')),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  -- Automatically calculated availability flag
  in_stock boolean generated always as (stock_quantity > 0) stored,
  is_featured boolean not null default false,
  is_best_seller boolean not null default false,
  is_new_arrival boolean not null default false,
  release_order integer not null default 0,
  images jsonb not null default '[]'::jsonb,
  description text not null default '',
  care text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- Safe public catalog view: exposes ONLY `in_stock` boolean (NEVER `stock_quantity`)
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
from public.products;

grant select on public.public_products to anon, authenticated;

-- 3B. PROFILES (role is strictly DB-managed; users cannot self-promote to admin)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Prevent customers from changing their own `role` or `email` via REST updates
create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_user not in ('postgres', 'supabase_admin', 'supabase_auth_admin', 'service_role') then
    if new.role is distinct from old.role then
      raise exception 'Role cannot be changed by client users.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_role_escalation on public.profiles;
create trigger trg_prevent_profile_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_role_escalation();

-- Automatically create a `customer` profile on every new Supabase Auth signup.
-- Ignores any role field a client might try to pass in user_metadata and never creates duplicates.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta jsonb := case
    when jsonb_typeof(new.raw_user_meta_data) = 'object' then new.raw_user_meta_data
    else '{}'::jsonb
  end;
  v_name text;
  v_phone text;
begin
  v_name := coalesce(
    nullif(trim(v_meta->>'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Member'
  );
  v_phone := coalesce(trim(v_meta->>'phone'), '');

  insert into public.profiles (id, email, full_name, phone, role)
  values (new.id, new.email, v_name, v_phone, 'customer')
  on conflict (id) do update
    set
      email = coalesce(excluded.email, public.profiles.email),
      full_name = case
        when coalesce(trim(public.profiles.full_name), '') = '' then excluded.full_name
        else public.profiles.full_name
      end,
      phone = case
        when coalesce(trim(public.profiles.phone), '') = '' then excluded.phone
        else public.profiles.phone
      end,
      updated_at = timezone('utc', now());

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3C. ADMIN VERIFICATION HELPER
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- 3D. ORDERS (ready for future payment gateway integration — no fake orders)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_ref text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null default '',
  shipping_address text not null,
  shipping_city text not null,
  shipping_postal_code text not null,
  shipping_country text not null default 'India',
  payment_method text not null check (payment_method in ('upi', 'credit-card', 'debit-card')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  order_status text not null default 'pending_payment' check (
    order_status in ('pending_payment', 'confirmed', 'preparing', 'in_transit', 'delivered', 'cancelled')
  ),
  tracking_number text,
  currency text not null default 'INR' check (currency in ('INR', 'USD')),
  subtotal integer not null check (subtotal >= 0),
  discount_total integer not null default 0 check (discount_total >= 0),
  shipping_total integer not null default 0 check (shipping_total >= 0),
  total_amount integer not null check (total_amount >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- 3E. ORDER ITEMS
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text references public.products(id) on delete set null,
  product_name text not null,
  sku text not null,
  variant text not null default 'One Size',
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0),
  line_total integer not null check (line_total >= 0),
  image_url text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_products_category on public.products (category);
create index if not exists idx_orders_user_id on public.orders (user_id);
create index if not exists idx_order_items_order_id on public.order_items (order_id);

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.products enable row level security;
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Lock down direct `products` table to verified admins ONLY
-- (Public/customers read from `public.public_products` view which hides `stock_quantity`)
revoke all on public.products from anon, authenticated;
grant select, insert, update, delete on public.products to authenticated;

drop policy if exists "products_admin_select" on public.products;
create policy "products_admin_select"
  on public.products for select
  using (public.is_admin());

drop policy if exists "products_admin_insert" on public.products;
create policy "products_admin_insert"
  on public.products for insert
  with check (public.is_admin());

drop policy if exists "products_admin_update" on public.products;
create policy "products_admin_update"
  on public.products for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "products_admin_delete" on public.products;
create policy "products_admin_delete"
  on public.products for delete
  using (public.is_admin());

-- PROFILES policies
revoke all on public.profiles from anon;
grant select, update on public.profiles to authenticated;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

-- ORDERS policies (customers can read ONLY their own orders; no fake client-paid inserts)
revoke all on public.orders from anon;
grant select on public.orders to authenticated;
grant insert, update, delete on public.orders to authenticated;

drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "orders_admin_insert" on public.orders;
create policy "orders_admin_insert"
  on public.orders for insert
  with check (public.is_admin());

drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update"
  on public.orders for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "orders_admin_delete" on public.orders;
create policy "orders_admin_delete"
  on public.orders for delete
  using (public.is_admin());

-- ORDER_ITEMS policies
revoke all on public.order_items from anon;
grant select, insert, update, delete on public.order_items to authenticated;

drop policy if exists "order_items_select_own_or_admin" on public.order_items;
create policy "order_items_select_own_or_admin"
  on public.order_items for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.user_id = auth.uid()
    )
  );

drop policy if exists "order_items_admin_manage" on public.order_items;
create policy "order_items_admin_manage"
  on public.order_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- 4B. BACKEND DELIVERY CHARGE (₹99 / UNIT) & AUTH LOOKUP RPCs
-- ============================================================================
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

-- ============================================================================
-- 5. SEED ALL 30 OFFICIAL NYXDRIPSTORE PRODUCTS (Idempotent — No Duplicates)
--    Stock quantities are stored privately; customers see only IN STOCK / OUT OF STOCK.
-- ============================================================================
insert into public.products (
  id, slug, sku, name, subtitle, category, price, currency, stock_quantity,
  is_featured, is_best_seller, is_new_arrival, release_order, description, care
) values
  ('nyx-necklace-ss-ch', 'stainless-steel-ch-necklace', 'NYX-N02', 'Stainless Steel CH Necklace', '', 'necklaces', 399, 'INR', 1, true, true, false, 1, 'Stainless Steel CH Necklace from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently with a soft cloth after wear.'),
  ('nyx-wallet-silver', 'silver-metallic-wallet', 'NYX-W02', 'Silver Metallic Wallet', '', 'wallets', 449, 'INR', 3, true, true, false, 2, 'Silver Metallic Wallet from the NYXDRIPSTORE collection.', 'Wipe gently with a soft dry cloth and store away from moisture.'),
  ('nyx-chain-side-01', 'side-jeans-chain-01', 'NYX-C01', 'Side Jeans Chain 01', '', 'other-accessories', 199, 'INR', 1, false, false, false, 3, 'Side Jeans Chain 01 from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently with a soft cloth after wear.'),
  ('nyx-bracelet-star-y2k-02', 'star-y2k-bracelet-02', 'NYX-B02', 'Star Y2K Bracelet 02', '', 'bracelets', 149, 'INR', 1, false, false, false, 4, 'Star Y2K Bracelet 02 from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently with a soft cloth after wear.'),
  ('nyx-necklace-rosiery', 'rosiery-beads-necklace', 'NYX-N03', 'Rosiery Beads Necklace', '', 'necklaces', 249, 'INR', 1, false, false, false, 5, 'Rosiery Beads Necklace from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently with a soft cloth after wear.'),
  ('nyx-bracelet-cross-y2k-03', 'cross-y2k-bracelet-03', 'NYX-B03', 'Cross Y2K Bracelet 03', '', 'bracelets', 149, 'INR', 1, false, false, false, 6, 'Cross Y2K Bracelet 03 from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently with a soft cloth after wear.'),
  ('nyx-chain-side-02', 'side-jeans-chain-02', 'NYX-C02', 'Side Jeans Chain 02', '', 'other-accessories', 149, 'INR', 1, false, false, false, 7, 'Side Jeans Chain 02 from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently with a soft cloth after wear.'),
  ('nyx-ring-05', 'dragon-ring', 'NYX-R02', 'Dragon Ring', '', 'rings', 99, 'INR', 1, true, true, false, 8, 'Dragon Ring from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently with a soft cloth after wear.'),
  ('nyx-ring-04', 'bat-ring', 'NYX-R01', 'Bat Ring', '', 'rings', 99, 'INR', 1, true, true, false, 9, 'Bat Ring from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently with a soft cloth after wear.'),
  ('nyx-necklace-02', 'triple-ch-necklace', 'NYX-N01', 'Triple CH Necklace', '', 'necklaces', 299, 'INR', 1, true, true, false, 10, 'Triple CH Necklace from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently with a soft cloth after wear.'),
  ('nyx-belt-eagle', 'eagle-lighter-belt-50-inch', 'NYX-BL01', 'Eagle Lighter Belt (50 Inch)', '', 'other-accessories', 749, 'INR', 0, false, false, false, 11, 'Eagle Lighter Belt (50 Inch) from the NYXDRIPSTORE collection.', 'Keep away from moisture and wipe dry after wear.'),
  ('nyx-necklace-star', 'star-necklace', 'NYX-N04', 'Star Necklace', '', 'necklaces', 299, 'INR', 1, false, false, false, 12, 'Star Necklace from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently with a soft cloth after wear.'),
  ('nyx-other-09', 'black-sling-bag-dagger-edition', 'NYX-X01', 'Black Sling Bag (Dagger Edition)', '', 'other-accessories', 499, 'INR', 1, true, true, false, 13, 'Black Sling Bag (Dagger Edition) from the NYXDRIPSTORE collection.', 'Keep away from prolonged moisture. Wipe dry after wear.'),
  ('nyx-belt-ch', 'premium-ch-belt-50-inch', 'NYX-BL02', 'Premium CH Belt (50 Inch)', '', 'other-accessories', 699, 'INR', 0, false, false, false, 14, 'Premium CH Belt (50 Inch) from the NYXDRIPSTORE collection.', 'Keep away from moisture and wipe dry after wear.'),
  ('nyx-glasses-07', 'ch-glasses-nyx-01', 'NYX-G01', 'CH Glasses NYX-01', '', 'glasses', 499, 'INR', 0, true, false, false, 15, 'CH Glasses NYX-01 from the NYXDRIPSTORE collection.', 'Wipe gently with a soft microfiber cloth.'),
  ('nyx-earbuds-chrome', 'chrome-earbuds', 'NYX-EB01', 'Chrome Earbuds', '', 'other-accessories', 399, 'INR', 2, true, true, true, 16, 'Chrome Earbuds from the NYXDRIPSTORE collection.', 'Store dry inside a protective case after use.'),
  ('nyx-glasses-rimless', 'chrome-rimless-glasses', 'NYX-G03', 'Chrome Rimless Glasses', '', 'glasses', 499, 'INR', 0, false, false, false, 17, 'Chrome Rimless Glasses from the NYXDRIPSTORE collection.', 'Wipe gently with a soft microfiber cloth.'),
  ('nyx-bracelet-03', 'ch-bracelet-04', 'NYX-B01', 'CH Bracelet 04', '', 'bracelets', 149, 'INR', 8, true, true, false, 18, 'CH Bracelet 04 from the NYXDRIPSTORE collection.', 'Wipe dry after wear and store away from moisture.'),
  ('nyx-glasses-nyx02', 'ch-glasses-nyx-02', 'NYX-G02', 'CH Glasses NYX-02', '', 'glasses', 499, 'INR', 0, false, false, false, 19, 'CH Glasses NYX-02 from the NYXDRIPSTORE collection.', 'Wipe gently with a soft microfiber cloth.'),
  ('nyx-wallet-08', 'black-metallic-wallet', 'NYX-W01', 'Black Metallic Wallet', '', 'wallets', 449, 'INR', 3, true, true, false, 20, 'Black Metallic Wallet from the NYXDRIPSTORE collection.', 'Wipe gently with a soft dry cloth and store away from moisture.'),
  ('nyx-earring-lightning-01', 'lightning-non-piercing-earring-01', 'NYX-E02', 'Lightning Non Piercing Earring 01', '', 'earrings', 99, 'INR', 3, false, false, true, 21, 'Lightning Non Piercing Earring 01 from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently before storage.'),
  ('nyx-earring-star-02', 'star-non-piercing-earring-02', 'NYX-E03', 'Star Non Piercing Earring 02', '', 'earrings', 99, 'INR', 5, false, false, true, 22, 'Star Non Piercing Earring 02 from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently before storage.'),
  ('nyx-earrings-06', 'non-piercing-earring', 'NYX-E01', 'Non Piercing Earring', '', 'earrings', 69, 'INR', 3, true, true, false, 23, 'Non Piercing Earring from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently before storage.'),
  ('nyx-bracelet-y2k-01', 'y2k-bracelet-01', 'NYX-B04', 'Y2K Bracelet 01', '', 'bracelets', 99, 'INR', 1, false, false, true, 24, 'Y2K Bracelet 01 from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently with a soft cloth after wear.'),
  ('nyx-necklace-ch-01', 'ch-necklace-01', 'NYX-N05', 'CH Necklace 01', '', 'necklaces', 149, 'INR', 1, false, false, true, 25, 'CH Necklace 01 from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently with a soft cloth after wear.'),
  ('nyx-pendant-01', 'flame-cross-pendant', 'NYX-CP01', 'Flame Cross Pendant', '', 'cross-pendants', 149, 'INR', 1, true, true, false, 26, 'Flame Cross Pendant from the NYXDRIPSTORE collection.', 'Keep dry and wipe gently with a soft cloth after wear.'),
  ('nyx-beanie-white-01', 'white-ch-beanie-01', 'NYX-CP02', 'White CH Beanie 01', '', 'caps', 449, 'INR', 1, false, false, true, 27, 'White CH Beanie 01 from the NYXDRIPSTORE collection.', 'Spot clean gently and air dry flat.'),
  ('nyx-beanie-blue-02', 'blue-ch-beanie-02', 'NYX-CP03', 'Blue CH Beanie 02', '', 'caps', 449, 'INR', 1, false, false, true, 28, 'Blue CH Beanie 02 from the NYXDRIPSTORE collection.', 'Spot clean gently and air dry flat.'),
  ('nyx-beanie-yellow-03', 'yellow-ch-beanie-03', 'NYX-CP04', 'Yellow CH Beanie 03', '', 'caps', 449, 'INR', 1, false, false, true, 29, 'Yellow CH Beanie 03 from the NYXDRIPSTORE collection.', 'Spot clean gently and air dry flat.'),
  ('nyx-beanie-black-04', 'black-ch-beanie-04', 'NYX-CP05', 'Black CH Beanie 04', '', 'caps', 449, 'INR', 1, true, false, true, 30, 'Black CH Beanie 04 from the NYXDRIPSTORE collection.', 'Spot clean gently and air dry flat.')
on conflict (id) do update set
  slug = excluded.slug,
  sku = excluded.sku,
  name = excluded.name,
  subtitle = excluded.subtitle,
  category = excluded.category,
  price = excluded.price,
  currency = excluded.currency,
  stock_quantity = excluded.stock_quantity,
  is_featured = excluded.is_featured,
  is_best_seller = excluded.is_best_seller,
  is_new_arrival = excluded.is_new_arrival,
  release_order = excluded.release_order,
  description = excluded.description,
  care = excluded.care,
  updated_at = timezone('utc', now());

-- ============================================================================
-- 6. PROMOTE YOUR FIRST ADMIN ACCOUNT (Run manually AFTER creating that user
--    inside Supabase Dashboard -> Authentication -> Users)
-- ============================================================================
-- update public.profiles
-- set role = 'admin'
-- where email = 'your-admin-email@example.com';
