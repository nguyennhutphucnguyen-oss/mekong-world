ALTER TABLE public.likes ADD COLUMN metric_eligible boolean NOT NULL DEFAULT true, ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.comments ADD COLUMN metric_eligible boolean NOT NULL DEFAULT true;
ALTER TABLE public.posts ADD COLUMN metric_eligible boolean NOT NULL DEFAULT true;
ALTER TABLE public.reward_share_claims ADD COLUMN verification_token uuid NOT NULL DEFAULT gen_random_uuid(), ADD COLUMN verification_evidence jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE TABLE public.fraud_cases(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES public.profiles(id),post_id uuid NOT NULL REFERENCES public.posts(id),reward_key text NOT NULL UNIQUE,reward_type text NOT NULL CHECK(reward_type IN('like','comment','share','post')),metadata jsonb NOT NULL DEFAULT '{}'::jsonb,signals text[] NOT NULL,status text NOT NULL DEFAULT 'review' CHECK(status IN('review','cleared','confirmed')),review_note text NOT NULL DEFAULT '',reviewed_by uuid,created_at timestamptz NOT NULL DEFAULT now(),reviewed_at timestamptz);
GRANT SELECT ON public.fraud_cases TO authenticated; GRANT ALL ON public.fraud_cases TO service_role;
ALTER TABLE public.fraud_cases ENABLE ROW LEVEL SECURITY;
CREATE POLICY fraud_cases_read ON public.fraud_cases FOR SELECT TO authenticated USING(user_id=(select auth.uid()) OR (select public.is_founder()));
CREATE INDEX fraud_cases_queue ON public.fraud_cases(status,created_at DESC); CREATE INDEX fraud_cases_user ON public.fraud_cases(user_id,created_at DESC);
CREATE TABLE public.fraud_appeals(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),case_id uuid NOT NULL UNIQUE REFERENCES public.fraud_cases(id),user_id uuid NOT NULL REFERENCES public.profiles(id),reason text NOT NULL CHECK(length(reason) BETWEEN 10 AND 1000),created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.fraud_appeals TO authenticated; GRANT ALL ON public.fraud_appeals TO service_role;
ALTER TABLE public.fraud_appeals ENABLE ROW LEVEL SECURITY;
CREATE POLICY fraud_appeals_read ON public.fraud_appeals FOR SELECT TO authenticated USING(user_id=(select auth.uid()) OR (select public.is_founder()));
CREATE TRIGGER fraud_appeals_immutable BEFORE UPDATE OR DELETE ON public.fraud_appeals FOR EACH ROW EXECUTE FUNCTION public.passport_points_immutable();
CREATE FUNCTION public.fraud_signals(_user uuid,_post uuid,_type text,_metadata jsonb) RETURNS text[] LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE signals text[]:='{}'; author uuid; repeated integer; reciprocal integer; concentrated integer; targets integer; body_key text; BEGIN
SELECT user_id INTO author FROM public.posts WHERE id=_post;
IF _type='comment' THEN
 SELECT lower(regexp_replace(body,'[^[:alpha:]]','','g')) INTO body_key FROM public.comments WHERE id=(_metadata->>'comment_id')::uuid AND user_id=_user;
 IF length(body_key)>=6 THEN
 SELECT count(*) INTO repeated FROM public.comments WHERE user_id=_user AND id<>(_metadata->>'comment_id')::uuid AND lower(regexp_replace(body,'[^[:alpha:]]','','g'))=body_key;
 IF repeated>=2 THEN signals:=array_append(signals,'repeated_comment_template'); END IF;
 SELECT count(DISTINCT user_id) INTO repeated FROM public.comments WHERE user_id<>_user AND created_at>now()-interval '24 hours' AND lower(regexp_replace(body,'[^[:alpha:]]','','g'))=body_key;
 IF repeated>=3 THEN signals:=array_append(signals,'cross_account_comment_template'); END IF;
 END IF;
