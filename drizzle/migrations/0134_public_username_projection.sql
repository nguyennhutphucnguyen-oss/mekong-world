ALTER TABLE public.profiles ALTER COLUMN public_handle SET NOT NULL;
DO $$ DECLARE r record; definition text; BEGIN
 FOR r IN SELECT p.oid,p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname IN ('notify_mentions','guard_content_mentions','founder_user_search','founder_analytics_users','founder_user_detail') LOOP
  definition:=pg_get_functiondef(r.oid);
  definition:=replace(definition,'lower(p.handle)','lower(p.public_handle)');
  definition:=replace(definition,'pr.handle,','pr.public_handle AS handle,');
  definition:=replace(definition,'SELECT id, username, handle, country','SELECT id, username, public_handle AS handle, country');
  definition:=replace(definition,'OR handle ILIKE','OR public_handle ILIKE');
  definition:=replace(definition,'''handle'', handle,','''handle'', public_handle,');
  EXECUTE definition;
 END LOOP;
END $$;