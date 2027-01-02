-- NYXDRIP admin compatibility layer. Additive and safe to re-run.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS subtitle text,
  ADD COLUMN IF NOT EXISTS original_price numeric,
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS in_stock boolean,
  ADD COLUMN IF NOT EXISTS is_new_arrival boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_visible boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS release_order integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS care text;

UPDATE public.products p
SET category = c.slug,
    in_stock = (p.stock_quantity > 0),
    original_price = COALESCE(p.original_price, p.compare_at_price)
FROM public.categories c
WHERE p.category_id = c.id;

UPDATE public.products SET in_stock = (stock_quantity > 0) WHERE in_stock IS NULL;

CREATE OR REPLACE FUNCTION public.nyx_sync_admin_product_compat()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.category IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.category IS DISTINCT FROM OLD.category) THEN
    SELECT id INTO NEW.category_id FROM public.categories
    WHERE slug = NEW.category OR lower(name) = lower(NEW.category) LIMIT 1;
  ELSIF NEW.category_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.category_id IS DISTINCT FROM OLD.category_id) THEN
    SELECT slug INTO NEW.category FROM public.categories WHERE id = NEW.category_id;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.is_active := COALESCE(NEW.is_visible, NEW.is_active, true);
  ELSIF NEW.is_visible IS DISTINCT FROM OLD.is_visible THEN
    NEW.is_active := NEW.is_visible;
  ELSIF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    NEW.is_visible := NEW.is_active;
  END IF;
  NEW.in_stock := COALESCE(NEW.stock_quantity, 0) > 0;
  NEW.compare_at_price := COALESCE(NEW.original_price, NEW.compare_at_price);
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS nyx_sync_admin_product_compat ON public.products;
CREATE TRIGGER nyx_sync_admin_product_compat
BEFORE INSERT OR UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.nyx_sync_admin_product_compat();

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_ref text,
  ADD COLUMN IF NOT EXISTS customer_name text,
  ADD COLUMN IF NOT EXISTS customer_email text,
  ADD COLUMN IF NOT EXISTS customer_phone text,
  ADD COLUMN IF NOT EXISTS order_status text,
  ADD COLUMN IF NOT EXISTS tracking_number text,
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS discount_total numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS shipping_total numeric,
  ADD COLUMN IF NOT EXISTS total_amount numeric;

UPDATE public.orders o
SET order_ref = COALESCE(o.order_ref, o.order_number),
    order_status = COALESCE(o.order_status, CASE o.status WHEN 'processing' THEN 'preparing' WHEN 'shipped' THEN 'in_transit' ELSE o.status END),
    shipping_total = COALESCE(o.shipping_total, o.shipping_fee),
    total_amount = COALESCE(o.total_amount, o.total),
    customer_name = COALESCE(o.customer_name, p.full_name, o.shipping_address->>'full_name', o.shipping_address->>'name'),
    customer_email = COALESCE(o.customer_email, p.email),
    customer_phone = COALESCE(o.customer_phone, p.phone, o.shipping_address->>'phone')
FROM public.profiles p WHERE o.user_id = p.id;

UPDATE public.orders o
SET order_ref = COALESCE(o.order_ref, o.order_number),
    order_status = COALESCE(o.order_status, CASE o.status WHEN 'processing' THEN 'preparing' WHEN 'shipped' THEN 'in_transit' ELSE o.status END),
    shipping_total = COALESCE(o.shipping_total, o.shipping_fee),
    total_amount = COALESCE(o.total_amount, o.total),
    customer_name = COALESCE(o.customer_name, o.shipping_address->>'full_name', o.shipping_address->>'name'),
    customer_phone = COALESCE(o.customer_phone, o.shipping_address->>'phone')
WHERE o.order_ref IS NULL OR o.order_status IS NULL OR o.total_amount IS NULL;

CREATE OR REPLACE FUNCTION public.nyx_sync_admin_order_compat()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE profile_name text; profile_email text; profile_phone text;
BEGIN
  IF TG_OP = 'INSERT' OR NEW.order_number IS DISTINCT FROM OLD.order_number THEN
    NEW.order_ref := NEW.order_number;
  ELSIF NEW.order_ref IS NOT NULL THEN NEW.order_number := NEW.order_ref; END IF;
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.order_status := CASE NEW.status WHEN 'processing' THEN 'preparing' WHEN 'shipped' THEN 'in_transit' ELSE NEW.status END;
  ELSIF NEW.order_status IS NOT NULL THEN
    NEW.status := CASE NEW.order_status WHEN 'pending_payment' THEN 'pending' WHEN 'preparing' THEN 'processing' WHEN 'in_transit' THEN 'shipped' ELSE NEW.order_status END;
  END IF;
  NEW.shipping_total := COALESCE(NEW.shipping_total, NEW.shipping_fee);
  NEW.shipping_fee := COALESCE(NEW.shipping_total, NEW.shipping_fee);
  NEW.total_amount := COALESCE(NEW.total_amount, NEW.total);
  NEW.total := COALESCE(NEW.total_amount, NEW.total);
  SELECT full_name, email, phone INTO profile_name, profile_email, profile_phone
  FROM public.profiles WHERE id = NEW.user_id;
  NEW.customer_name := COALESCE(NEW.customer_name, profile_name, NEW.shipping_address->>'full_name', NEW.shipping_address->>'name');
  NEW.customer_email := COALESCE(NEW.customer_email, profile_email);
  NEW.customer_phone := COALESCE(NEW.customer_phone, profile_phone, NEW.shipping_address->>'phone');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS nyx_sync_admin_order_compat ON public.orders;
CREATE TRIGGER nyx_sync_admin_order_compat
BEFORE INSERT OR UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.nyx_sync_admin_order_compat();

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS sku text,
  ADD COLUMN IF NOT EXISTS variant text,
  ADD COLUMN IF NOT EXISTS image_url text;
UPDATE public.order_items SET image_url = product_image WHERE image_url IS NULL;
