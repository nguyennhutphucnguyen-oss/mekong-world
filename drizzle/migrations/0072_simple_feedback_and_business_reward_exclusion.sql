CREATE OR REPLACE FUNCTION public.account_reward_excluded(_user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT _user IS NULL OR EXISTS(SELECT 1 FROM auth.users u JOIN public.user_roles r ON r.user_id=u.id WHERE u.id=_user AND lower(u.email)='nguyennhutphucnguyen@gmail.com' AND u.email_confirmed_at IS NOT NULL AND r.role='admin') OR EXISTS(SELECT 1 FROM public.places WHERE owner_id=_user AND is_business) OR EXISTS(SELECT 1 FROM public.business_claims WHERE user_id=_user AND status='approved'); $$;
REVOKE ALL ON FUNCTION public.account_reward_excluded(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.account_reward_excluded(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.my_reward_eligibility() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT auth.uid() IS NOT NULL AND public.account_is_active() AND NOT public.account_reward_excluded(auth.uid()); $$;
REVOKE ALL ON FUNCTION public.my_reward_eligibility() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.my_reward_eligibility() TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.exclude_founder_point_earnings() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF NEW.kind='earn' AND public.account_reward_excluded(NEW.user_id) THEN RETURN NULL; END IF; RETURN NEW; END $$;
COMMENT ON FUNCTION public.exclude_founder_point_earnings() IS 'Blocks all new earned Points for verified Founder and database-confirmed business accounts; preserves historical ledger and normal metrics.';
CREATE OR REPLACE FUNCTION public.append_interaction_reward(_user uuid,_post uuid,_type text,_key text,_metadata jsonb) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE p public.posts; amount integer; BEGIN
IF _type NOT IN ('like','comment','share') OR _key IS NULL THEN RAISE EXCEPTION 'Invalid reward transaction'; END IF;
IF public.account_reward_excluded(_user) THEN RETURN false; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended(_user::text,0)); SELECT * INTO p FROM public.posts WHERE id=_post FOR SHARE;
IF NOT FOUND OR p.user_id=_user OR p.status<>'published' OR p.is_draft OR EXISTS(SELECT 1 FROM public.account_controls WHERE user_id IN (_user,p.user_id) AND suspended) OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=_user) THEN RETURN false; END IF;
IF NOT p.metric_eligible OR EXISTS(SELECT 1 FROM public.fraud_cases WHERE reward_key=_key AND status='confirmed') THEN RETURN false; END IF; amount:=CASE _type WHEN 'like' THEN 1 WHEN 'comment' THEN 2 ELSE 3 END;
INSERT INTO public.passport_points(user_id,source_id,kind,amount,reason,reward_type,reward_key,metadata) VALUES(_user,gen_random_uuid(),'earn',amount,CASE _type WHEN 'like' THEN 'Valid like' WHEN 'comment' THEN 'Approved comment' ELSE 'Founder-verified share' END,_type,_key,_metadata || jsonb_build_object('post_id',_post,'post_revision',p.revision)) ON CONFLICT DO NOTHING; RETURN FOUND; END $$;
ALTER TABLE public.posts DROP CONSTRAINT posts_body_check;
ALTER TABLE public.posts ADD CONSTRAINT posts_body_check CHECK (char_length(body)<=3000 AND (char_length(body)>=10 OR is_feedback OR is_gallery OR is_flow OR forum_country IS NOT NULL));
CREATE OR REPLACE FUNCTION public.validate_feedback_edit() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ DECLARE a jsonb; i jsonb; changed boolean:=false; BEGIN
IF TG_OP='UPDATE' THEN
IF NEW.user_id<>OLD.user_id THEN RAISE EXCEPTION 'Review owner is immutable'; END IF;
changed := (to_jsonb(NEW)-ARRAY['status','moderation_decision','moderation_reason','reward_eligible','revision','forum_media_checked','media_review_state','original_media_verified','verified_visit']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['status','moderation_decision','moderation_reason','reward_eligible','revision','forum_media_checked','media_review_state','original_media_verified','verified_visit']);
IF changed THEN NEW.revision:=OLD.revision+1; NEW.status:='pending'; NEW.moderation_decision:='unchecked'; NEW.moderation_reason:=''; NEW.reward_eligible:=false; ELSE NEW.revision:=OLD.revision; END IF;
END IF;
IF jsonb_typeof(NEW.attachments)<>'array' OR jsonb_array_length(NEW.attachments)>8 OR jsonb_typeof(NEW.review_items)<>'array' OR jsonb_array_length(NEW.review_items)>30 THEN RAISE EXCEPTION 'Invalid feedback items or media'; END IF;
FOR a IN SELECT * FROM jsonb_array_elements(NEW.attachments) LOOP
IF a->>'type' NOT IN ('image','video') OR a->>'path' IS NULL OR split_part(a->>'path','/',1)<>NEW.user_id::text OR position('..' in a->>'path')>0 OR length(a->>'path')>300 OR length(coalesce(a->>'caption',''))>300 THEN RAISE EXCEPTION 'Invalid private attachment'; END IF; END LOOP;
FOR i IN SELECT * FROM jsonb_array_elements(NEW.review_items) LOOP
IF i->>'kind' NOT IN ('food','product','service') OR length(trim(coalesce(i->>'name',''))) NOT BETWEEN 1 AND 120 OR jsonb_typeof(i->'amount')<>'number' OR (i->>'amount')::numeric NOT BETWEEN 0 AND 999999999999 OR i->>'currency' !~ '^[A-Z]{3}$' OR i->>'currency' IN ('XPI','BTC','ETH','USDT') THEN RAISE EXCEPTION 'Invalid original fiat price'; END IF; END LOOP;
IF NEW.is_feedback THEN
IF (NEW.latitude IS NULL)<>(NEW.longitude IS NULL) OR (NEW.latitude IS NOT NULL AND NOT NEW.gps_consent) THEN RAISE EXCEPTION 'Consented GPS pair required'; END IF;
IF NEW.google_maps_url<>'' AND NEW.google_maps_url !~ '^https://(maps\.app\.goo\.gl/|maps\.google\.com/|(www\.)?google\.com/maps)' THEN RAISE EXCEPTION 'Secure Google Maps URL required'; END IF;
IF NOT NEW.is_draft AND (NEW.rating IS NULL OR NEW.place_id IS NULL) THEN RAISE EXCEPTION 'Selected place and 1–5 stars required'; END IF;
IF NEW.is_draft AND NEW.status<>'pending' THEN RAISE EXCEPTION 'Drafts cannot be published'; END IF;
IF NEW.status='published' AND NOT public.video_post_checked(NEW) THEN RAISE EXCEPTION 'Video reviews remain unpublished until video safety is available'; END IF;
END IF;
RETURN NEW; END $$;