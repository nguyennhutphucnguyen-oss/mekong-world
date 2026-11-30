DO $$ DECLARE def text; n text; BEGIN
FOREACH n IN ARRAY ARRAY['valid_public_photo_records','public_world_forum_posts'] LOOP
SELECT pg_get_functiondef(oid) INTO def FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname=n;
IF def IS NULL OR position('WHERE p.status=''published''' IN def)=0 THEN RAISE EXCEPTION 'Unexpected public projection %',n; END IF;
EXECUTE replace(def,'WHERE p.status=''published''','WHERE p.media_visibility=''public'' AND p.status=''published'''); END LOOP;
SELECT pg_get_functiondef(oid) INTO def FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='public_home_cover_candidates';
EXECUTE replace(def,'WHERE f.allow_cover','WHERE p.media_visibility=''public'' AND f.allow_cover'); END $$;