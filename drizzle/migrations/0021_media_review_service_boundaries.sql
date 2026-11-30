REVOKE EXECUTE ON FUNCTION public.review_media_evidence(uuid,boolean,text,boolean,boolean) FROM authenticated,service_role;
CREATE FUNCTION public.record_media_cache_hit(_sha text) RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$ UPDATE public.media_assets SET cache_hits=cache_hits+1 WHERE sha256=_sha; $$;
REVOKE EXECUTE ON FUNCTION public.record_media_cache_hit(text) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.record_media_cache_hit(text) TO service_role;
DO $$ DECLARE d text; BEGIN SELECT pg_get_functiondef('public.validate_forum_post()'::regprocedure) INTO d; EXECUTE replace(d,'''forum_media_checked'']','''forum_media_checked'',''media_review_state'',''original_media_verified'',''verified_visit'']'); END $$;
CREATE FUNCTION public.record_post_media_review(_id uuid,_user uuid,_revision integer,_state text) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$ DECLARE p public.posts;a jsonb; BEGIN
IF _state NOT IN ('approved','review','rejected') THEN RAISE EXCEPTION 'Invalid media outcome'; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended(_user::text,0));
IF EXISTS(SELECT 1 FROM public.account_controls WHERE user_id=_user AND suspended) THEN RETURN false; END IF;
SELECT * INTO p FROM public.posts WHERE id=_id AND user_id=_user AND revision=_revision AND status='pending' AND NOT is_draft FOR UPDATE; IF NOT FOUND THEN RETURN false; END IF;
IF _state='approved' THEN
IF p.media_type='video' OR EXISTS(SELECT 1 FROM jsonb_array_elements(p.attachments) a WHERE a->>'type'='video') THEN RAISE EXCEPTION 'Video checks incomplete'; END IF;
IF p.media_path IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.media_occurrences o JOIN public.media_assets m ON m.sha256=o.sha256 WHERE o.entity_id=p.id AND o.path=p.media_path AND o.revision=p.revision AND o.decision='approve' AND m.safety='approve' AND m.policy_version='media-v1') THEN RAISE EXCEPTION 'Required media check missing'; END IF;
FOR a IN SELECT * FROM jsonb_array_elements(p.attachments) LOOP IF NOT EXISTS(SELECT 1 FROM public.media_occurrences o JOIN public.media_assets m ON m.sha256=o.sha256 WHERE o.entity_id=p.id AND o.path=a->>'path' AND o.revision=p.revision AND o.decision='approve' AND m.safety='approve' AND m.policy_version='media-v1') THEN RAISE EXCEPTION 'Required attachment check missing'; END IF; END LOOP;
END IF;
UPDATE public.posts SET media_review_state=_state WHERE id=_id; RETURN true; END $$;
REVOKE EXECUTE ON FUNCTION public.record_post_media_review(uuid,uuid,integer,text) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.record_post_media_review(uuid,uuid,integer,text) TO service_role;
CREATE FUNCTION public.finalize_media_evidence(_actor uuid,_id uuid,_approve boolean,_note text,_original boolean,_visit boolean) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$ DECLARE p public.posts;a jsonb; BEGIN
PERFORM pg_advisory_xact_lock(hashtextextended(_actor::text,0));
IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_actor AND role='admin') OR EXISTS(SELECT 1 FROM public.account_controls WHERE user_id=_actor AND suspended) OR length(trim(_note)) NOT BETWEEN 10 AND 1000 THEN RAISE EXCEPTION 'Active administrator and evidence note required'; END IF;
SELECT * INTO p FROM public.posts WHERE id=_id FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Post unavailable'; END IF;
IF EXISTS(SELECT 1 FROM public.account_controls WHERE user_id=p.user_id AND suspended) THEN RAISE EXCEPTION 'Suspended content cannot be approved'; END IF;
IF _approve THEN
IF p.is_draft OR p.media_type='video' OR EXISTS(SELECT 1 FROM jsonb_array_elements(p.attachments) a WHERE a->>'type'='video') THEN RAISE EXCEPTION 'Trusted video checks unavailable or draft'; END IF;
IF p.media_path IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.media_occurrences o JOIN public.media_assets m ON m.sha256=o.sha256 WHERE o.entity_id=p.id AND o.path=p.media_path AND o.revision=p.revision AND m.policy_version='media-v1' AND m.safety='approve') THEN RAISE EXCEPTION 'Required media safety checks missing'; END IF;
FOR a IN SELECT * FROM jsonb_array_elements(p.attachments) LOOP IF NOT EXISTS(SELECT 1 FROM public.media_occurrences o JOIN public.media_assets m ON m.sha256=o.sha256 WHERE o.entity_id=p.id AND o.path=a->>'path' AND o.revision=p.revision AND m.policy_version='media-v1' AND m.safety='approve') THEN RAISE EXCEPTION 'Required media safety checks missing'; END IF; END LOOP;
IF _original AND (p.photo_provenance->>'source'='external' OR p.media_path IS NULL) THEN RAISE EXCEPTION 'Sourced or missing media cannot be verified original'; END IF;
IF _visit AND (NOT p.is_feedback OR NOT p.firsthand_confirmed OR p.place_id IS NULL OR NOT _original) THEN RAISE EXCEPTION 'Verified visit needs firsthand original evidence and linked place'; END IF;
END IF;
UPDATE public.posts SET media_review_state=CASE WHEN _approve THEN 'approved' ELSE 'rejected' END, original_media_verified=_approve AND _original,verified_visit=_approve AND _visit,forum_media_checked=CASE WHEN forum_country IS NOT NULL THEN _approve ELSE forum_media_checked END,status=CASE WHEN _approve THEN 'published' ELSE 'hidden' END,moderation_decision='manual',moderation_reason=CASE WHEN _approve THEN 'Approved after moderator evidence review.' ELSE 'Not approved after moderator evidence review. You may appeal.' END,reward_eligible=false WHERE id=_id;
UPDATE public.media_occurrences SET decision=CASE WHEN _approve THEN 'approve' ELSE 'reject' END WHERE entity_id=_id AND revision=p.revision;
INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) VALUES (_actor,'media_evidence_review','posts',_id,jsonb_build_object('approved',_approve,'original',_original,'verified_visit',_visit,'evidence_note',_note)); RETURN true; END $$;
REVOKE EXECUTE ON FUNCTION public.finalize_media_evidence(uuid,uuid,boolean,text,boolean,boolean) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.finalize_media_evidence(uuid,uuid,boolean,text,boolean,boolean) TO service_role;
CREATE FUNCTION public.cleanup_media_occurrences() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN DELETE FROM public.media_occurrences WHERE entity_type=CASE TG_TABLE_NAME WHEN 'posts' THEN 'post' ELSE 'place' END AND entity_id=OLD.id; RETURN OLD; END $$;
CREATE TRIGGER cleanup_post_media AFTER DELETE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.cleanup_media_occurrences();