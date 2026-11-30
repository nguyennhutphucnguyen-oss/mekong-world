-- Run against the managed test connection. No publication or moderation is bypassed.
-- The insert is deliberately rolled back and the Founder trigger must suppress it.
BEGIN;
DO $$ DECLARE owner_id uuid; key text := 'task17b3:founder:' || gen_random_uuid(); inserted_id uuid; BEGIN
 SELECT p.id INTO owner_id FROM public.profiles p JOIN public.user_roles r ON r.user_id=p.id WHERE r.role='admin' AND p.id='dfaa6ff1-7f38-4aed-808f-ccf7280dcdd6';
 IF owner_id IS NULL THEN RAISE EXCEPTION 'Verified Founder fixture required'; END IF;
 INSERT INTO public.passport_points(user_id,source_id,kind,amount,reason,reward_type,reward_key)
 VALUES(owner_id,gen_random_uuid(),'earn',17,'Isolated Founder exclusion test','post',key) RETURNING id INTO inserted_id;
 IF inserted_id IS NOT NULL OR EXISTS(SELECT 1 FROM public.passport_points WHERE reward_key=key) THEN RAISE EXCEPTION 'Founder received Points'; END IF;
 RAISE NOTICE 'PASS: Founder earns no new Points';
END $$;
ROLLBACK;