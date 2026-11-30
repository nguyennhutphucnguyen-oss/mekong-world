-- Actual trigger/RPC integration checks. All fixtures and earned Points roll back.
DO $$ DECLARE
 founder uuid := 'dfaa6ff1-7f38-4aed-808f-ccf7280dcdd6';
 member uuid := '4c4f5820-02ac-4b5f-bdd7-91f1ffd7ac79';
 p uuid := gen_random_uuid(); own uuid := gen_random_uuid(); c uuid := gen_random_uuid(); claim uuid; baseline bigint; caught boolean; legacy jsonb;
BEGIN
IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=founder) OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=member) THEN RAISE NOTICE 'Configure founder and member fixture IDs before replaying these tests'; RETURN; END IF;
SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY id),'[]') INTO legacy FROM public.passport_points t;
BEGIN
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',founder,'role','service_role')::text,true);
INSERT INTO public.posts(id,user_id,body,status) VALUES(p,founder,'Task 10 transaction-only integration fixture','pending'),(own,member,'Task 10 self-reward fixture','pending');
UPDATE public.posts SET status='published',moderation_decision='manual' WHERE id IN(p,own);
SELECT coalesce(sum(amount),0) INTO baseline FROM public.passport_points WHERE user_id=member AND kind='earn';
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',member,'role','authenticated')::text,true);
PERFORM public.set_reward_like(p,true);
IF (SELECT coalesce(sum(amount),0) FROM public.passport_points WHERE user_id=member AND kind='earn')<>baseline+1 THEN RAISE EXCEPTION 'Like +1 failed'; END IF;
PERFORM public.set_reward_like(p,true); PERFORM public.set_reward_like(p,false); PERFORM public.set_reward_like(p,true);
IF (SELECT count(*) FROM public.passport_points WHERE reward_key='like:'||member||':'||p)<>1 THEN RAISE EXCEPTION 'Repeated like duplicated'; END IF;
PERFORM public.set_reward_like(own,true);
IF EXISTS(SELECT 1 FROM public.passport_points WHERE reward_key='like:'||member||':'||own) THEN RAISE EXCEPTION 'Self-like rewarded'; END IF;
INSERT INTO public.comments(id,post_id,user_id,body,status) VALUES(c,p,member,'Thoughtful integration-only comment','pending');
IF EXISTS(SELECT 1 FROM public.passport_points WHERE metadata->>'comment_id'=c::text) THEN RAISE EXCEPTION 'Unchecked comment rewarded'; END IF;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',founder,'role','service_role')::text,true);
UPDATE public.comments SET status='published',moderation_decision='approve' WHERE id=c;
IF (SELECT amount FROM public.passport_points WHERE metadata->>'comment_id'=c::text) IS DISTINCT FROM 2 THEN RAISE EXCEPTION 'Comment +2 failed'; END IF;
UPDATE public.comments SET status='published' WHERE id=c;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',member,'role','authenticated')::text,true);
INSERT INTO public.comments(post_id,user_id,body,status) VALUES(p,member,'  THOUGHTFUL   integration-only comment  ','pending');
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',founder,'role','service_role')::text,true);
UPDATE public.comments SET status='published',moderation_decision='approve' WHERE post_id=p AND status='pending';
IF (SELECT count(*) FROM public.passport_points WHERE user_id=member AND reward_type='comment')<>1 THEN RAISE EXCEPTION 'Repeated comment duplicated'; END IF;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',member,'role','authenticated')::text,true);
claim:=public.submit_reward_share(p,'https://example.org/task10-transaction-test','Transaction-only evidence fixture');
IF EXISTS(SELECT 1 FROM public.passport_points WHERE reward_key='share:'||member||':'||p) THEN RAISE EXCEPTION 'Unverified share rewarded'; END IF;
caught:=false; BEGIN PERFORM public.review_reward_share(claim,true,'Unauthorized member review'); EXCEPTION WHEN OTHERS THEN caught:=true; END;
IF NOT caught THEN RAISE EXCEPTION 'Member approved share'; END IF;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',founder,'role','authenticated')::text,true);
PERFORM public.review_reward_share(claim,true,'Founder-reviewed transaction-only evidence');
IF (SELECT amount FROM public.passport_points WHERE reward_key='share:'||member||':'||p) IS DISTINCT FROM 3 THEN RAISE EXCEPTION 'Verified share +3 failed'; END IF;
caught:=false; BEGIN PERFORM public.review_reward_share(claim,true,'Repeated evidence review'); EXCEPTION WHEN OTHERS THEN caught:=true; END;
IF NOT caught THEN RAISE EXCEPTION 'Duplicate share approved'; END IF;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',member,'role','authenticated')::text,true);
IF (public.my_passport()->>'lifetime')::bigint<>baseline+6 THEN RAISE EXCEPTION 'Balances do not record +6'; END IF;
caught:=false; BEGIN PERFORM public.configure_rewards(100,1,100,'Unauthorized configuration'); EXCEPTION WHEN OTHERS THEN caught:=true; END;
IF NOT caught THEN RAISE EXCEPTION 'Member configured rewards'; END IF;
caught:=false; BEGIN PERFORM public.configure_passport_badge(jsonb_build_object('id','founding_pioneer','en','Pioneer','vi','Pioneer','active',false,'min_points',0,'require_business',false,'criteria','Founder reviewed evidence'),'Unauthorized badge config'); EXCEPTION WHEN OTHERS THEN caught:=true; END;
IF NOT caught THEN RAISE EXCEPTION 'Member configured badges'; END IF;
caught:=false; BEGIN PERFORM public.award_passport_badge(member,'founding_pioneer',false,'Unauthorized badge award'); EXCEPTION WHEN OTHERS THEN caught:=true; END;
IF NOT caught THEN RAISE EXCEPTION 'Member awarded badge'; END IF;
caught:=false; BEGIN PERFORM public.request_redemption(5000); EXCEPTION WHEN OTHERS THEN caught:=true; END;
IF NOT caught THEN RAISE EXCEPTION 'Redemption enabled'; END IF;
-- Prove direct member ledger/config writes and other-member balances remain denied.
EXECUTE 'SET LOCAL ROLE authenticated';
IF EXISTS(SELECT 1 FROM public.passport_points WHERE user_id=founder) OR EXISTS(SELECT 1 FROM public.reward_settings) THEN RAISE EXCEPTION 'Private reward data leaked'; END IF;
caught:=false; BEGIN INSERT INTO public.passport_points(user_id,kind,amount,reason) VALUES(member,'earn',100,'Unauthorized insert'); EXCEPTION WHEN insufficient_privilege THEN caught:=true; END;
IF NOT caught THEN RAISE EXCEPTION 'Member directly minted Points'; END IF;
EXECUTE 'RESET ROLE';
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',founder,'role','authenticated')::text,true);
PERFORM public.configure_rewards(17,5000,2,'Transaction-only configuration proof');
IF (public.reward_reference()->>'posting_points')::int<>17 THEN RAISE EXCEPTION 'Founder config failed'; END IF;
-- Record a checked original contribution using the configured amount, exactly once.
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',founder,'role','service_role')::text,true);
UPDATE public.posts SET media_path=founder||'/task10-test.jpg',media_type='image',firsthand_confirmed=true,status='pending',moderation_decision='unchecked',reward_eligible=false WHERE id=p;
UPDATE public.posts SET media_review_state='approved',status='published',moderation_decision='manual',reward_eligible=true WHERE id=p;
IF (SELECT amount FROM public.passport_points WHERE source_id=p AND kind='earn') IS DISTINCT FROM 17 THEN RAISE EXCEPTION 'Configured original post reward failed'; END IF;
UPDATE public.posts SET reward_eligible=true WHERE id=p;
IF (SELECT count(*) FROM public.passport_points WHERE source_id=p)<>1 THEN RAISE EXCEPTION 'Post reward duplicated'; END IF;
-- Spending cannot lower lifetime rank balance; no real redemption is executed.
INSERT INTO public.passport_points(user_id,kind,amount,reason,reward_type) VALUES(member,'redeem',2,'Transaction-only balance invariant','test');
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',member,'role','authenticated')::text,true);
IF (public.my_passport()->>'lifetime')::bigint<>baseline+6 OR (public.my_passport()->>'redeemable')::bigint<>baseline+4 THEN RAISE EXCEPTION 'Redemption lowered lifetime'; END IF;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',founder,'role','authenticated')::text,true);
caught:=false; BEGIN PERFORM public.award_passport_badge(member,'founding_pioneer',false,'Inactive badge must remain unavailable'); EXCEPTION WHEN OTHERS THEN caught:=true; END;
IF NOT caught THEN RAISE EXCEPTION 'Inactive badge awarded'; END IF;
-- Explicit subtransaction rollback, caught only for this marker.
RAISE EXCEPTION USING ERRCODE='ZX010',MESSAGE='rollback verified Task 10 fixtures';
EXCEPTION WHEN SQLSTATE 'ZX010' THEN RAISE NOTICE 'Task 10 actual +1/+2/+3, posting +17, idempotency, privacy, founder and disabled-redemption integration checks passed; all test transactions rolled back';
END;
IF (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY id),'[]') FROM public.passport_points t) IS DISTINCT FROM legacy THEN RAISE EXCEPTION 'Legacy Points changed'; END IF;
IF EXISTS(SELECT 1 FROM public.posts WHERE id IN(p,own)) THEN RAISE EXCEPTION 'Test fixtures persisted'; END IF;
END $$;
