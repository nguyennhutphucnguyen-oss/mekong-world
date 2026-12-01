CREATE OR REPLACE FUNCTION public.place_review_summary(_place uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
WITH r AS (
  SELECT p.id, p.user_id, p.rating, p.created_at FROM public.posts p
  WHERE p.place_id=_place AND p.is_feedback AND p.status='published' AND NOT p.is_draft AND p.audience='public' AND p.rating BETWEEN 1 AND 5
    AND NOT public.privacy_blocked(auth.uid(), p.user_id)
), t AS (
  SELECT r.* FROM r WHERE
    (SELECT count(DISTINCT c.canonical_key) FROM public.explorer_checkins c WHERE c.user_id=r.user_id AND c.status='verified') >= 30
    AND NOT EXISTS(SELECT 1 FROM public.account_controls a WHERE a.user_id=r.user_id AND a.suspended)
    AND NOT EXISTS(SELECT 1 FROM public.places pl WHERE pl.id=_place AND pl.owner_id=r.user_id)
    AND NOT EXISTS(SELECT 1 FROM public.places pl WHERE pl.is_test AND (pl.owner_id=r.user_id OR pl.contributor_id=r.user_id))
)
SELECT jsonb_build_object(
  'all_avg', (SELECT round(avg(rating)::numeric,1) FROM r), 'all_count', (SELECT count(*) FROM r),
  'trusted_avg', (SELECT round(avg(rating)::numeric,1) FROM t), 'trusted_count', (SELECT count(*) FROM t),
  'trusted_ids', coalesce((SELECT jsonb_agg(id ORDER BY created_at DESC) FROM t), '[]'::jsonb))
$$;
REVOKE ALL ON FUNCTION public.place_review_summary(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_review_summary(uuid) TO anon, authenticated, service_role;