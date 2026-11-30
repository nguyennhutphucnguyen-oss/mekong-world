CREATE OR REPLACE FUNCTION public.guard_fraud_fields() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF coalesce(auth.role(),'')<>'service_role' THEN
 IF TG_OP='INSERT' THEN NEW.created_at:=now(); NEW.metric_eligible:=true;
 ELSIF NEW.metric_eligible IS DISTINCT FROM OLD.metric_eligible AND current_user IN ('anon','authenticated') THEN RAISE EXCEPTION 'Metric eligibility is service controlled'; END IF;
 IF TG_OP='UPDATE' AND NEW.created_at IS DISTINCT FROM OLD.created_at THEN RAISE EXCEPTION 'Server timestamp is immutable'; END IF;
END IF;
IF TG_TABLE_NAME='likes' THEN IF TG_OP='INSERT' AND EXISTS(SELECT 1 FROM public.fraud_cases WHERE reward_key='like:'||NEW.user_id||':'||NEW.post_id AND status='confirmed') THEN NEW.metric_eligible:=false; END IF; END IF;
IF TG_TABLE_NAME='posts' THEN IF NEW.visit_date>current_date+1 THEN RAISE EXCEPTION 'Future visits cannot be claimed'; END IF; END IF;
RETURN NEW; END $$;
DO $$ DECLARE d text; BEGIN
SELECT pg_get_functiondef('public.guard_fraud_reward()'::regprocedure) INTO d;
d:=replace(d,'s:=public.fraud_signals','IF NEW.reward_type=''post'' THEN PERFORM pg_advisory_xact_lock(hashtextextended(''media:''||o.sha256,0)) FROM public.media_occurrences o WHERE o.entity_id=pid ORDER BY o.sha256; END IF; s:=public.fraud_signals');EXECUTE d;
SELECT pg_get_functiondef('public.append_interaction_reward(uuid,uuid,text,text,jsonb)'::regprocedure) INTO d;
d:=replace(d,'amount:=CASE','IF NOT p.metric_eligible OR EXISTS(SELECT 1 FROM public.fraud_cases WHERE reward_key=_key AND status=''confirmed'') THEN RETURN false; END IF; amount:=CASE');EXECUTE d;
SELECT pg_get_functiondef('public.record_passport_points()'::regprocedure) INTO d;
d:=replace(d,'IF NEW.status=''published''','IF NEW.metric_eligible AND NEW.status=''published''');EXECUTE d;
SELECT pg_get_functiondef('public.review_fraud_case(uuid,uuid,boolean,text)'::regprocedure) INTO d;
d:=replace(d,'INSERT INTO public.admin_audit_logs','IF _clear AND c.reward_type=''share'' AND EXISTS(SELECT 1 FROM public.passport_points WHERE reward_key=c.reward_key) THEN UPDATE public.reward_share_claims SET status=''approved'',review_note=_reason,reviewed_by=_actor,reviewed_at=now() WHERE id=(c.metadata->>''share_claim_id'')::uuid; END IF; INSERT INTO public.admin_audit_logs');EXECUTE d;
END $$;