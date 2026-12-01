CREATE OR REPLACE FUNCTION public.public_identity_badges(_ids uuid[])
RETURNS TABLE(user_id uuid, kind text, explorer integer, businesses jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  WITH ids AS (SELECT DISTINCT unnest(_ids[1:100]) AS id),
  biz AS (SELECT p.owner_id, jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'name_vi', p.name_vi) ORDER BY p.name) AS list
          FROM public.places p WHERE p.owner_id IN (SELECT id FROM ids) AND p.verified AND p.is_published AND p.deleted_at IS NULL AND NOT p.is_demo GROUP BY p.owner_id),
  ex AS (SELECT c.user_id, count(DISTINCT coalesce(c.canonical_key, c.place_id::text))::int AS n FROM public.explorer_checkins c WHERE c.user_id IN (SELECT id FROM ids) AND c.status = 'verified' GROUP BY c.user_id),
  founder AS (SELECT u.id FROM auth.users u WHERE u.id IN (SELECT id FROM ids) AND lower(u.email) = 'nguyennhutphucnguyen@gmail.com' AND u.email_confirmed_at IS NOT NULL AND public.has_role(u.id, 'admin'))
  SELECT ids.id,
    CASE WHEN ids.id IN (SELECT id FROM founder) THEN 'founder' WHEN biz.list IS NOT NULL THEN 'business' ELSE 'individual' END,
    coalesce(ex.n, 0), coalesce(biz.list, '[]'::jsonb)
  FROM ids LEFT JOIN biz ON biz.owner_id = ids.id LEFT JOIN ex ON ex.user_id = ids.id;
$$;
REVOKE ALL ON FUNCTION public.public_identity_badges(uuid[]) FROM public;
GRANT EXECUTE ON FUNCTION public.public_identity_badges(uuid[]) TO anon, authenticated, service_role;