CREATE OR REPLACE FUNCTION public.complete_member_onboarding(_name text, _country text, _language text, _accepted boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
DECLARE p public.profiles;
BEGIN
  IF auth.uid() IS NULL OR NOT public.account_is_active() THEN RAISE EXCEPTION 'Active member required' USING ERRCODE='42501'; END IF;
  SELECT * INTO p FROM public.profiles WHERE id=auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Profile unavailable'; END IF;
  IF p.account_type='business' THEN RAISE EXCEPTION 'Use business setup'; END IF;
  IF p.onboarding_completed_at IS NOT NULL OR NOT p.onboarding_required THEN
    RETURN jsonb_build_object('name',p.username,'country',p.country_code,'language',p.language,'already_completed',true);
  END IF;
  IF _accepted IS DISTINCT FROM true OR _name IS NULL OR length(btrim(_name)) NOT BETWEEN 2 AND 40 OR _country IS NULL OR _country IS DISTINCT FROM public.profile_country_iso(_country) OR length(_country)<>2 OR _language IS NULL OR _language NOT IN ('vi','en') THEN
    RAISE EXCEPTION 'Valid name, country, language and consent required';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM public.pi_identity_links WHERE user_id=auth.uid()) AND NOT (
    p.is_test AND public.account_is_test(auth.uid()) AND public.preview_test_session_allowed()
    AND EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role='user')
    AND NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role<>'user')
  ) THEN RAISE EXCEPTION 'Verified Pi identity required' USING ERRCODE='42501'; END IF;
  UPDATE public.profiles SET username=btrim(_name),country=_country,country_code=_country,language=_language,onboarding_completed_at=now(),onboarding_consent_at=now(),onboarding_required=false WHERE id=auth.uid();
  RETURN jsonb_build_object('name',btrim(_name),'country',_country,'language',_language,'already_completed',false);
END $function$;
REVOKE ALL ON FUNCTION public.complete_member_onboarding(text,text,text,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_member_onboarding(text,text,text,boolean) TO authenticated;