END IF;
IF _type IN('like','comment') THEN
 SELECT count(*),count(DISTINCT p.user_id) INTO concentrated,targets FROM public.likes l JOIN public.posts p ON p.id=l.post_id WHERE l.user_id=_user AND l.created_at>now()-interval '24 hours';
 SELECT count(*) INTO reciprocal FROM public.likes l JOIN public.posts p ON p.id=l.post_id WHERE l.user_id=author AND p.user_id=_user AND l.created_at>now()-interval '24 hours';
 IF concentrated>=8 AND targets<=2 AND reciprocal>=3 THEN signals:=array_append(signals,'concentrated_reciprocal_engagement'); END IF;
END IF;
IF _type='post' AND EXISTS(SELECT 1 FROM public.media_occurrences a JOIN public.media_occurrences b ON a.sha256=b.sha256 AND a.entity_id<>b.entity_id JOIN public.passport_points t ON t.source_id=b.entity_id AND t.kind='earn' AND t.reward_type='post' WHERE a.entity_id=_post AND a.entity_type='post' AND b.entity_type='post') THEN signals:=array_append(signals,'already_rewarded_media'); END IF;
RETURN signals; END $$;
REVOKE ALL ON FUNCTION public.fraud_signals(uuid,uuid,text,jsonb) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.guard_fraud_reward() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE pid uuid; s text[]; existing public.fraud_cases; BEGIN
IF NEW.kind<>'earn' OR NEW.reward_key IS NULL OR NEW.reward_type NOT IN('like','comment','share','post') THEN RETURN NEW; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended('fraud:'||NEW.user_id,0));
IF EXISTS(SELECT 1 FROM public.passport_points WHERE reward_key=NEW.reward_key) THEN RETURN NULL; END IF;
pid:=CASE WHEN NEW.reward_type='post' THEN NEW.source_id ELSE (NEW.metadata->>'post_id')::uuid END;
SELECT * INTO existing FROM public.fraud_cases WHERE reward_key=NEW.reward_key;
IF FOUND THEN IF existing.status<>'cleared' THEN RETURN NULL; ELSE RETURN NEW; END IF; END IF;
s:=public.fraud_signals(NEW.user_id,pid,NEW.reward_type,NEW.metadata);
IF cardinality(s)>0 THEN
 INSERT INTO public.fraud_cases(user_id,post_id,reward_key,reward_type,metadata,signals) VALUES(NEW.user_id,pid,NEW.reward_key,NEW.reward_type,NEW.metadata,s) ON CONFLICT DO NOTHING;
 INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) VALUES(NEW.user_id,'fraud_reward_held','posts',pid,jsonb_build_object('signals',s,'reward_key',NEW.reward_key));
 RETURN NULL;
END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.guard_fraud_reward() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER a_fraud_reward BEFORE INSERT ON public.passport_points FOR EACH ROW EXECUTE FUNCTION public.guard_fraud_reward();
CREATE FUNCTION public.guard_fraud_fields() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF coalesce(auth.role(),'')<>'service_role' THEN
 IF TG_OP='INSERT' THEN NEW.created_at:=now(); NEW.metric_eligible:=true;
 ELSIF NEW.metric_eligible IS DISTINCT FROM OLD.metric_eligible AND current_user IN ('anon','authenticated') THEN RAISE EXCEPTION 'Metric eligibility is service controlled'; END IF;
 IF TG_OP='UPDATE' AND NEW.created_at IS DISTINCT FROM OLD.created_at THEN RAISE EXCEPTION 'Server timestamp is immutable'; END IF;
