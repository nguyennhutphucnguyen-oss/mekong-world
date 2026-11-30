DO $$ DECLARE definition text; BEGIN
SELECT pg_get_functiondef('public.validate_feedback_edit()'::regprocedure) INTO definition;
IF position('''reward_eligible'',''revision'']' in definition)=0 THEN RAISE EXCEPTION 'Expected review edit guard missing'; END IF;
EXECUTE replace(definition,'''reward_eligible'',''revision'']','''reward_eligible'',''revision'',''forum_media_checked'']');
END $$;