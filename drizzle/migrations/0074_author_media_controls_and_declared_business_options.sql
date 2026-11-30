ALTER TABLE public.posts ADD COLUMN media_visibility text NOT NULL DEFAULT 'public' CHECK(media_visibility IN('public','private','withdrawn')), ADD COLUMN allow_download boolean NOT NULL DEFAULT false;
ALTER TABLE public.member_reuse_preferences ADD COLUMN allow_download boolean NOT NULL DEFAULT true;
ALTER TABLE public.places ADD COLUMN accepted_cryptocurrencies text[] NOT NULL DEFAULT '{}', ADD COLUMN service_links jsonb NOT NULL DEFAULT '{}';
CREATE POLICY author_media_visibility ON public.posts AS RESTRICTIVE FOR SELECT TO anon,authenticated USING(media_visibility='public' OR user_id=(select auth.uid()));
DO $$ DECLARE def text; n text; BEGIN
FOREACH n IN ARRAY ARRAY['validate_feedback_edit','guard_media_trust'] LOOP
SELECT pg_get_functiondef(oid) INTO def FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname=n;
IF def IS NULL OR position('''verified_visit'']' IN def)=0 THEN RAISE EXCEPTION 'Unexpected guard %',n; END IF;
EXECUTE replace(def,'''verified_visit'']','''verified_visit'',''media_visibility'',''allow_download'']'); END LOOP;
SELECT pg_get_functiondef(oid) INTO def FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='safe_flow_media';
IF def IS NULL OR position('SELECT p.status' IN def)=0 THEN RAISE EXCEPTION 'Unexpected shared media predicate'; END IF;
EXECUTE replace(def,'SELECT p.status','SELECT p.media_visibility=''public'' AND p.status'); END $$;
CREATE FUNCTION public.set_my_media_controls(_post uuid,_visibility text,_download boolean) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE p public.posts; BEGIN
IF NOT public.account_is_active() OR _visibility NOT IN('public','private','withdrawn') THEN RAISE EXCEPTION 'Active author and valid visibility required'; END IF;
SELECT * INTO p FROM public.posts WHERE id=_post AND user_id=auth.uid() FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Your original post required'; END IF;
UPDATE public.posts SET media_visibility=_visibility,allow_download=_download WHERE id=p.id; RETURN true; END $$;
REVOKE ALL ON FUNCTION public.set_my_media_controls(uuid,text,boolean) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.set_my_media_controls(uuid,text,boolean) TO authenticated,service_role;
CREATE FUNCTION public.public_download_permission(_post uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.posts p LEFT JOIN public.member_reuse_preferences r ON r.user_id=p.user_id WHERE p.id=_post AND p.media_visibility='public' AND p.allow_download AND coalesce(r.allow_download,true) AND public.safe_flow_media(p) AND (p.original_media_verified OR p.photo_provenance->>'source'='original' OR p.photo_provenance->>'rights_confirmed'='true')); $$;
REVOKE ALL ON FUNCTION public.public_download_permission(uuid) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.public_download_permission(uuid) TO anon,authenticated,service_role;
CREATE FUNCTION public.block_reused_media_earnings() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NEW.kind='earn' AND NEW.reward_type='post' AND EXISTS(SELECT 1 FROM public.posts p WHERE p.id=NEW.source_id AND (p.photo_provenance->>'source'='external' OR p.photo_provenance ? 'repost_of' OR EXISTS(SELECT 1 FROM public.media_occurrences o WHERE o.entity_id=p.id AND o.entity_type='post' AND o.duplicate_kind IN('exact','near') AND o.duplicate_count>0))) THEN RETURN NULL; END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.block_reused_media_earnings() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER a0_block_reused_media BEFORE INSERT ON public.passport_points FOR EACH ROW EXECUTE FUNCTION public.block_reused_media_earnings();