-- Notification trigger/RLS checks. Every fixture rolls back via the final exception.
DO $$ DECLARE
 a uuid; b uuid; c uuid; p uuid := gen_random_uuid(); n int; cnt int; seen int;
BEGIN
 SELECT id INTO a FROM public.profiles ORDER BY id LIMIT 1;
 SELECT id INTO b FROM public.profiles WHERE id <> a AND NOT EXISTS (SELECT 1 FROM public.account_controls WHERE user_id = profiles.id AND suspended) ORDER BY id LIMIT 1;
 SELECT id INTO c FROM public.profiles WHERE id NOT IN (a, b) AND NOT EXISTS (SELECT 1 FROM public.account_controls WHERE user_id = profiles.id AND suspended) ORDER BY id LIMIT 1;
 DELETE FROM public.account_controls WHERE user_id = a;
 DELETE FROM public.notifications WHERE user_id = a;
 -- no self-notify
 PERFORM public.push_notification(a, a, 'reaction', NULL, NULL, NULL, NULL, '❤️', 'reaction:test');
 SELECT count(*) INTO n FROM public.notifications WHERE user_id = a; IF n <> 0 THEN RAISE EXCEPTION 'FAIL self-notify created %', n; END IF;
 -- grouping: two actors, one repeated, collapse into one row with actor_count 2 and both emojis
 PERFORM public.push_notification(a, b, 'reaction', NULL, NULL, NULL, NULL, '❤️', 'reaction:test');
 PERFORM public.push_notification(a, c, 'reaction', NULL, NULL, NULL, NULL, '😍', 'reaction:test');
 PERFORM public.push_notification(a, b, 'reaction', NULL, NULL, NULL, NULL, '❤️', 'reaction:test');
 SELECT count(*), max(actor_count) INTO n, cnt FROM public.notifications WHERE user_id = a AND group_key = 'reaction:test';
 IF n <> 1 OR cnt <> 2 THEN RAISE EXCEPTION 'FAIL grouping rows=% count=%', n, cnt; END IF;
 IF (SELECT emoji FROM public.notifications WHERE user_id = a AND group_key = 'reaction:test') <> '❤️😍' THEN RAISE EXCEPTION 'FAIL emoji merge'; END IF;
 -- older than 24h starts a new group
 UPDATE public.notifications SET created_at = now() - interval '25 hours' WHERE user_id = a;
 PERFORM public.push_notification(a, b, 'reaction', NULL, NULL, NULL, NULL, '❤️', 'reaction:test');
 SELECT count(*) INTO n FROM public.notifications WHERE user_id = a; IF n <> 2 THEN RAISE EXCEPTION 'FAIL 24h window %', n; END IF;
 -- muted type is skipped
 INSERT INTO public.notification_preferences (user_id, muted_types) VALUES (a, '{follow}') ON CONFLICT (user_id) DO UPDATE SET muted_types = '{follow}';
 PERFORM public.push_notification(a, b, 'follow', NULL, NULL, NULL, NULL, '', 'follow');
 SELECT count(*) INTO n FROM public.notifications WHERE user_id = a AND type = 'follow'; IF n <> 0 THEN RAISE EXCEPTION 'FAIL muted'; END IF;
 -- suspended actor is skipped
 INSERT INTO public.account_controls (user_id, suspended, reason) VALUES (c, true, 'test') ON CONFLICT (user_id) DO UPDATE SET suspended = true;
 PERFORM public.push_notification(a, c, 'comment', NULL, NULL, NULL, NULL, '', 'comment:test');
 SELECT count(*) INTO n FROM public.notifications WHERE user_id = a AND type = 'comment'; IF n <> 0 THEN RAISE EXCEPTION 'FAIL suspended'; END IF;
 -- follow trigger reaches the followed member
 DELETE FROM public.notification_preferences WHERE user_id = a;
 DELETE FROM public.follows WHERE follower_id = b AND following_id = a;
 INSERT INTO public.follows (follower_id, following_id) VALUES (b, a);
 SELECT count(*) INTO n FROM public.notifications WHERE user_id = a AND type = 'follow' AND actor_id = b; IF n <> 1 THEN RAISE EXCEPTION 'FAIL follow trigger'; END IF;
 -- RLS: b cannot see a's rows; a sees own rows
 PERFORM set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
 SET LOCAL ROLE authenticated;
 SELECT count(*) INTO seen FROM public.notifications WHERE user_id = a;
 IF seen <> 0 THEN RAISE EXCEPTION 'FAIL RLS leak %', seen; END IF;
 UPDATE public.notifications SET read_at = now() WHERE user_id = a; GET DIAGNOSTICS n = ROW_COUNT; IF n <> 0 THEN RAISE EXCEPTION 'FAIL RLS update'; END IF;
 RESET ROLE;
 PERFORM set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
 SET LOCAL ROLE authenticated;
 SELECT count(*) INTO seen FROM public.notifications WHERE user_id = a; IF seen < 3 THEN RAISE EXCEPTION 'FAIL owner read %', seen; END IF;
 BEGIN INSERT INTO public.notifications (user_id, type, group_key) VALUES (a, 'follow', 'x'); RAISE EXCEPTION 'FAIL client insert allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 RESET ROLE;
 RAISE EXCEPTION 'ALL NOTIFICATION CHECKS PASSED (rolled back)';
END $$;
