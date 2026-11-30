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
IF NEW.status='published' AND EXISTS(SELECT 1 FROM jsonb_array_elements(NEW.attachments) AS media_row(value) WHERE media_row.value->>'type'='video') THEN RAISE EXCEPTION 'Video reviews remain unpublished until video safety is available'; END IF;
END IF;
RETURN NEW; END $$;