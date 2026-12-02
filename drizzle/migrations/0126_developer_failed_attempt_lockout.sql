CREATE OR REPLACE FUNCTION public.reserve_dev_login(_host text, _permitted boolean)
RETURNS TABLE(attempt_id uuid, admitted boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE permit boolean := false; attempt uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('mekong-preview-owner-login'));
  IF _permitted THEN
    SELECT count(*) < 5 INTO permit FROM public.dev_login_attempts a
    WHERE a.outcome = 'failed' AND a.created_at > now() - interval '15 minutes';
  END IF;
  INSERT INTO public.dev_login_attempts(origin_host, admitted, outcome)
  VALUES(left(_host,253),permit,CASE WHEN NOT _permitted THEN 'refused' WHEN NOT permit THEN 'locked' ELSE 'pending' END)
  RETURNING id INTO attempt;
  RETURN QUERY SELECT attempt,permit;
END $$;
REVOKE ALL ON FUNCTION public.reserve_dev_login(text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_dev_login(text,boolean) TO service_role;
CREATE INDEX IF NOT EXISTS dev_login_failed_created_idx ON public.dev_login_attempts(created_at) WHERE outcome='failed';