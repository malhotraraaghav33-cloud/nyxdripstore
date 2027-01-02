-- Extend admin compatibility with normalized delivery fields and item display aliases.
ALTER TABLE public.orders
 ADD COLUMN IF NOT EXISTS shipping_address_text text,
 ADD COLUMN IF NOT EXISTS shipping_city text,
 ADD COLUMN IF NOT EXISTS shipping_postal_code text,
 ADD COLUMN IF NOT EXISTS shipping_country text;
UPDATE public.orders SET
 shipping_address_text=COALESCE(shipping_address_text,concat_ws(', ',shipping_address->>'address_line1',shipping_address->>'address_line2',shipping_address->>'street')),
 shipping_city=COALESCE(shipping_city,shipping_address->>'city'),
 shipping_postal_code=COALESCE(shipping_postal_code,shipping_address->>'postal_code',shipping_address->>'pincode'),
 shipping_country=COALESCE(shipping_country,shipping_address->>'country');
CREATE OR REPLACE FUNCTION public.nyx_sync_admin_order_compat()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE profile_name text; profile_email text; profile_phone text;
BEGIN
 IF TG_OP='INSERT' OR NEW.order_number IS DISTINCT FROM OLD.order_number THEN NEW.order_ref:=NEW.order_number;
 ELSIF NEW.order_ref IS NOT NULL THEN NEW.order_number:=NEW.order_ref; END IF;
 IF TG_OP='INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
  NEW.order_status:=CASE NEW.status WHEN 'pending' THEN 'pending_payment' WHEN 'processing' THEN 'preparing' WHEN 'shipped' THEN 'in_transit' ELSE NEW.status END;
 ELSIF NEW.order_status IS NOT NULL THEN
  NEW.status:=CASE NEW.order_status WHEN 'pending_payment' THEN 'pending' WHEN 'preparing' THEN 'processing' WHEN 'in_transit' THEN 'shipped' ELSE NEW.order_status END;
 END IF;
 NEW.shipping_total:=COALESCE(NEW.shipping_total,NEW.shipping_fee);
 NEW.shipping_fee:=COALESCE(NEW.shipping_total,NEW.shipping_fee);
 NEW.total_amount:=COALESCE(NEW.total_amount,NEW.total);
 NEW.total:=COALESCE(NEW.total_amount,NEW.total);
 NEW.shipping_address_text:=COALESCE(NEW.shipping_address_text,concat_ws(', ',NEW.shipping_address->>'address_line1',NEW.shipping_address->>'address_line2',NEW.shipping_address->>'street'));
 NEW.shipping_city:=COALESCE(NEW.shipping_city,NEW.shipping_address->>'city');
 NEW.shipping_postal_code:=COALESCE(NEW.shipping_postal_code,NEW.shipping_address->>'postal_code',NEW.shipping_address->>'pincode');
 NEW.shipping_country:=COALESCE(NEW.shipping_country,NEW.shipping_address->>'country');
 SELECT full_name,email,phone INTO profile_name,profile_email,profile_phone FROM public.profiles WHERE id=NEW.user_id;
 NEW.customer_name:=COALESCE(NEW.customer_name,profile_name,NEW.shipping_address->>'full_name',NEW.shipping_address->>'name');
 NEW.customer_email:=COALESCE(NEW.customer_email,profile_email);
 NEW.customer_phone:=COALESCE(NEW.customer_phone,profile_phone,NEW.shipping_address->>'phone');
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.nyx_sync_admin_order_item_compat()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE p_sku text; p_image text;
BEGIN
 SELECT sku,images[1] INTO p_sku,p_image FROM public.products WHERE id=NEW.product_id;
 NEW.sku:=COALESCE(NEW.sku,p_sku);
 NEW.image_url:=COALESCE(NEW.image_url,NEW.product_image,p_image);
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS nyx_sync_admin_order_item_compat ON public.order_items;
CREATE TRIGGER nyx_sync_admin_order_item_compat BEFORE INSERT OR UPDATE ON public.order_items
FOR EACH ROW EXECUTE FUNCTION public.nyx_sync_admin_order_item_compat();