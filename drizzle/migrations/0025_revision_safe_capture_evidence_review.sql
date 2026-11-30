DO $$ DECLARE d text; BEGIN
SELECT pg_get_functiondef('public.finalize_media_evidence(uuid,uuid,boolean,text,boolean,boolean)'::regprocedure) INTO d;
d:=replace(d,'_visit boolean)','_visit boolean, _revision integer)');
d:=replace(d,'IF NOT FOUND THEN RAISE EXCEPTION ''Post unavailable''; END IF;','IF NOT FOUND OR p.revision<>_revision THEN RAISE EXCEPTION ''Post changed; review the current revision''; END IF;');
EXECUTE d;
SELECT pg_get_functiondef('public.guard_media_trust()'::regprocedure) INTO d;
d:=replace(d,'RETURN NEW; END','IF NEW.is_feedback AND NEW.photo_provenance->>''source''=''external'' THEN RAISE EXCEPTION ''Feedback requires firsthand original media''; END IF; RETURN NEW; END');EXECUTE d;
END $$;
REVOKE EXECUTE ON FUNCTION public.finalize_media_evidence(uuid,uuid,boolean,text,boolean,boolean) FROM service_role;
REVOKE EXECUTE ON FUNCTION public.finalize_media_evidence(uuid,uuid,boolean,text,boolean,boolean,integer) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.finalize_media_evidence(uuid,uuid,boolean,text,boolean,boolean,integer) TO service_role;