END IF; RETURN NEW; END $$;
CREATE TRIGGER z_fraud_fields BEFORE INSERT OR UPDATE ON public.likes FOR EACH ROW EXECUTE FUNCTION public.guard_fraud_fields();
CREATE TRIGGER z_fraud_fields BEFORE INSERT OR UPDATE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.guard_fraud_fields();
CREATE TRIGGER z_fraud_fields BEFORE INSERT OR UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.guard_fraud_fields();
CREATE FUNCTION public.appeal_fraud_case(_id uuid,_reason text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NOT public.account_is_active() OR length(trim(coalesce(_reason,''))) NOT BETWEEN 10 AND 1000 OR NOT EXISTS(SELECT 1 FROM public.fraud_cases WHERE id=_id AND user_id=auth.uid() AND status IN('review','confirmed')) THEN RAISE EXCEPTION 'Your reviewable case and appeal reason required'; END IF;
INSERT INTO public.fraud_appeals(case_id,user_id,reason) VALUES(_id,auth.uid(),trim(_reason)); RETURN true; END $$;
REVOKE ALL ON FUNCTION public.appeal_fraud_case(uuid,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.appeal_fraud_case(uuid,text) TO authenticated;
CREATE FUNCTION public.review_fraud_case(_actor uuid,_id uuid,_clear boolean,_reason text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE c public.fraud_cases; p public.posts; BEGIN
IF NOT public.is_founder() OR _actor IS DISTINCT FROM auth.uid() OR length(trim(coalesce(_reason,''))) NOT BETWEEN 10 AND 1000 OR _clear IS NULL THEN RAISE EXCEPTION 'Active founder and evidence reason required'; END IF;
SELECT * INTO c FROM public.fraud_cases WHERE id=_id FOR UPDATE; IF NOT FOUND OR c.user_id=_actor OR c.status='cleared' THEN RAISE EXCEPTION 'Reviewable non-self case required'; END IF;
SELECT * INTO p FROM public.posts WHERE id=c.post_id FOR SHARE;
IF _clear AND (p.status<>'published' OR (p.revision IS DISTINCT FROM (c.metadata->>'post_revision')::integer AND c.reward_type<>'post') OR EXISTS(SELECT 1 FROM public.account_controls WHERE user_id=c.user_id AND suspended)) THEN RAISE EXCEPTION 'Current eligible content required'; END IF;
UPDATE public.fraud_cases SET status=CASE WHEN _clear THEN 'cleared' ELSE 'confirmed' END,review_note=_reason,reviewed_by=_actor,reviewed_at=now() WHERE id=_id;
IF c.reward_type='like' THEN UPDATE public.likes SET metric_eligible=_clear WHERE user_id=c.user_id AND post_id=c.post_id;
ELSIF c.reward_type='comment' THEN UPDATE public.comments SET metric_eligible=_clear WHERE id=(c.metadata->>'comment_id')::uuid;
ELSIF c.reward_type='post' THEN UPDATE public.posts SET metric_eligible=_clear WHERE id=c.post_id; END IF;
IF _clear THEN
 IF c.reward_type='post' THEN
 IF p.revision IS DISTINCT FROM (c.metadata->>'revision')::integer OR NOT p.reward_eligible OR p.media_review_state<>'approved' OR p.photo_provenance->>'source'='external' THEN RAISE EXCEPTION 'Original current eligible media required'; END IF;
 UPDATE public.posts SET reward_eligible=true WHERE id=p.id;
 ELSIF c.reward_type='like' AND NOT EXISTS(SELECT 1 FROM public.likes WHERE user_id=c.user_id AND post_id=c.post_id) THEN RAISE EXCEPTION 'Like no longer exists';
 ELSIF c.reward_type='comment' AND NOT EXISTS(SELECT 1 FROM public.comments WHERE id=(c.metadata->>'comment_id')::uuid AND status='published') THEN RAISE EXCEPTION 'Published comment required';
 ELSE PERFORM public.append_interaction_reward(c.user_id,c.post_id,c.reward_type,c.reward_key,c.metadata); END IF;
END IF;
INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) VALUES(_actor,'fraud_case_reviewed','fraud_cases',_id,jsonb_build_object('cleared',_clear,'reason',_reason)); RETURN true; END $$;
REVOKE ALL ON FUNCTION public.review_fraud_case(uuid,uuid,boolean,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.review_fraud_case(uuid,uuid,boolean,text) TO authenticated;