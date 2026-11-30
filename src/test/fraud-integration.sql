-- Replace only the member fixture ID with a separate active test account.
-- All fixtures, ledger entries and audit records roll back.
DO $$ DECLARE f uuid:='dfaa6ff1-7f38-4aed-808f-ccf7280dcdd6'; m uuid:='fcd40757-bd68-4410-b892-98fd3fc45c7c'; p uuid; own uuid; ids uuid[]:='{}'; c uuid; caseid uuid; i integer; BEGIN
BEGIN
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','service_role')::text,true);
FOR i IN 1..80 LOOP p:=gen_random_uuid(); ids:=array_append(ids,p); INSERT INTO public.posts(id,user_id,body,status) VALUES(p,f,'Task11 rollback legitimate interaction fixture '||i,'pending'); UPDATE public.posts SET status='published',moderation_decision='manual' WHERE id=p; END LOOP;
own:=gen_random_uuid(); INSERT INTO public.posts(id,user_id,body,status) VALUES(own,m,'Task11 rollback self fixture','pending'); UPDATE public.posts SET status='published',moderation_decision='manual' WHERE id=own;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated')::text,true);
FOREACH p IN ARRAY ids LOOP PERFORM public.set_reward_like(p,true); END LOOP;
IF (SELECT sum(amount) FROM public.passport_points WHERE user_id=m AND kind='earn')<>80 THEN RAISE EXCEPTION 'High legitimate activity capped'; END IF;
IF EXISTS(SELECT 1 FROM public.fraud_cases WHERE user_id=m) THEN RAISE EXCEPTION 'Frequency alone flagged'; END IF;
p:=ids[1]; PERFORM public.set_reward_like(p,false); PERFORM public.set_reward_like(p,true); PERFORM public.set_reward_like(own,true);
IF (SELECT sum(amount) FROM public.passport_points WHERE user_id=m AND kind='earn')<>80 THEN RAISE EXCEPTION 'Repeated or self reward'; END IF;
FOR i IN 1..3 LOOP
c:=gen_random_uuid(); INSERT INTO public.comments(id,user_id,post_id,body,status) VALUES(c,m,p,'Lovely flowers reward template '||i,'pending');
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','service_role')::text,true); UPDATE public.comments SET status='published',moderation_decision='approve' WHERE id=c;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated')::text,true);
END LOOP;
SELECT id INTO caseid FROM public.fraud_cases WHERE user_id=m AND reward_type='comment';
IF caseid IS NULL OR NOT EXISTS(SELECT 1 FROM public.comments WHERE id=c AND status='published') OR EXISTS(SELECT 1 FROM public.passport_points WHERE metadata->>'comment_id'=c::text) THEN RAISE EXCEPTION 'Spam reward not separated'; END IF;
PERFORM public.appeal_fraud_case(caseid,'Rollback appeal with independent evidence.');
BEGIN PERFORM public.review_fraud_case(m,caseid,true,'Unauthorized member review'); RAISE EXCEPTION USING ERRCODE='ZX999'; EXCEPTION WHEN SQLSTATE 'ZX999' THEN RAISE; WHEN OTHERS THEN NULL; END;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','authenticated')::text,true);
PERFORM public.review_fraud_case(f,caseid,false,'Confirmed repetitive template test evidence.');
IF (SELECT metric_eligible FROM public.comments WHERE id=c) THEN RAISE EXCEPTION 'Fraud counted'; END IF;
PERFORM public.review_fraud_case(f,caseid,true,'Independent appeal confirms legitimate comment.');
IF (SELECT amount FROM public.passport_points WHERE metadata->>'comment_id'=c::text) IS DISTINCT FROM 2 THEN RAISE EXCEPTION 'Cleared +2 not released'; END IF;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated')::text,true);
EXECUTE 'SET LOCAL ROLE authenticated'; UPDATE public.likes SET metric_eligible=false WHERE user_id=m AND post_id=p; EXECUTE 'RESET ROLE';
IF NOT (SELECT metric_eligible FROM public.likes WHERE user_id=m AND post_id=p) THEN RAISE EXCEPTION 'Metric tampering succeeded'; END IF;
RAISE EXCEPTION USING ERRCODE='ZX011',MESSAGE='rollback task11';
EXCEPTION WHEN SQLSTATE 'ZX011' THEN RAISE NOTICE 'Task11 real rewards and uncapped activity, spam holds, appeals, founder review, metric and authorization checks PASS; rolled back'; END;
IF EXISTS(SELECT 1 FROM public.posts WHERE id=ANY(ids)) THEN RAISE EXCEPTION 'Fixtures persisted'; END IF;
END $$;
