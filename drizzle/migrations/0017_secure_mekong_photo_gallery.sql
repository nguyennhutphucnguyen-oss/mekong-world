ALTER TABLE public.posts ADD COLUMN is_gallery boolean NOT NULL DEFAULT false;
ALTER TABLE public.posts ADD COLUMN photo_provenance jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE INDEX posts_gallery_published_idx ON public.posts(created_at DESC) WHERE is_gallery AND status='published';
CREATE OR REPLACE FUNCTION public.validate_gallery_photo() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE p jsonb; source text; BEGIN
IF TG_OP='UPDATE' AND OLD.is_gallery AND NOT NEW.is_gallery THEN RAISE EXCEPTION 'Gallery identity is immutable'; END IF;
IF NOT NEW.is_gallery THEN RETURN NEW; END IF;
p:=NEW.photo_provenance; source:=p->>'source';
IF source IS NULL OR source NOT IN ('original','external') OR jsonb_typeof(p)<>'object' OR p->'rights_confirmed' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION 'Confirm original ownership or legal photo rights'; END IF;
IF length(trim(coalesce(p->>'province',''))) NOT BETWEEN 1 AND 100 OR length(coalesce(p->>'locality',''))>120 OR length(NEW.body)>300 THEN RAISE EXCEPTION 'Photo locality and short caption required'; END IF;
IF source='external' AND (length(trim(coalesce(p->>'credit',''))) NOT BETWEEN 1 AND 200 OR coalesce(p->>'source_url','') !~ '^https://' OR length(p->>'source_url')>500 OR length(trim(coalesce(p->>'license',''))) NOT BETWEEN 1 AND 300) THEN RAISE EXCEPTION 'Sourced photos require author credit, HTTPS source and license or permission'; END IF;
IF TG_OP='UPDATE' AND OLD.is_gallery AND OLD.photo_provenance->>'source'='external' AND source<>'external' THEN RAISE EXCEPTION 'Sourced photo provenance cannot become original'; END IF;
IF source='external' THEN NEW.reward_eligible:=false; END IF;
IF NEW.is_feedback OR NEW.rating IS NOT NULL OR NEW.price_vnd IS NOT NULL OR NEW.visit_date IS NOT NULL OR NEW.review_items<>'[]'::jsonb THEN RAISE EXCEPTION 'Gallery photos cannot contain ratings prices or check-ins'; END IF;
IF NEW.media_type IS DISTINCT FROM 'image' OR NEW.media_path IS NULL OR split_part(NEW.media_path,'/',1)<>NEW.user_id::text OR position('..' in NEW.media_path)>0 OR jsonb_array_length(NEW.attachments)<>1 OR NEW.attachments->0->>'path' IS DISTINCT FROM NEW.media_path OR NEW.attachments->0->>'type' IS DISTINCT FROM 'image' THEN RAISE EXCEPTION 'One privately owned uploaded image required'; END IF;
IF (NEW.latitude IS NULL)<>(NEW.longitude IS NULL) OR (NEW.latitude IS NOT NULL AND (NOT NEW.gps_consent OR NEW.latitude NOT BETWEEN -90 AND 90 OR NEW.longitude NOT BETWEEN -180 AND 180)) THEN RAISE EXCEPTION 'Consented valid GPS pair required'; END IF;
IF NEW.is_draft AND NEW.status<>'pending' THEN RAISE EXCEPTION 'Drafts cannot publish'; END IF;
RETURN NEW; END $$;
CREATE TRIGGER gallery_photo_guard BEFORE INSERT OR UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.validate_gallery_photo();
COMMENT ON COLUMN public.posts.photo_provenance IS 'Gallery source attribution, legal declaration, editable locality, dimensions and server-computed SHA-256. Duplicate and synthetic-image detection are not active; reserved for Task 08.';