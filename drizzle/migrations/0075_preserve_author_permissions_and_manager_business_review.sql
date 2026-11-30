DO $$ DECLARE def text; n text; BEGIN
SELECT pg_get_functiondef(oid) INTO def FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='validate_forum_post';
EXECUTE replace(def,'''verified_visit'']','''verified_visit'',''media_visibility'',''allow_download'']');
FOREACH n IN ARRAY ARRAY['public_home_cover_candidates','public_home_covers'] LOOP
SELECT pg_get_functiondef(oid) INTO def FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname=n;
IF def IS NOT NULL THEN EXECUTE replace(def,'WHERE public.safe_flow_media(p)','WHERE p.media_visibility=''public'' AND public.safe_flow_media(p)'); END IF; END LOOP;
END $$;
CREATE FUNCTION public.guard_author_media_controls() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF TG_OP='UPDATE' AND (NEW.media_visibility IS DISTINCT FROM OLD.media_visibility OR NEW.allow_download IS DISTINCT FROM OLD.allow_download) AND coalesce(auth.role(),'')<>'service_role' AND (auth.uid() IS DISTINCT FROM OLD.user_id OR NOT public.account_is_active()) THEN RAISE EXCEPTION 'Active author required for media permissions'; END IF; RETURN NEW; END $$;
CREATE TRIGGER author_media_controls BEFORE UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.guard_author_media_controls();
CREATE OR REPLACE FUNCTION public.finalize_connect_place(_id uuid,_user uuid,_revision integer,_decision text,_reason text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE p public.places; result text; BEGIN
IF coalesce(auth.role(),'')<>'service_role' OR _decision NOT IN('approve','review','reject') THEN RAISE EXCEPTION 'Trusted listing check required'; END IF;
SELECT * INTO p FROM public.places WHERE id=_id AND listing_revision=_revision AND deleted_at IS NULL FOR UPDATE;
IF NOT FOUND OR NOT(p.contributor_id=_user OR p.owner_id=_user) OR EXISTS(SELECT 1 FROM public.account_controls WHERE user_id=_user AND suspended) THEN RETURN false; END IF;
IF _decision='approve' AND (p.cover_path IS NOT NULL OR cardinality(p.gallery_paths)>0) AND p.media_review_state<>'approved' THEN RETURN false; END IF;
result:=CASE WHEN _decision='approve' AND p.is_business AND NOT p.verified THEN 'review' ELSE _decision END;
UPDATE public.places SET is_published=result='approve',listing_decision=result,listing_reason=CASE WHEN result<>_decision THEN 'AI checks passed. Awaiting approval by the Founder or an authorized manager.' ELSE left(_reason,500) END WHERE id=_id;
INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) VALUES(_user,'listing_automated_check','places',_id,jsonb_build_object('decision',result,'revision',_revision)); RETURN true; END $$;