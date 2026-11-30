ALTER TABLE public.posts ADD COLUMN is_draft boolean NOT NULL DEFAULT false, ADD COLUMN is_feedback boolean NOT NULL DEFAULT false, ADD COLUMN review_items jsonb NOT NULL DEFAULT '[]', ADD COLUMN attachments jsonb NOT NULL DEFAULT '[]', ADD COLUMN gps_consent boolean NOT NULL DEFAULT false, ADD COLUMN google_maps_url text NOT NULL DEFAULT '', ADD COLUMN suggested_place text NOT NULL DEFAULT '', ADD COLUMN revision integer NOT NULL DEFAULT 0, ADD COLUMN firsthand_confirmed boolean NOT NULL DEFAULT false;
CREATE POLICY posts_owner_edit ON public.posts FOR UPDATE TO authenticated USING(user_id=(select auth.uid())) WITH CHECK(user_id=(select auth.uid()) AND status='pending' AND moderation_decision='unchecked' AND moderation_reason='' AND NOT reward_eligible);
CREATE OR REPLACE FUNCTION public.validate_feedback_edit() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ DECLARE a jsonb; i jsonb; changed boolean:=false; BEGIN
IF TG_OP='UPDATE' THEN
IF NEW.user_id<>OLD.user_id THEN RAISE EXCEPTION 'Review owner is immutable'; END IF;
changed := (to_jsonb(NEW)-ARRAY['status','moderation_decision','moderation_reason','reward_eligible','revision']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['status','moderation_decision','moderation_reason','reward_eligible','revision']);
IF changed THEN NEW.revision:=OLD.revision+1; NEW.status:='pending'; NEW.moderation_decision:='unchecked'; NEW.moderation_reason:=''; NEW.reward_eligible:=false; ELSE NEW.revision:=OLD.revision; END IF;
END IF;
IF jsonb_typeof(NEW.attachments)<>'array' OR jsonb_array_length(NEW.attachments)>8 OR jsonb_typeof(NEW.review_items)<>'array' OR jsonb_array_length(NEW.review_items)>30 THEN RAISE EXCEPTION 'Invalid feedback items or media'; END IF;
FOR a IN SELECT * FROM jsonb_array_elements(NEW.attachments) LOOP
IF a->>'type' NOT IN ('image','video') OR a->>'path' IS NULL OR split_part(a->>'path','/',1)<>NEW.user_id::text OR position('..' in a->>'path')>0 OR length(a->>'path')>300 OR length(coalesce(a->>'caption',''))>300 THEN RAISE EXCEPTION 'Invalid private attachment'; END IF;
END LOOP;
FOR i IN SELECT * FROM jsonb_array_elements(NEW.review_items) LOOP
IF i->>'kind' NOT IN ('food','product','service') OR length(trim(coalesce(i->>'name',''))) NOT BETWEEN 1 AND 120 OR jsonb_typeof(i->'amount')<>'number' OR (i->>'amount')::numeric NOT BETWEEN 0 AND 999999999999 OR i->>'currency' !~ '^[A-Z]{3}$' OR i->>'currency' IN ('XPI','BTC','ETH','USDT') THEN RAISE EXCEPTION 'Invalid original fiat price'; END IF;
END LOOP;
IF NEW.is_feedback THEN
IF (NEW.latitude IS NULL)<>(NEW.longitude IS NULL) OR (NEW.latitude IS NOT NULL AND NOT NEW.gps_consent) THEN RAISE EXCEPTION 'Consented GPS pair required'; END IF;
IF NEW.google_maps_url<>'' AND NEW.google_maps_url !~ '^https://(maps\.app\.goo\.gl/|maps\.google\.com/|(www\.)?google\.com/maps)' THEN RAISE EXCEPTION 'Secure Google Maps URL required'; END IF;
IF NOT NEW.is_draft AND (NOT NEW.firsthand_confirmed OR NEW.rating IS NULL OR NEW.visit_date IS NULL OR NEW.visit_date>current_date OR jsonb_array_length(NEW.attachments)=0) THEN RAISE EXCEPTION 'Firsthand evidence, rating, visit date and media required'; END IF;
IF NEW.is_draft AND NEW.status<>'pending' THEN RAISE EXCEPTION 'Drafts cannot be published'; END IF;
IF NEW.status='published' AND EXISTS(SELECT 1 FROM jsonb_array_elements(NEW.attachments) a WHERE a->>'type'='video') THEN RAISE EXCEPTION 'Video reviews remain unpublished until video safety is available'; END IF;
END IF;
RETURN NEW; END $$;
CREATE TRIGGER feedback_edit_guard BEFORE INSERT OR UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.validate_feedback_edit();
CREATE OR REPLACE FUNCTION public.finalize_feedback_revision(_id uuid,_user_id uuid,_revision integer,_decision text,_reason text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
PERFORM 1 FROM public.posts WHERE id=_id AND user_id=_user_id AND revision=_revision AND NOT is_draft FOR UPDATE;
IF NOT FOUND THEN RETURN false; END IF;
RETURN public.finalize_ai_moderation('post',_id,_user_id,_decision,_reason); END $$;
REVOKE ALL ON FUNCTION public.finalize_feedback_revision(uuid,uuid,integer,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_feedback_revision(uuid,uuid,integer,text,text) TO service_role;
DROP POLICY reviewed_media_immutable ON storage.objects;
CREATE POLICY reviewed_media_immutable ON storage.objects AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK(bucket_id<>'community-media' OR NOT EXISTS(SELECT 1 FROM public.posts p WHERE p.user_id=(select auth.uid()) AND (p.media_path=name OR EXISTS(SELECT 1 FROM jsonb_array_elements(p.attachments) a WHERE a->>'path'=name))));
ALTER TABLE public.places ADD COLUMN payment_methods text[] NOT NULL DEFAULT '{}', ADD COLUMN payment_methods_verified boolean NOT NULL DEFAULT false, ADD COLUMN payment_methods_note text NOT NULL DEFAULT '';
CREATE OR REPLACE FUNCTION public.guard_payment_methods() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF NEW.payment_methods IS DISTINCT FROM OLD.payment_methods OR NEW.payment_methods_verified IS DISTINCT FROM OLD.payment_methods_verified OR NEW.payment_methods_note IS DISTINCT FROM OLD.payment_methods_note THEN
IF auth.uid() IS NULL OR NOT public.account_is_active() OR NOT (public.is_founder() OR (OLD.verified AND OLD.owner_id=auth.uid())) THEN RAISE EXCEPTION 'Founder or verified owner required'; END IF;
IF NEW.payment_methods_verified AND NOT public.is_founder() THEN RAISE EXCEPTION 'Founder verification required'; END IF;
IF NOT (NEW.payment_methods <@ ARRAY['cash','bank_transfer','vietqr','visa','mastercard','jcb','unionpay','apple_pay','google_pay','momo','zalopay','shopeepay','other_wallet']) OR length(NEW.payment_methods_note)>500 THEN RAISE EXCEPTION 'Invalid payment information'; END IF;
END IF; RETURN NEW; END $$;
CREATE TRIGGER payment_methods_guard BEFORE UPDATE ON public.places FOR EACH ROW EXECUTE FUNCTION public.guard_payment_methods();
CREATE OR REPLACE FUNCTION public.save_business_payment_methods(_place uuid,_methods text[],_note text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE p public.places; BEGIN
SELECT * INTO p FROM public.places WHERE id=_place AND deleted_at IS NULL FOR UPDATE;
IF NOT FOUND OR NOT public.account_is_active() OR NOT (public.is_founder() OR (p.verified AND p.owner_id=auth.uid())) THEN RAISE EXCEPTION 'Founder or verified owner required'; END IF;
UPDATE public.places SET payment_methods=_methods,payment_methods_note=_note,payment_methods_verified=public.is_founder() WHERE id=_place; RETURN true; END $$;
REVOKE ALL ON FUNCTION public.save_business_payment_methods(uuid,text[],text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_business_payment_methods(uuid,text[],text) TO authenticated;
CREATE TABLE public.payment_corrections(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),place_id uuid NOT NULL REFERENCES public.places(id),user_id uuid NOT NULL REFERENCES public.profiles(id),methods text[] NOT NULL,note text NOT NULL CHECK(length(note) BETWEEN 3 AND 500),resolved boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE ON public.payment_corrections TO authenticated; GRANT ALL ON public.payment_corrections TO service_role;
ALTER TABLE public.payment_corrections ENABLE ROW LEVEL SECURITY;
CREATE POLICY corrections_read ON public.payment_corrections FOR SELECT TO authenticated USING(user_id=(select auth.uid()) OR (select public.is_founder()));
CREATE POLICY corrections_insert ON public.payment_corrections FOR INSERT TO authenticated WITH CHECK(user_id=(select auth.uid()) AND NOT resolved AND (select public.account_is_active()) AND EXISTS(SELECT 1 FROM public.places WHERE id=place_id AND is_published AND deleted_at IS NULL));
CREATE POLICY corrections_resolve ON public.payment_corrections FOR UPDATE TO authenticated USING((select public.is_founder()) AND (select public.account_is_active())) WITH CHECK((select public.is_founder()) AND (select public.account_is_active()));
CREATE INDEX corrections_place_idx ON public.payment_corrections(place_id,created_at DESC);
CREATE INDEX corrections_user_idx ON public.payment_corrections(user_id);
CREATE TABLE public.exchange_rate_cache(id text PRIMARY KEY CHECK(id='global'),fiat jsonb NOT NULL DEFAULT '{}',fiat_at timestamptz,pi_usd numeric,pi_at timestamptz,checked_at timestamptz,refresh_seconds integer NOT NULL DEFAULT 60 CHECK(refresh_seconds BETWEEN 60 AND 86400),lease_until timestamptz,fiat_error text NOT NULL DEFAULT '',pi_error text NOT NULL DEFAULT '');
GRANT SELECT ON public.exchange_rate_cache TO anon,authenticated; GRANT ALL ON public.exchange_rate_cache TO service_role;
ALTER TABLE public.exchange_rate_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY rates_read ON public.exchange_rate_cache FOR SELECT TO anon,authenticated USING(id='global');
INSERT INTO public.exchange_rate_cache(id) VALUES('global');
CREATE OR REPLACE FUNCTION public.claim_rate_refresh() RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
UPDATE public.exchange_rate_cache SET lease_until=now()+interval '30 seconds',checked_at=now() WHERE id='global' AND (lease_until IS NULL OR lease_until<now()) AND (checked_at IS NULL OR checked_at<now()-make_interval(secs=>refresh_seconds)); RETURN FOUND; END $$;
REVOKE ALL ON FUNCTION public.claim_rate_refresh() FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.claim_rate_refresh() TO service_role;