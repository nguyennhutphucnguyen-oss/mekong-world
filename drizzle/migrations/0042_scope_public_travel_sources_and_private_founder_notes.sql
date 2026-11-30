DROP POLICY sourced_travel_reference_read ON public.travel_references;
CREATE POLICY public_active_travel_sources ON public.travel_references FOR SELECT TO anon USING(active AND expires_at>=current_date);
CREATE POLICY member_active_or_founder_sources ON public.travel_references FOR SELECT TO authenticated USING((active AND expires_at>=current_date) OR (select public.is_founder()));
REVOKE SELECT ON public.travel_references FROM anon,authenticated;
GRANT SELECT(id,kind,country_code,city,locality,place_id,name,body,translations,source_url,latitude,longitude,phone,verified_at,expires_at,active) ON public.travel_references TO anon,authenticated;
CREATE FUNCTION public.founder_travel_references() RETURNS SETOF public.travel_references LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ BEGIN IF NOT public.is_founder() THEN RAISE EXCEPTION 'Founder required';END IF;RETURN QUERY SELECT * FROM public.travel_references ORDER BY verified_at DESC,id;END $$;
REVOKE ALL ON FUNCTION public.founder_travel_references() FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.founder_travel_references() TO authenticated;