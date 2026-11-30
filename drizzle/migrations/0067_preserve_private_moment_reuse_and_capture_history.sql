DO $$ DECLARE body text; BEGIN SELECT pg_get_functiondef('public.save_simple_moment(uuid,jsonb,jsonb)'::regprocedure) INTO body;
body:=replace(body,'(coalesce((_values->>''allow_flow'')::boolean,false) AND NOT private_draft)','coalesce((_values->>''allow_flow'')::boolean,false)');
body:=replace(body,'(coalesce((_values->>''allow_cover'')::boolean,false) AND NOT private_draft AND vis=''public'')','coalesce((_values->>''allow_cover'')::boolean,false)');
body:=replace(body,'ELSE INSERT INTO public.post_location_evidence','ELSIF NOT (_values->>''id'' IS NOT NULL AND p.media_path=_values->>''path'' AND _location IS NULL AND EXISTS(SELECT 1 FROM public.post_location_evidence e WHERE e.post_id=ident AND e.user_id=_user AND e.country_code IS NOT DISTINCT FROM code AND e.locality=loc)) THEN INSERT INTO public.post_location_evidence');
EXECUTE body;
SELECT pg_get_functiondef('public.valid_public_photo_records()'::regprocedure) INTO body;
body:=replace(body,'coalesce(p.forum_country,p.gallery_country) AS code','CASE WHEN p.location_visibility=''public'' THEN coalesce(p.forum_country,p.gallery_country) ELSE NULL END AS code');
EXECUTE body;
END $$;