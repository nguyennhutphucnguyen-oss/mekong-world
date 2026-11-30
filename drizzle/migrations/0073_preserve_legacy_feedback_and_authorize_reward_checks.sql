DO $$ DECLARE definition text; BEGIN
SELECT pg_get_functiondef(oid) INTO definition FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='validate_feedback_edit';
IF position('IF NOT NEW.is_draft AND (NEW.rating IS NULL OR NEW.place_id IS NULL)' IN definition)=0 THEN RAISE EXCEPTION 'Unexpected Feedback guard'; END IF;
EXECUTE replace(definition,'IF NOT NEW.is_draft AND (NEW.rating IS NULL OR NEW.place_id IS NULL)','IF (TG_OP=''INSERT'' OR changed) AND NOT NEW.is_draft AND (NEW.rating IS NULL OR NEW.place_id IS NULL)');
SELECT pg_get_functiondef(oid) INTO definition FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='record_passport_points';
IF position('BEGIN IF NEW.metric_eligible' IN definition)=0 THEN RAISE EXCEPTION 'Unexpected posting reward guard'; END IF;
EXECUTE replace(definition,'BEGIN IF NEW.metric_eligible','BEGIN IF public.account_reward_excluded(NEW.user_id) THEN RETURN NEW; END IF; IF NEW.metric_eligible');
END $$;
CREATE OR REPLACE FUNCTION public.reward_recipient_eligible(_user uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NOT public.account_is_active() OR (auth.uid() IS DISTINCT FROM _user AND NOT public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'Authorized reward review required'; END IF;
RETURN NOT public.account_reward_excluded(_user) AND EXISTS(SELECT 1 FROM public.profiles WHERE id=_user) AND NOT EXISTS(SELECT 1 FROM public.account_controls WHERE user_id=_user AND suspended);
END $$;
REVOKE ALL ON FUNCTION public.reward_recipient_eligible(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.reward_recipient_eligible(uuid) TO authenticated,service_role;