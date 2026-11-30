CREATE OR REPLACE FUNCTION public.public_home_cover_candidates(_country text,_city text DEFAULT '',_locality text DEFAULT '')
RETURNS TABLE(entity_id uuid,kind text,path text,label text,author_id uuid,author text,score bigint,tier integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
WITH candidates AS (
 SELECT p.id,'photo'::text kind,p.media_path,coalesce(nullif(p.photo_provenance->>'locality',''),nullif(p.photo_provenance->>'province',''),'Mekong Beauty') label,p.user_id,pr.username,
  (SELECT count(*) FROM public.likes l WHERE l.post_id=p.id AND l.metric_eligible)+2*(SELECT count(*) FROM public.comments c WHERE c.post_id=p.id AND c.metric_eligible AND c.status='published') score,
  CASE WHEN lower(coalesce(p.photo_provenance->>'locality','')) IN (lower(trim(_city)),lower(trim(_locality))) AND coalesce(p.photo_provenance->>'locality','')<>'' THEN 1
       WHEN lower(coalesce(p.photo_provenance->>'province','')) IN (lower(trim(_city)),lower(trim(_locality))) AND coalesce(p.photo_provenance->>'province','')<>'' THEN 1 ELSE 3 END tier
 FROM public.posts p JOIN public.beauty_flow_permissions f ON f.post_id=p.id AND f.user_id=p.user_id JOIN public.profiles pr ON pr.id=p.user_id LEFT JOIN public.member_reuse_preferences r ON r.user_id=p.user_id
 WHERE f.allow_cover AND coalesce(r.allow_cover,true) AND p.photo_provenance->>'source'='original' AND p.photo_provenance->>'rights_confirmed'='true' AND p.location_visibility='public' AND p.gallery_country=_country
  AND EXISTS(SELECT 1 FROM public.valid_public_photo_records() v WHERE v.post_id=p.id AND v.path=p.media_path)
 UNION ALL
 SELECT p.id,'place'::text,p.cover_path,p.name,p.contributor_id,''::text,(SELECT count(*) FROM public.favorites f WHERE f.place_id=p.id),
  CASE WHEN (coalesce(p.city,'')<>'' AND lower(p.city) IN (lower(trim(_city)),lower(trim(_locality)))) OR (coalesce(p.locality,'')<>'' AND lower(p.locality) IN (lower(trim(_city)),lower(trim(_locality)))) THEN 1 ELSE 3 END
 FROM public.places p WHERE p.is_published AND p.deleted_at IS NULL AND NOT p.is_demo AND p.cover_path IS NOT NULL AND p.media_review_state='approved' AND p.country_code=_country AND p.category IN ('food','coffee','homestays','hotels','culture','experiences','flower_villages','craft_villages','festivals')
)
SELECT * FROM candidates ORDER BY tier,score DESC,id LIMIT 24 $$;
REVOKE ALL ON FUNCTION public.public_home_cover_candidates(text,text,text) FROM public;
GRANT EXECUTE ON FUNCTION public.public_home_cover_candidates(text,text,text) TO anon,authenticated,service_role;