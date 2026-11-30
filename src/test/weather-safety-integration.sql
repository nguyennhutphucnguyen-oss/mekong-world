-- Rollback-only checks against actual database constraints; no push is sent.
BEGIN;
DO $$ DECLARE u uuid;a uuid;r uuid;BEGIN
SELECT id INTO u FROM public.profiles ORDER BY id LIMIT 1;
SELECT id INTO a FROM public.travel_safety_alerts WHERE active AND expires_at>now() LIMIT 1;
IF u IS NULL OR a IS NULL THEN RAISE EXCEPTION 'Real member and official alert needed for constraint tests';END IF;
INSERT INTO public.travel_notification_history(user_id,notification_day,alert_ids,status) VALUES(u,current_date,ARRAY[a],'failed') RETURNING id INTO r;
BEGIN INSERT INTO public.travel_notification_history(user_id,notification_day,alert_ids) VALUES(u,current_date,ARRAY[a]);RAISE EXCEPTION 'Duplicate daily attempt accepted';EXCEPTION WHEN unique_violation THEN NULL;END;
INSERT INTO public.travel_notification_history(user_id,notification_day,alert_ids) VALUES(u,current_date+1,ARRAY[a]);
IF (SELECT count(*) FROM public.travel_notification_history WHERE user_id=u AND notification_day IN(current_date,current_date+1))<>2 THEN RAISE EXCEPTION 'Daily attempt constraint failed';END IF;
INSERT INTO public.travel_safety_preferences(user_id) VALUES(u) ON CONFLICT(user_id) DO NOTHING;
BEGIN UPDATE public.travel_safety_preferences SET push_enabled=true WHERE user_id=u;RAISE EXCEPTION 'Push unexpectedly enabled';EXCEPTION WHEN check_violation OR insufficient_privilege THEN NULL;END;
IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.travel_safety_preferences'::regclass AND contype='c' AND pg_get_constraintdef(oid) LIKE '%push_enabled = false%') THEN RAISE EXCEPTION 'Database push-off constraint missing';END IF;
IF has_function_privilege('authenticated','public.reserve_travel_notification(uuid,uuid[])','EXECUTE') THEN RAISE EXCEPTION 'Member can reserve push';END IF;
IF has_function_privilege('anon','public.save_travel_safety_alert(jsonb,text)','EXECUTE') THEN RAISE EXCEPTION 'Visitor can write alerts';END IF;
IF has_table_privilege('anon','public.travel_safety_preferences','SELECT') THEN RAISE EXCEPTION 'Visitor can read private preferences';END IF;
RAISE NOTICE 'PASS: daily uniqueness including failed attempts, next-day attempt, disabled push, private preferences and unauthorized alert/push grants';END $$;
ROLLBACK;