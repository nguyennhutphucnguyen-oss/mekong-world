CREATE FUNCTION public.explore_global_places(_filters jsonb) RETURNS SETOF public.places LANGUAGE sql STABLE SET search_path=public AS $$
SELECT p.* FROM public.places p WHERE p.is_published AND p.deleted_at IS NULL
AND (coalesce(_filters->>'country','')='' OR p.country_code=_filters->>'country')
AND (coalesce(_filters->>'region','')='' OR p.province=_filters->>'region')
AND (coalesce(_filters->>'city','')='' OR p.city=_filters->>'city')
AND (coalesce(_filters->>'locality','')='' OR p.locality=_filters->>'locality')
AND (coalesce(_filters->>'category','')='' OR p.category=_filters->>'category')
AND (coalesce(_filters->>'taste','all')='all' OR _filters->>'taste'='vegetarian' AND p.vegetarian OR _filters->>'taste'='beer' AND p.serves_beer)
AND (coalesce(_filters->>'q','')='' OR concat_ws(' ',p.name,p.name_vi,p.address,p.city,p.province,p.locality) ILIKE '%'||(_filters->>'q')||'%')
AND (NOT _filters ? 'ids' OR p.id::text IN(SELECT jsonb_array_elements_text(_filters->'ids')))
AND (NOT _filters ? 'radius' OR (p.latitude IS NOT NULL AND p.longitude IS NOT NULL AND _filters ? 'latitude' AND _filters ? 'longitude' AND 6371*2*asin(sqrt(least(1.0,power(sin(radians(p.latitude-(_filters->>'latitude')::float8)/2),2)+cos(radians(p.latitude))*cos(radians((_filters->>'latitude')::float8))*power(sin(radians(p.longitude-(_filters->>'longitude')::float8)/2),2))))<=(_filters->>'radius')::float8))
ORDER BY CASE WHEN _filters->>'sort'='distance' AND p.latitude IS NOT NULL AND _filters ? 'latitude' THEN 6371*2*asin(sqrt(least(1.0,power(sin(radians(p.latitude-(_filters->>'latitude')::float8)/2),2)+cos(radians(p.latitude))*cos(radians((_filters->>'latitude')::float8))*power(sin(radians(p.longitude-(_filters->>'longitude')::float8)/2),2)))) END ASC NULLS LAST,
CASE WHEN _filters->>'sort'='recent' THEN p.latest_experience END DESC NULLS LAST,
CASE WHEN coalesce(_filters->>'sort','reliable')='reliable' THEN p.reliable_rating END DESC NULLS LAST,
p.reliable_rating_count DESC,p.latest_experience DESC NULLS LAST,p.name,p.id; $$;
REVOKE ALL ON FUNCTION public.explore_global_places(jsonb) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.explore_global_places(jsonb) TO anon,authenticated,service_role;
CREATE FUNCTION public.explore_localities(_country text,_region text,_city text) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$ SELECT coalesce(jsonb_agg(to_jsonb(v)),'[]') FROM(SELECT DISTINCT country_code,province,city,locality FROM public.places WHERE is_published AND deleted_at IS NULL AND (_country='' OR country_code=_country) AND (_region='' OR province=_region) AND (_city='' OR city=_city) ORDER BY country_code,province,city,locality LIMIT 500) v; $$;
REVOKE ALL ON FUNCTION public.explore_localities(text,text,text) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.explore_localities(text,text,text) TO anon,authenticated,service_role;
CREATE FUNCTION public.owner_catalog_change(_user uuid,_action text,_values jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE item public.place_items;p public.places;item_id uuid; BEGIN
IF coalesce(auth.role(),'')<>'service_role' OR EXISTS(SELECT 1 FROM public.account_controls WHERE user_id=_user AND suspended) THEN RAISE EXCEPTION 'Authorized active owner required';END IF;
item:=jsonb_populate_record(NULL::public.place_items,_values);
IF _action='delete' THEN SELECT * INTO item FROM public.place_items WHERE id=item.id FOR UPDATE; END IF;
SELECT * INTO p FROM public.places WHERE id=item.place_id AND deleted_at IS NULL FOR SHARE;
IF NOT FOUND OR NOT(p.owner_id=_user AND p.verified) THEN RAISE EXCEPTION 'Verified owner required';END IF;
IF _action='delete' THEN DELETE FROM public.place_items WHERE id=item.id;RETURN '{}'::jsonb; END IF;
IF item.id IS NULL THEN item_id:=gen_random_uuid();INSERT INTO public.place_items(id,place_id,kind,name,name_vi,description,description_vi,price_amount,currency_code,active,sort_order) VALUES(item_id,p.id,item.kind,item.name,coalesce(item.name_vi,''),coalesce(item.description,''),coalesce(item.description_vi,''),item.price_amount,item.currency_code,item.active,item.sort_order);
ELSE UPDATE public.place_items SET kind=item.kind,name=item.name,name_vi=coalesce(item.name_vi,''),description=coalesce(item.description,''),description_vi=coalesce(item.description_vi,''),price_amount=item.price_amount,currency_code=item.currency_code,active=item.active,sort_order=item.sort_order WHERE id=item.id AND place_id=p.id;IF NOT FOUND THEN RAISE EXCEPTION 'Owned item required';END IF;item_id:=item.id;END IF;
INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) VALUES(_user,'owner_catalog_changed','place_items',item_id,jsonb_build_object('place_id',p.id));RETURN jsonb_build_object('id',item_id);END $$;
REVOKE ALL ON FUNCTION public.owner_catalog_change(uuid,text,jsonb) FROM PUBLIC,anon,authenticated;GRANT EXECUTE ON FUNCTION public.owner_catalog_change(uuid,text,jsonb) TO service_role;
ALTER POLICY items_member_read ON public.place_items USING((active AND EXISTS(SELECT 1 FROM public.places p WHERE p.id=place_id AND p.is_published AND p.deleted_at IS NULL)) OR EXISTS(SELECT 1 FROM public.places p WHERE p.id=place_id AND p.owner_id=(select auth.uid()) AND p.verified) OR (select public.has_role((select auth.uid()),'admin')));