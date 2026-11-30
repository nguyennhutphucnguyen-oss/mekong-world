ALTER TABLE public.reward_share_claims DROP CONSTRAINT reward_share_claims_post_id_fkey;
COMMENT ON COLUMN public.reward_share_claims.post_id IS 'Historical source identifier intentionally survives source deletion; approval RPC requires an existing published source.';
DO $$ DECLARE founder uuid := 'dfaa6ff1-7f38-4aed-808f-ccf7280dcdd6'; member uuid := '4c4f5820-02ac-4b5f-bdd7-91f1ffd7ac79'; p uuid:=gen_random_uuid(); caught boolean; baseline bigint; BEGIN
IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=member) THEN RAISE NOTICE 'Test member unavailable; no test data changed'; RETURN; END IF;
BEGIN
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',founder,'role','service_role')::text,true);
INSERT INTO public.posts(id,user_id,body,status) VALUES(p,founder,'Task 10 rollback-only security fixture','pending');
UPDATE public.posts SET status='published',moderation_decision='manual' WHERE id=p;
SELECT coalesce(sum(amount),0) INTO baseline FROM public.passport_points WHERE user_id=member;
INSERT INTO public.account_controls(user_id,suspended,reason) VALUES(member,true,'Rollback-only suspension test') ON CONFLICT(user_id) DO UPDATE SET suspended=true;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',member,'role','authenticated')::text,true);
caught:=false; BEGIN PERFORM public.set_reward_like(p,true); EXCEPTION WHEN OTHERS THEN caught:=true; END;
IF NOT caught THEN RAISE EXCEPTION 'Suspended member liked for rewards'; END IF;
IF public.append_interaction_reward(member,p,'like','suspension-test:'||p,'{}') THEN RAISE EXCEPTION 'Suspension bypassed in reward transaction'; END IF;
IF (SELECT coalesce(sum(amount),0) FROM public.passport_points WHERE user_id=member)<>baseline THEN RAISE EXCEPTION 'Suspended member gained Points'; END IF;
UPDATE public.account_controls SET suspended=false WHERE user_id=member;
PERFORM public.set_reward_like(p,true);
caught:=false; BEGIN UPDATE public.passport_points SET amount=999 WHERE reward_key='like:'||member||':'||p; EXCEPTION WHEN OTHERS THEN caught:=true; END;
IF NOT caught THEN RAISE EXCEPTION 'Point history editable'; END IF;
caught:=false; BEGIN DELETE FROM public.passport_points WHERE reward_key='like:'||member||':'||p; EXCEPTION WHEN OTHERS THEN caught:=true; END;
IF NOT caught THEN RAISE EXCEPTION 'Point history deletable'; END IF;
caught:=false; BEGIN UPDATE public.reward_settings SET payouts_enabled=true WHERE id='global'; EXCEPTION WHEN check_violation THEN caught:=true; END;
IF NOT caught THEN RAISE EXCEPTION 'Payouts enabled'; END IF;
RAISE EXCEPTION USING ERRCODE='ZX011',MESSAGE='rollback security fixtures';
EXCEPTION WHEN SQLSTATE 'ZX011' THEN RAISE NOTICE 'Suspension, immutable Points and payout guard tests passed; all test data rolled back'; END;
END $$;