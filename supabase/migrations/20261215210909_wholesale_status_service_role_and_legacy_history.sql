
ALTER TABLE public.orders ADD COLUMN checkout_identity_recorded boolean NOT NULL DEFAULT false;
ALTER TABLE public.orders ALTER COLUMN checkout_identity_recorded SET DEFAULT true;
CREATE OR REPLACE FUNCTION public.account_wholesale_status(p_user_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO ''
AS $$
WITH last_purchase AS (
  SELECT max(o.confirmed_at) AS last_at
  FROM public.orders o
  WHERE o.purchase_auth_user_id=p_user_id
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
;
