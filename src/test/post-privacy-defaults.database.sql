-- Transaction-only verification; no users or messages are created and no rows persist.
BEGIN;
SELECT set_config('request.jwt.claim.role','service_role',true);
DO $$ DECLARE owner_id uuid; test_id uuid:=gen_random_uuid(); p public.posts; BEGIN
 SELECT user_id INTO STRICT owner_id FROM public.user_roles WHERE role='owner';
 INSERT INTO public.posts(id,user_id,body,status) VALUES(test_id,owner_id,'Rollback-only privacy verification','pending');
 SELECT * INTO p FROM public.posts WHERE id=test_id;
 IF p.audience='public' AND (NOT p.allow_download OR p.sharing_policy<>'everyone' OR p.privacy_version<>2) THEN RAISE EXCEPTION 'New public reuse defaults failed'; END IF;
 UPDATE public.posts SET audience='public' WHERE id=test_id;
 SELECT * INTO p FROM public.posts WHERE id=test_id;
 IF NOT p.allow_download OR p.sharing_policy<>'everyone' THEN RAISE EXCEPTION 'Chosen public audience lacks defaults'; END IF;
 PERFORM set_config('request.jwt.claim.sub',owner_id::text,true);
 PERFORM public.set_my_media_controls(test_id,'private',true);
 SELECT * INTO p FROM public.posts WHERE id=test_id;
 IF p.audience<>'only_me' OR p.media_visibility<>'private' OR p.allow_download OR p.sharing_policy<>'nobody' THEN RAISE EXCEPTION 'Private reuse guard failed'; END IF;
 PERFORM public.set_my_media_controls(test_id,'public',false);
 SELECT * INTO p FROM public.posts WHERE id=test_id;
 IF p.audience<>'public' OR NOT p.allow_download OR p.sharing_policy<>'everyone' THEN RAISE EXCEPTION 'Public reuse guard failed'; END IF;
 UPDATE public.posts SET audience='followers' WHERE id=test_id;
 PERFORM public.set_my_media_controls(test_id,'followers',true);
 SELECT * INTO p FROM public.posts WHERE id=test_id;
 IF p.audience<>'followers' OR p.allow_download THEN RAISE EXCEPTION 'Followers audience changed or public reuse allowed'; END IF;
 BEGIN PERFORM public.set_my_media_controls(test_id,'withdrawn',true); RAISE EXCEPTION 'Retired withdrawal accepted'; EXCEPTION WHEN raise_exception THEN IF SQLERRM='Retired withdrawal accepted' THEN RAISE; END IF; END;
END $$;
SELECT 'POST_PRIVACY_RULES_PASSED' AS result;
ROLLBACK;