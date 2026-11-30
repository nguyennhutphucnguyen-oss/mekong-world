CREATE TABLE public.media_assets (sha256 text PRIMARY KEY CHECK (sha256 ~ '^[a-f0-9]{64}$'), policy_version text NOT NULL, media_type text NOT NULL, perceptual_hash bit(64), width integer, height integer, metadata jsonb NOT NULL DEFAULT '{}', safety text NOT NULL DEFAULT 'unchecked', authenticity text NOT NULL DEFAULT 'uncertain', reason text NOT NULL DEFAULT '', checked_at timestamptz, lease_until timestamptz, ai_calls integer NOT NULL DEFAULT 0, cache_hits integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.media_assets TO authenticated; GRANT ALL ON public.media_assets TO service_role;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY media_assets_admin_read ON public.media_assets FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE TABLE public.media_occurrences (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),sha256 text NOT NULL REFERENCES public.media_assets(sha256), user_id uuid NOT NULL, bucket text NOT NULL, path text NOT NULL, entity_type text NOT NULL CHECK(entity_type IN ('post','place')), entity_id uuid NOT NULL, revision integer NOT NULL DEFAULT 0, source text NOT NULL DEFAULT 'original', decision text NOT NULL DEFAULT 'review', reason text NOT NULL DEFAULT '', duplicate_kind text NOT NULL DEFAULT 'none', duplicate_count integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(entity_type,entity_id,path));
GRANT SELECT ON public.media_occurrences TO authenticated; GRANT ALL ON public.media_occurrences TO service_role;
ALTER TABLE public.media_occurrences ENABLE ROW LEVEL SECURITY;
CREATE POLICY media_occurrences_owner_admin_read ON public.media_occurrences FOR SELECT TO authenticated USING (user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE INDEX media_occurrences_user_created_idx ON public.media_occurrences(user_id,created_at desc); CREATE INDEX media_occurrences_hash_idx ON public.media_occurrences(sha256); CREATE INDEX media_occurrences_entity_idx ON public.media_occurrences(entity_type,entity_id,revision); CREATE INDEX media_occurrences_queue_idx ON public.media_occurrences(decision,created_at desc);
ALTER TABLE public.posts ADD COLUMN media_review_state text NOT NULL DEFAULT 'unchecked', ADD COLUMN original_media_verified boolean NOT NULL DEFAULT false, ADD COLUMN verified_visit boolean NOT NULL DEFAULT false;
ALTER TABLE public.places ADD COLUMN media_review_state text NOT NULL DEFAULT 'unchecked';
UPDATE public.posts SET status='pending', moderation_decision='unchecked', moderation_reason='Updated media safety and authenticity checks required.',reward_eligible=false WHERE status='published' AND (media_path IS NOT NULL OR attachments<>'[]'::jsonb);
DO $$ DECLARE definition text; BEGIN SELECT pg_get_functiondef('public.validate_feedback_edit()'::regprocedure) INTO definition; EXECUTE replace(definition,'''forum_media_checked'']','''forum_media_checked'',''media_review_state'',''original_media_verified'',''verified_visit'']'); END $$;
CREATE FUNCTION public.guard_media_trust() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ DECLARE changed boolean:=false; BEGIN
IF TG_OP='UPDATE' THEN
changed := (to_jsonb(NEW)-ARRAY['status','moderation_decision','moderation_reason','reward_eligible','revision','forum_media_checked','media_review_state','original_media_verified','verified_visit']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['status','moderation_decision','moderation_reason','reward_eligible','revision','forum_media_checked','media_review_state','original_media_verified','verified_visit']);
IF changed THEN NEW.media_review_state:='unchecked'; NEW.original_media_verified:=false; NEW.verified_visit:=false; END IF;
IF (NEW.media_review_state IS DISTINCT FROM OLD.media_review_state OR NEW.original_media_verified IS DISTINCT FROM OLD.original_media_verified OR NEW.verified_visit IS DISTINCT FROM OLD.verified_visit) AND NOT changed AND coalesce(auth.role(),'')<>'service_role' THEN RAISE EXCEPTION 'Media trust is service-controlled'; END IF;
ELSIF NEW.media_review_state<>'unchecked' OR NEW.original_media_verified OR NEW.verified_visit THEN RAISE EXCEPTION 'New media must be unchecked'; END IF;
IF NEW.status='published' AND (NEW.media_path IS NOT NULL OR NEW.attachments<>'[]'::jsonb) AND NEW.media_review_state<>'approved' THEN RAISE EXCEPTION 'Media checks must approve before publication'; END IF;
IF NEW.original_media_verified AND (NEW.media_review_state<>'approved' OR NEW.photo_provenance->>'source'='external') THEN RAISE EXCEPTION 'Original media requires original evidence'; END IF;
IF NEW.verified_visit AND (NOT NEW.is_feedback OR NOT NEW.firsthand_confirmed OR NEW.place_id IS NULL OR NEW.media_review_state<>'approved') THEN RAISE EXCEPTION 'Verified visit requires firsthand place evidence'; END IF;
RETURN NEW; END $$;
CREATE TRIGGER zz_media_trust_guard BEFORE INSERT OR UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.guard_media_trust();
CREATE FUNCTION public.guard_place_media_trust() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF TG_OP='INSERT' THEN IF NEW.media_review_state<>'unchecked' THEN RAISE EXCEPTION 'New place media must be unchecked'; END IF;
ELSE IF NEW.cover_path IS DISTINCT FROM OLD.cover_path OR NEW.gallery_paths IS DISTINCT FROM OLD.gallery_paths THEN NEW.media_review_state:='unchecked'; ELSIF NEW.media_review_state IS DISTINCT FROM OLD.media_review_state AND coalesce(auth.role(),'')<>'service_role' THEN RAISE EXCEPTION 'Place media checks are service-controlled'; END IF; END IF;
RETURN NEW; END $$;
CREATE TRIGGER zz_place_media_trust_guard BEFORE INSERT OR UPDATE ON public.places FOR EACH ROW EXECUTE FUNCTION public.guard_place_media_trust();
CREATE FUNCTION public.find_media_duplicates(_sha text,_ph bit(64),_entity uuid) RETURNS TABLE(duplicate_kind text,duplicate_count bigint) LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
SELECT CASE WHEN a.sha256=_sha THEN 'exact' ELSE 'near' END,count(*) FROM public.media_assets a JOIN public.media_occurrences o ON o.sha256=a.sha256 WHERE o.entity_id<>_entity AND (a.sha256=_sha OR (_ph IS NOT NULL AND a.perceptual_hash IS NOT NULL AND bit_count(a.perceptual_hash # _ph)<=6)) GROUP BY 1;
$$;
REVOKE EXECUTE ON FUNCTION public.find_media_duplicates(text,bit,uuid) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.find_media_duplicates(text,bit,uuid) TO service_role;
CREATE FUNCTION public.review_media_evidence(_id uuid,_approve boolean,_note text,_original boolean,_visit boolean) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE p public.posts; a jsonb; BEGIN
IF NOT public.has_role((select auth.uid()),'admin') OR NOT public.account_is_active() OR length(trim(_note)) NOT BETWEEN 10 AND 1000 THEN RAISE EXCEPTION 'Active administrator and evidence note required'; END IF;
SELECT * INTO p FROM public.posts WHERE id=_id FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Post unavailable'; END IF;
IF _approve THEN
IF p.media_type='video' OR EXISTS(SELECT 1 FROM jsonb_array_elements(p.attachments) a WHERE a->>'type'='video') THEN RAISE EXCEPTION 'Trusted video keyframe/audio checks unavailable'; END IF;
IF p.media_path IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.media_occurrences o JOIN public.media_assets a ON a.sha256=o.sha256 WHERE o.entity_id=p.id AND o.path=p.media_path AND o.revision=p.revision AND a.policy_version='media-v1' AND a.safety='approve') THEN RAISE EXCEPTION 'Required media safety checks missing'; END IF;
FOR a IN SELECT * FROM jsonb_array_elements(p.attachments) LOOP IF NOT EXISTS(SELECT 1 FROM public.media_occurrences o JOIN public.media_assets m ON m.sha256=o.sha256 WHERE o.entity_id=p.id AND o.path=a->>'path' AND o.revision=p.revision AND m.policy_version='media-v1' AND m.safety='approve') THEN RAISE EXCEPTION 'Required media safety checks missing'; END IF; END LOOP;
IF _original AND (p.photo_provenance->>'source'='external' OR p.media_path IS NULL) THEN RAISE EXCEPTION 'Sourced or missing media cannot be verified original'; END IF;
IF _visit AND (NOT p.is_feedback OR NOT p.firsthand_confirmed OR p.place_id IS NULL OR NOT _original) THEN RAISE EXCEPTION 'Verified visit needs firsthand original evidence and linked place'; END IF;
END IF;
-- Trust update runs as a dedicated, tightly scoped verified admin operation.
PERFORM set_config('request.jwt.claim.role','service_role',true);
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',(select auth.uid()),'role','service_role')::text,true);
UPDATE public.posts SET media_review_state=CASE WHEN _approve THEN 'approved' ELSE 'rejected' END, original_media_verified=_approve AND _original,verified_visit=_approve AND _visit,forum_media_checked=CASE WHEN forum_country IS NOT NULL THEN _approve ELSE forum_media_checked END,status=CASE WHEN _approve THEN 'published' ELSE 'hidden' END,moderation_decision='manual',moderation_reason=left(_note,500),reward_eligible=false WHERE id=_id;
UPDATE public.media_occurrences SET decision=CASE WHEN _approve THEN 'approve' ELSE 'reject' END,reason=left(_note,500) WHERE entity_id=_id AND revision=p.revision;
INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) VALUES ((select auth.uid()),'media_evidence_review','posts',_id,jsonb_build_object('approved',_approve,'original',_original,'verified_visit',_visit,'evidence_note',_note)); RETURN true; END $$;
REVOKE EXECUTE ON FUNCTION public.review_media_evidence(uuid,boolean,text,boolean,boolean) FROM public,anon; GRANT EXECUTE ON FUNCTION public.review_media_evidence(uuid,boolean,text,boolean,boolean) TO authenticated,service_role;