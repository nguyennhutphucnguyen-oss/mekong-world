ALTER TABLE public.posts ADD COLUMN edited_at timestamptz;
CREATE FUNCTION public.contains_external_link(_text text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT coalesce(_text,'') ~* '(https?[[:space:]]*:[[:space:]]*/|www[[:space:]]*\.|t\.me\y|bit\.ly\y|([[:alnum:]-]+\.)+[[:alpha:]]{2,24}([^[:alnum:]_]|$)|[[:alnum:]-]+\[\.\][[:alpha:]]{2,24})'; $$;
GRANT EXECUTE ON FUNCTION public.contains_external_link(text) TO anon,authenticated,service_role;
CREATE FUNCTION public.guard_community_external_links() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ DECLARE a jsonb; BEGIN
IF TG_OP='INSERT' OR NEW.body IS DISTINCT FROM OLD.body THEN IF public.contains_external_link(NEW.body) THEN RAISE EXCEPTION 'Mekong World không cho phép gắn link bên ngoài để bảo vệ cộng đồng.'; END IF; END IF;
IF TG_TABLE_NAME='posts' THEN
IF TG_OP='INSERT' OR NEW.link_url IS DISTINCT FROM OLD.link_url THEN IF coalesce(NEW.link_url,'')<>'' THEN RAISE EXCEPTION 'Mekong World không cho phép gắn link bên ngoài để bảo vệ cộng đồng.'; END IF; END IF;
IF TG_OP='INSERT' OR NEW.attachments IS DISTINCT FROM OLD.attachments THEN FOR a IN SELECT * FROM jsonb_array_elements(NEW.attachments) LOOP IF public.contains_external_link(a->>'caption') THEN RAISE EXCEPTION 'Mekong World không cho phép gắn link bên ngoài để bảo vệ cộng đồng.'; END IF; END LOOP; END IF;
END IF; RETURN NEW; END $$;
CREATE TRIGGER aab_no_external_links BEFORE INSERT OR UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.guard_community_external_links();
CREATE TRIGGER aab_no_external_links BEFORE INSERT OR UPDATE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.guard_community_external_links();
CREATE TRIGGER aab_no_external_links BEFORE INSERT OR UPDATE ON public.country_chat_messages FOR EACH ROW EXECUTE FUNCTION public.guard_community_external_links();
DO $$ DECLARE d text;BEGIN
SELECT pg_get_functiondef('public.validate_gallery_photo()'::regprocedure) INTO d;d:=replace(d,'jsonb_array_length(NEW.attachments)<>1','jsonb_array_length(NEW.attachments) NOT BETWEEN 1 AND 8');d:=replace(d,'One privately owned uploaded image required','Privately owned uploaded images required');EXECUTE d;
SELECT pg_get_functiondef('public.guard_flow_post()'::regprocedure) INTO d;d:=replace(d,'jsonb_array_length(NEW.attachments)<>1','jsonb_array_length(NEW.attachments) NOT BETWEEN 1 AND 8');EXECUTE d;
END $$;
CREATE FUNCTION public.edit_post_inline(_post uuid,_revision integer,_body text,_media jsonb,_feeling text,_audience text,_country text,_locality text,_place uuid,_visibility text,_poll jsonb) RETURNS TABLE(id uuid,revision integer) LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE p public.posts; a jsonb; prov jsonb; limit_body integer; BEGIN
IF auth.uid() IS NULL OR NOT public.account_is_active() THEN RAISE EXCEPTION 'Active author required'; END IF;
SELECT * INTO p FROM public.posts WHERE posts.id=_post AND user_id=auth.uid() FOR UPDATE;IF NOT FOUND OR p.revision<>_revision THEN RAISE EXCEPTION 'Post changed or unavailable; reload before editing'; END IF;
limit_body:=CASE WHEN p.is_gallery OR p.is_simple_moment THEN 300 WHEN p.is_flow THEN 1000 ELSE 3000 END;
IF length(_body)>limit_body OR public.contains_external_link(_body) OR length(_feeling)>40 OR public.contains_external_link(_feeling) THEN RAISE EXCEPTION 'Mekong World không cho phép gắn link bên ngoài để bảo vệ cộng đồng.'; END IF;
IF jsonb_typeof(_media)<>'array' OR jsonb_array_length(_media)>8 OR ((p.is_gallery OR p.is_flow OR p.is_simple_moment) AND jsonb_array_length(_media)=0) THEN RAISE EXCEPTION 'Invalid media'; END IF;
FOR a IN SELECT * FROM jsonb_array_elements(_media) LOOP IF split_part(a->>'path','/',1)<>auth.uid()::text OR position('..' in a->>'path')>0 OR length(a->>'path')>300 OR a->>'type' NOT IN('image','video') OR (p.is_gallery AND a->>'type'<>'image') OR public.contains_external_link(a->>'caption') THEN RAISE EXCEPTION 'Invalid own media'; END IF;END LOOP;
IF _audience NOT IN('public','only_me') AND NOT(_audience='followers' AND p.audience='followers') THEN RAISE EXCEPTION 'Choose public or private'; END IF;
IF _visibility NOT IN('public','hidden') OR (_visibility='hidden' AND (_country IS NOT NULL OR _place IS NOT NULL OR coalesce(_locality,'')<>'')) OR length(_locality)>120 THEN RAISE EXCEPTION 'Invalid location';END IF;
IF _country IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.country_catalog WHERE code=_country) THEN RAISE EXCEPTION 'Invalid country'; END IF;
IF _place IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.places WHERE places.id=_place AND is_published AND NOT is_demo AND deleted_at IS NULL AND country_code=_country) THEN RAISE EXCEPTION 'Place unavailable'; END IF;
IF p.forum_country IS NOT NULL AND (_place IS NOT NULL OR (_country IS NOT NULL AND _country<>p.forum_country)) THEN RAISE EXCEPTION 'Forum country is immutable'; END IF;
IF _poll IS DISTINCT FROM p.poll AND EXISTS(SELECT 1 FROM public.post_poll_votes WHERE post_id=p.id) THEN RAISE EXCEPTION 'Poll cannot change after votes'; END IF;
IF _poll IS NOT NULL AND (NOT p.is_share OR jsonb_typeof(_poll->'options')<>'array' OR jsonb_array_length(_poll->'options') NOT BETWEEN 2 AND 4) THEN RAISE EXCEPTION 'Invalid poll'; END IF;
prov:=p.photo_provenance;IF jsonb_typeof(prov)<>'object' THEN prov:='{}'::jsonb;END IF;
IF p.forum_country IS NULL THEN prov:=prov||jsonb_build_object('locality',coalesce(_locality,''),'province','');END IF;
UPDATE public.posts SET body=_body,feeling=_feeling,attachments=_media,media_path=_media->0->>'path',media_type=_media->0->>'type',photo_provenance=prov,gallery_country=CASE WHEN p.forum_country IS NULL THEN _country ELSE p.gallery_country END,place_id=CASE WHEN p.forum_country IS NULL THEN _place ELSE p.place_id END,location_visibility=_visibility,poll=_poll,edited_at=clock_timestamp(),status='pending',moderation_decision='unchecked',moderation_reason='',reward_eligible=false WHERE posts.id=p.id;
IF _audience IS DISTINCT FROM p.audience THEN PERFORM public.set_my_media_controls(p.id,CASE WHEN _audience='only_me' THEN 'private' ELSE _audience END,_audience='public'); END IF;
RETURN QUERY SELECT posts.id,posts.revision FROM public.posts WHERE posts.id=p.id;
END $$;
REVOKE ALL ON FUNCTION public.edit_post_inline(uuid,integer,text,jsonb,text,text,text,text,uuid,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.edit_post_inline(uuid,integer,text,jsonb,text,text,text,text,uuid,text,jsonb) TO authenticated;
