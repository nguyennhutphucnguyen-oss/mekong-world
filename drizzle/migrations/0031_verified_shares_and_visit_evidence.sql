CREATE INDEX fraud_cases_post ON public.fraud_cases(post_id); CREATE INDEX fraud_appeals_user ON public.fraud_appeals(user_id);
CREATE INDEX fraud_likes_recent ON public.likes(user_id,created_at DESC); CREATE INDEX fraud_comment_template ON public.comments(user_id,(lower(regexp_replace(body,'[^[:alpha:]]','','g'))));
CREATE UNIQUE INDEX reward_verified_share_uri ON public.reward_share_claims((verification_evidence->>'uri')) WHERE status='approved' AND verification_evidence->>'uri' IS NOT NULL;
CREATE FUNCTION public.finalize_public_share(_id uuid,_user uuid,_did text,_uri text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE c public.reward_share_claims; p public.posts; k text; granted boolean; BEGIN
IF coalesce(auth.role(),'')<>'service_role' THEN RAISE EXCEPTION 'Trusted verification service required'; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended('share-author:'||_did,0));
SELECT * INTO c FROM public.reward_share_claims WHERE id=_id AND user_id=_user FOR UPDATE;
IF NOT FOUND OR c.status<>'pending' OR _did !~ '^did:' OR _uri NOT LIKE 'at://' || _did || '/app.bsky.feed.post/%' THEN RAISE EXCEPTION 'Pending verified public share required'; END IF;
SELECT * INTO p FROM public.posts WHERE id=c.post_id FOR SHARE;
IF p.status<>'published' OR p.is_draft OR p.revision<>c.revision OR p.user_id=_user OR EXISTS(SELECT 1 FROM public.account_controls WHERE user_id IN(_user,p.user_id) AND suspended) THEN RAISE EXCEPTION 'Share no longer eligible'; END IF;
k:='share:'||_user||':'||c.post_id;
UPDATE public.reward_share_claims SET verification_evidence=verification_evidence||jsonb_build_object('did',_did,'uri',_uri,'checked_at',now(),'method','public_ownership_challenge') WHERE id=_id;
IF EXISTS(SELECT 1 FROM public.reward_share_claims WHERE id<>c.id AND verification_evidence->>'did'=_did AND user_id<>_user) THEN
 INSERT INTO public.fraud_cases(user_id,post_id,reward_key,reward_type,metadata,signals) VALUES(_user,c.post_id,k,'share',jsonb_build_object('share_claim_id',c.id,'post_revision',p.revision),ARRAY['shared_external_account']) ON CONFLICT DO NOTHING;
 INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) VALUES(_user,'fraud_reward_held','reward_share_claims',c.id,jsonb_build_object('signal','shared_external_account')); RETURN false;
END IF;
IF EXISTS(SELECT 1 FROM public.reward_share_claims WHERE id<>c.id AND status='approved' AND verification_evidence->>'uri'=_uri) THEN RAISE EXCEPTION 'Public evidence already used'; END IF;
granted:=public.append_interaction_reward(_user,c.post_id,'share',k,jsonb_build_object('share_claim_id',c.id,'verification','public_ownership_challenge'));
IF granted THEN UPDATE public.reward_share_claims SET status='approved',review_note='Verified public ownership challenge and exact MEKONG link.',reviewed_at=now() WHERE id=_id;
INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) VALUES(_user,'public_share_verified','reward_share_claims',c.id,jsonb_build_object('method','public_ownership_challenge')); END IF; RETURN granted; END $$;
REVOKE ALL ON FUNCTION public.finalize_public_share(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.finalize_public_share(uuid,uuid,text,text) TO service_role;
CREATE OR REPLACE FUNCTION public.guard_fraud_fields() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF coalesce(auth.role(),'')<>'service_role' THEN
 IF TG_OP='INSERT' THEN NEW.created_at:=now(); NEW.metric_eligible:=true;
 ELSIF NEW.metric_eligible IS DISTINCT FROM OLD.metric_eligible AND current_user IN ('anon','authenticated') THEN RAISE EXCEPTION 'Metric eligibility is service controlled'; END IF;
 IF TG_OP='UPDATE' AND NEW.created_at IS DISTINCT FROM OLD.created_at THEN RAISE EXCEPTION 'Server timestamp is immutable'; END IF;
END IF;
IF TG_TABLE_NAME='likes' AND TG_OP='INSERT' AND EXISTS(SELECT 1 FROM public.fraud_cases WHERE reward_key='like:'||NEW.user_id||':'||NEW.post_id AND status='confirmed') THEN NEW.metric_eligible:=false; END IF;
IF TG_TABLE_NAME='posts' AND NEW.visit_date>current_date+1 THEN RAISE EXCEPTION 'Future visits cannot be claimed'; END IF;
RETURN NEW; END $$;
DO $$ DECLARE d text; BEGIN
SELECT pg_get_functiondef('public.finalize_media_evidence(uuid,uuid,boolean,text,boolean,boolean,integer)'::regprocedure) INTO d;
d:=replace(d,'_revision integer)','_revision integer, _visit_evidence text)');
d:=replace(d,'IF _visit AND (','IF _visit AND (coalesce(_visit_evidence,'''') NOT IN (''receipt'',''business_attestation'',''independent_record'') OR ');
d:=replace(d,'''evidence_note'',_note','''evidence_note'',_note,''visit_evidence'',_visit_evidence');
EXECUTE d;
END $$;
REVOKE EXECUTE ON FUNCTION public.finalize_media_evidence(uuid,uuid,boolean,text,boolean,boolean,integer) FROM service_role;
REVOKE ALL ON FUNCTION public.finalize_media_evidence(uuid,uuid,boolean,text,boolean,boolean,integer,text) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.finalize_media_evidence(uuid,uuid,boolean,text,boolean,boolean,integer,text) TO service_role;