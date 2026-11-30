CREATE TABLE public.location_lookup_cache(cache_key text PRIMARY KEY,payload jsonb NOT NULL,expires_at timestamptz NOT NULL);
GRANT ALL ON public.location_lookup_cache TO service_role;ALTER TABLE public.location_lookup_cache ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.location_lookup_lease(id text PRIMARY KEY CHECK(id='global'),next_allowed_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.location_lookup_lease TO service_role;ALTER TABLE public.location_lookup_lease ENABLE ROW LEVEL SECURITY;INSERT INTO public.location_lookup_lease(id) VALUES('global');
CREATE FUNCTION public.claim_location_lookup() RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN UPDATE public.location_lookup_lease SET next_allowed_at=now()+interval '1 second' WHERE id='global' AND next_allowed_at<=now();RETURN FOUND;END $$;
REVOKE ALL ON FUNCTION public.claim_location_lookup() FROM PUBLIC,anon,authenticated;GRANT EXECUTE ON FUNCTION public.claim_location_lookup() TO service_role;
DO $$ DECLARE d text;BEGIN
SELECT pg_get_functiondef('public.save_connect_place(uuid,jsonb)'::regprocedure) INTO d;
d:=replace(d,'IF p.id IS NOT NULL THEN','IF p.id IS NOT NULL THEN');
d:=replace(d,'ELSE\nSELECT id INTO match_id', 'ELSE\nSELECT id INTO match_id');
d:=replace(d,'is_published,is_demo,verified,is_business) VALUES','is_published,is_demo,verified,is_business,payment_methods) VALUES');
d:=replace(d,'_user,false,false,false,p.is_business);','_user,false,false,false,p.is_business,ARRAY(SELECT jsonb_array_elements_text(coalesce(_values->''payment_methods'',''[]''::jsonb))));');
d:=replace(d,'UPDATE public.places SET name=p.name', 'IF old.verified AND (p.country_code<>old.country_code OR p.category_id<>old.category_id OR p.is_business IS DISTINCT FROM old.is_business OR p.name<>old.name OR p.city<>old.city OR p.province<>old.province) THEN RAISE EXCEPTION ''Verified business identity changes require founder review''; END IF; UPDATE public.places SET name=p.name');EXECUTE d;
END $$;
CREATE FUNCTION public.rating_account_changed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE pid uuid;BEGIN FOR pid IN SELECT DISTINCT place_id FROM public.place_ratings WHERE user_id=NEW.user_id UNION SELECT DISTINCT place_id FROM public.posts WHERE user_id=NEW.user_id AND place_id IS NOT NULL LOOP PERFORM public.refresh_place_rating(pid);END LOOP;RETURN NULL;END $$;
CREATE TRIGGER rating_account_status AFTER INSERT OR UPDATE OF suspended ON public.account_controls FOR EACH ROW EXECUTE FUNCTION public.rating_account_changed();
CREATE FUNCTION public.rating_ownership_changed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN PERFORM public.refresh_place_rating(NEW.id); END IF;RETURN NULL;END $$;
CREATE TRIGGER rating_ownership_status AFTER UPDATE OF owner_id ON public.places FOR EACH ROW EXECUTE FUNCTION public.rating_ownership_changed();