
ALTER TABLE public.orders ADD COLUMN purchase_auth_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL, ADD COLUMN contact_phone text, ADD COLUMN contact_name text;
COMMENT ON COLUMN public.orders.purchase_auth_user_id IS 'Authenticated non-anonymous account at checkout; NULL for guests and legacy orders without verified provenance.';
CREATE INDEX orders_purchase_auth_wholesale_idx ON public.orders(purchase_auth_user_id, confirmed_at DESC) WHERE status='completed' AND purchase_type='wholesale' AND purchase_auth_user_id IS NOT NULL;

CREATE FUNCTION public.account_wholesale_status(p_user_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO ''
AS $$
WITH last_purchase AS (
  SELECT max(o.confirmed_at) AS last_at
  FROM public.orders o JOIN auth.users u ON u.id=o.purchase_auth_user_id
  WHERE o.purchase_auth_user_id=p_user_id AND NOT coalesce(u.is_anonymous,false)
    AND o.status='completed' AND o.purchase_type='wholesale'
    AND o.confirmed_at IS NOT NULL
), eligibility AS (
  SELECT last_at, last_at + interval '30 days' AS expires_at FROM last_purchase
)
SELECT jsonb_build_object(
  'status', CASE WHEN last_at IS NULL THEN 'first' WHEN expires_at>=now() THEN 'returning' ELSE 'expired' END,
  'rule', CASE WHEN expires_at>=now() THEN 'returning' ELSE 'initial' END,
  'minimum_amount', CASE WHEN expires_at>=now() THEN 10000 ELSE 30000 END,
  'minimum_items', CASE WHEN expires_at>=now() THEN 10 ELSE 15 END,
  'expiresAt', expires_at,
  'daysRemaining', CASE WHEN expires_at IS NULL THEN NULL ELSE greatest(0,ceil(extract(epoch FROM (expires_at-now()))/86400)::integer) END
) FROM eligibility;
$$;
REVOKE ALL ON FUNCTION public.account_wholesale_status(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.account_wholesale_status(uuid) TO service_role;

DO $patch$
DECLARE
 d text;
 old_block text;
 new_block text;
BEGIN
 SELECT pg_get_functiondef('public.create_web_order(uuid,text,text,text,boolean,text,text,jsonb,text,text,text,boolean)'::regprocedure) INTO d;
 IF strpos(d,'where lower(email) = v_email order by created_at limit 1 for update;')=0 OR strpos(d,'where o.customer_id = v_customer.id and o.status = ''completed''')=0 THEN
   RAISE EXCEPTION 'Unexpected order function; aborting migration';
 END IF;
 old_block := substring(d from strpos(d,'  if p_auth_user_id is not null then') for strpos(d,'  if trim(coalesce(p_coupon_code, '''')) <> '''' then')-strpos(d,'  if p_auth_user_id is not null then'));
 IF length(old_block)<1000 OR length(old_block)>4500 THEN RAISE EXCEPTION 'Unexpected order block length'; END IF;
 new_block := $body$
  -- The Edge Function supplies the verified user ID; anonymous sessions cannot earn benefits.
  if p_auth_user_id is not null and not exists (
    select 1 from auth.users where id=p_auth_user_id and not coalesce(is_anonymous,false)
  ) then p_auth_user_id := null; end if;

  if p_auth_user_id is not null then
    select * into v_customer from public.customers where auth_user_id=p_auth_user_id for update;
  end if;
  -- Phone is a contact lookup only; never attach an account or grant wholesale status through it.
  if v_tracking and v_customer.id is null then
    select * into v_customer from public.customers where phone=v_phone order by created_at limit 1 for update;
  end if;
  if v_tracking and v_customer.id is null then
    insert into public.customers (auth_user_id, email, full_name, phone, default_address, whatsapp_opt_in, whatsapp_opted_in_at)
    values (p_auth_user_id,
      case when p_auth_user_id is not null and v_email<>'' and not exists (select 1 from public.customers where lower(email)=v_email) then v_email else null end,
      v_name, v_phone, nullif(trim(coalesce(p_shipping_address,'')),''), coalesce(p_whatsapp_opt_in,false),
      case when p_whatsapp_opt_in then now() else null end)
    returning * into v_customer;
  elsif v_tracking and (v_customer.auth_user_id is null or v_customer.auth_user_id=p_auth_user_id) then
    update public.customers set
      full_name = v_name,
      phone = case when not exists(select 1 from public.customers c where c.phone=v_phone and c.id<>v_customer.id) then v_phone else phone end,
      default_address = coalesce(nullif(trim(coalesce(p_shipping_address,'')),''),default_address),
      whatsapp_opt_in = whatsapp_opt_in or coalesce(p_whatsapp_opt_in,false),
      whatsapp_opted_in_at = coalesce(whatsapp_opted_in_at,case when p_whatsapp_opt_in then now() else null end),
      updated_at=now()
    where id=v_customer.id returning * into v_customer;
  end if;

  if p_purchase_type = 'wholesale' then
    v_wholesale_rule := public.account_wholesale_status(p_auth_user_id)->>'rule';
    if v_wholesale_rule='returning' then v_minimum_amount:=10000; v_minimum_items:=10;
    else v_minimum_amount:=30000; v_minimum_items:=15; end if;
  end if;

$body$;
 d:=replace(d,old_block,new_block);
 d:=replace(d,'insert into public.orders (customer_id, status,','insert into public.orders (purchase_auth_user_id, contact_phone, contact_name, customer_id, status,');
 d:=replace(d,'values (v_customer.id, ''pending'', p_purchase_type,','values (p_auth_user_id, case when v_tracking then v_phone else null end, case when v_tracking then v_name else null end, v_customer.id, ''pending'', p_purchase_type,');
 IF strpos(d,'insert into public.orders (purchase_auth_user_id, contact_phone, contact_name, customer_id, status,')=0 OR strpos(d,'values (p_auth_user_id, case when v_tracking then v_phone else null end,')=0 THEN RAISE EXCEPTION 'Order insert patch failed'; END IF;
 EXECUTE d;
END $patch$;

CREATE OR REPLACE FUNCTION public.get_wholesale_rule(customer_phone text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$ SELECT jsonb_build_object('rule','initial','minimum_amount',30000,'minimum_items',15) $$;
REVOKE ALL ON FUNCTION public.get_wholesale_rule(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_wholesale_rule(text) TO service_role;
REVOKE ALL ON FUNCTION public.create_web_order(uuid,text,text,text,boolean,text,text,jsonb,text,text,text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_web_order(uuid,text,text,text,boolean,text,text,jsonb,text,text,text,boolean) TO service_role;
;
