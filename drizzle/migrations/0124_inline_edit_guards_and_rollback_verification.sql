DO $$ DECLARE d text; BEGIN SELECT pg_get_functiondef('public.edit_post_inline(uuid,integer,text,jsonb,text,text,text,text,uuid,text,jsonb)'::regprocedure) INTO d;
d:=replace(d,'IF _country IS NOT NULL AND _country !~','IF _body IS NULL OR _feeling IS NULL OR _audience IS NULL OR _visibility IS NULL OR _locality IS NULL THEN RAISE EXCEPTION ''Invalid edit fields''; END IF; IF _country IS NOT NULL AND _country !~');
d:=replace(d,'prov:=p.photo_provenance;','IF _poll IS NOT NULL AND EXISTS(SELECT 1 FROM jsonb_array_elements(_poll->''options'') option WHERE jsonb_typeof(option)<>''string'' OR length(trim(option#>>''{}'')) NOT BETWEEN 1 AND 80 OR public.contains_external_link(option#>>''{}'')) THEN RAISE EXCEPTION ''Invalid poll options''; END IF; prov:=p.photo_provenance;');EXECUTE d;END $$;
DO $$ DECLARE p public.posts; r record; original_claims text:=current_setting('request.jwt.claims',true); likes_before bigint;comments_before bigint;passed boolean:=false; BEGIN
BEGIN
PERFORM set_config('request.jwt.claims','{"sub":"dfaa6ff1-7f38-4aed-808f-ccf7280dcdd6","role":"authenticated"}',true);
SELECT * INTO p FROM public.posts WHERE id='5196f550-cbaf-4d32-8b1f-7346e4a6d5f1';IF NOT FOUND THEN RAISE EXCEPTION 'Verification source unavailable';END IF;
SELECT count(*) INTO likes_before FROM public.likes WHERE post_id=p.id;SELECT count(*) INTO comments_before FROM public.comments WHERE post_id=p.id;
SELECT * INTO r FROM public.edit_post_inline(p.id,p.revision,p.body,p.attachments,p.feeling,p.audience,p.gallery_country,'Cairo',NULL,'public',p.poll);
IF r.id<>p.id OR r.revision<=p.revision THEN RAISE EXCEPTION 'Identity/revision verification failed';END IF;
IF (SELECT count(*) FROM public.likes WHERE post_id=p.id)<>likes_before OR (SELECT count(*) FROM public.comments WHERE post_id=p.id)<>comments_before THEN RAISE EXCEPTION 'Interaction preservation failed';END IF;
IF NOT EXISTS(SELECT 1 FROM public.posts WHERE id=p.id AND status='pending' AND moderation_decision='unchecked' AND edited_at IS NOT NULL) THEN RAISE EXCEPTION 'Moderation reset failed';END IF;
BEGIN PERFORM public.edit_post_inline(p.id,r.revision,'example.com',p.attachments,p.feeling,p.audience,p.gallery_country,'Cairo',NULL,'public',p.poll);RAISE EXCEPTION 'URL rejection failed';EXCEPTION WHEN others THEN IF SQLERRM NOT LIKE 'Mekong World%' THEN RAISE;END IF;END;
RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='Verification passed; rollback test changes';
EXCEPTION WHEN SQLSTATE 'ZX001' THEN passed:=true;END;
PERFORM set_config('request.jwt.claims',coalesce(original_claims,''),true);IF NOT passed THEN RAISE EXCEPTION 'Verification did not complete';END IF;END $$;