CREATE FUNCTION public.claim_knowledge_work(_key text, _token text, _seconds integer DEFAULT 600) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF _key NOT LIKE 'knowledge:%' OR length(_token)>100 OR _seconds<2 OR _seconds>3600 THEN RETURN false; END IF;
INSERT INTO public.location_lookup_cache(cache_key,payload,expires_at) VALUES(_key,jsonb_build_object('token',_token),now()+make_interval(secs=>_seconds)) ON CONFLICT(cache_key) DO UPDATE SET payload=excluded.payload,expires_at=excluded.expires_at WHERE location_lookup_cache.expires_at<now();
RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.claim_knowledge_work(text,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_knowledge_work(text,text,integer) TO service_role;