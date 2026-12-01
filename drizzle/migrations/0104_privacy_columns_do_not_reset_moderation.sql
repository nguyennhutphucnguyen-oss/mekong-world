DO $$ DECLARE n text; d text; BEGIN
FOREACH n IN ARRAY ARRAY['guard_media_trust','validate_feedback_edit'] LOOP
SELECT pg_get_functiondef(oid) INTO STRICT d FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname=n;
d:=replace(d,'''media_visibility'',''allow_download'']','''media_visibility'',''allow_download'',''audience'',''comments_policy'',''sharing_policy'',''tagging_policy'',''discoverable'',''privacy_version'']');
EXECUTE d; END LOOP; END $$;
SELECT set_config('request.jwt.claim.role','service_role',true);
SELECT set_config('request.jwt.claims','{"role":"service_role"}',true);
UPDATE public.posts p SET status='published', moderation_decision='approve', moderation_reason='Restored after privacy settings update.', media_review_state='approved', forum_media_checked=(p.forum_country IS NOT NULL OR p.forum_media_checked)
WHERE p.status='pending' AND p.moderation_decision='unchecked' AND NOT p.is_draft AND p.revision=1
AND p.media_type IS DISTINCT FROM 'video' AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(p.attachments) a WHERE a->>'type'='video')
AND EXISTS(SELECT 1 FROM public.media_occurrences o WHERE o.entity_type='post' AND o.entity_id=p.id AND o.revision=0)
AND NOT EXISTS(SELECT 1 FROM public.media_occurrences o WHERE o.entity_type='post' AND o.entity_id=p.id AND o.decision<>'approve');