-- NYXDRIPSTORE: flat ₹99 delivery per complete order.
-- Keeps product subtotal and stock logic unchanged.
create or replace function public.create_pending_nyx_order(
  p_items jsonb, p_shipping_address jsonb, p_payment_method text
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $function$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_subtotal numeric := 0;
  v_total numeric := 0;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_item_count integer := 0;
  v_shipping_fee numeric := 0;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_payment_method not in ('upi','card') then raise exception 'Unsupported payment method'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Cart is empty'; end if;
  if jsonb_typeof(p_shipping_address) <> 'object' then raise exception 'Valid shipping address required'; end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    if (v_item->>'product_id') is null or (v_item->>'quantity') is null then raise exception 'Invalid cart item'; end if;
    v_qty := (v_item->>'quantity')::integer;
    if v_qty < 1 or v_qty > 20 then raise exception 'Invalid quantity'; end if;
    select * into v_product from public.products where id=(v_item->>'product_id')::uuid and is_active=true for update;
    if not found then raise exception 'Product unavailable'; end if;
    if v_product.stock_quantity < v_qty then raise exception 'Insufficient stock for %',v_product.name; end if;
    v_subtotal := v_subtotal + (v_product.price * v_qty);
    v_item_count := v_item_count + v_qty;
  end loop;
  v_shipping_fee := case when v_item_count > 0 then 99 else 0 end;
  v_total := v_subtotal + v_shipping_fee;
  insert into public.orders(user_id,payment_method,payment_status,status,subtotal,shipping_fee,total,shipping_address)
  values(v_user_id,p_payment_method,'pending','pending',v_subtotal,v_shipping_fee,v_total,p_shipping_address)
  returning id into v_order_id;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::integer;
    select * into v_product from public.products where id=(v_item->>'product_id')::uuid for update;
    update public.products set stock_quantity=stock_quantity-v_qty,updated_at=now() where id=v_product.id;
    insert into public.order_items(order_id,product_id,product_name,product_image,unit_price,quantity,line_total)
    values(v_order_id,v_product.id,v_product.name,v_product.images[1],v_product.price,v_qty,v_product.price*v_qty);
  end loop;
  return jsonb_build_object('order_id',v_order_id,'subtotal',v_subtotal,'shipping_fee',v_shipping_fee,'total',v_total,'currency','INR');
end;
$function$;
