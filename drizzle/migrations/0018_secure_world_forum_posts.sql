ALTER TABLE public.posts ADD COLUMN forum_country text, ADD COLUMN forum_media_checked boolean NOT NULL DEFAULT false;
ALTER TABLE public.posts ADD CONSTRAINT forum_iso_country CHECK (forum_country IS NULL OR forum_country = ANY(string_to_array('AD,AE,AF,AG,AI,AL,AM,AO,AQ,AR,AS,AT,AU,AW,AX,AZ,BA,BB,BD,BE,BF,BG,BH,BI,BJ,BL,BM,BN,BO,BQ,BR,BS,BT,BV,BW,BY,BZ,CA,CC,CD,CF,CG,CH,CI,CK,CL,CM,CN,CO,CR,CU,CV,CW,CX,CY,CZ,DE,DJ,DK,DM,DO,DZ,EC,EE,EG,EH,ER,ES,ET,FI,FJ,FK,FM,FO,FR,GA,GB,GD,GE,GF,GG,GH,GI,GL,GM,GN,GP,GQ,GR,GS,GT,GU,GW,GY,HK,HM,HN,HR,HT,HU,ID,IE,IL,IM,IN,IO,IQ,IR,IS,IT,JE,JM,JO,JP,KE,KG,KH,KI,KM,KN,KP,KR,KW,KY,KZ,LA,LB,LC,LI,LK,LR,LS,LT,LU,LV,LY,MA,MC,MD,ME,MF,MG,MH,MK,ML,MM,MN,MO,MP,MQ,MR,MS,MT,MU,MV,MW,MX,MY,MZ,NA,NC,NE,NF,NG,NI,NL,NO,NP,NR,NU,NZ,OM,PA,PE,PF,PG,PH,PK,PL,PM,PN,PR,PS,PT,PW,PY,QA,RE,RO,RS,RU,RW,SA,SB,SC,SD,SE,SG,SH,SI,SJ,SK,SL,SM,SN,SO,SR,SS,ST,SV,SX,SY,SZ,TC,TD,TF,TG,TH,TJ,TK,TL,TM,TN,TO,TR,TT,TV,TW,TZ,UA,UG,UM,US,UY,UZ,VA,VC,VE,VG,VI,VN,VU,WF,WS,YE,YT,ZA,ZM,ZW',',')));
CREATE INDEX posts_forum_country_created_idx ON public.posts (forum_country,created_at desc) WHERE forum_country IS NOT NULL;
CREATE FUNCTION public.validate_forum_post() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ DECLARE p jsonb; has_media boolean; has_video boolean; BEGIN
IF TG_OP='UPDATE' THEN
 IF (NEW.forum_country IS NULL)<>(OLD.forum_country IS NULL) THEN RAISE EXCEPTION 'Forum identity is immutable'; END IF;
 IF NEW.forum_country IS NOT NULL AND (to_jsonb(NEW)-ARRAY['status','moderation_decision','moderation_reason','reward_eligible','revision','forum_media_checked']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['status','moderation_decision','moderation_reason','reward_eligible','revision','forum_media_checked']) THEN NEW.forum_media_checked:=false; END IF;
 IF NEW.forum_media_checked IS DISTINCT FROM OLD.forum_media_checked AND NEW.forum_media_checked AND coalesce(auth.role(),'')<>'service_role' THEN RAISE EXCEPTION 'Media safety is service-controlled'; END IF;
ELSIF NEW.forum_media_checked THEN RAISE EXCEPTION 'New media must be unchecked'; END IF;
IF NEW.forum_country IS NULL THEN RETURN NEW; END IF;
p:=NEW.photo_provenance;
IF NEW.is_gallery OR NEW.is_feedback OR NEW.place_id IS NOT NULL OR NEW.rating IS NOT NULL OR NEW.price_vnd IS NOT NULL OR NEW.visit_date IS NOT NULL OR NEW.review_items<>'[]'::jsonb THEN RAISE EXCEPTION 'World Forum is separate from local feedback and gallery'; END IF;
IF length(NEW.body)>3000 OR (length(trim(NEW.body))=0 AND jsonb_array_length(NEW.attachments)=0) THEN RAISE EXCEPTION 'Story or media required'; END IF;
IF coalesce(p->>'source','') NOT IN ('original','external') OR p->>'rights_confirmed' IS DISTINCT FROM 'true' OR length(trim(coalesce(p->>'province',''))) NOT BETWEEN 1 AND 100 OR length(coalesce(p->>'locality',''))>120 THEN RAISE EXCEPTION 'Legal-use declaration and country label required'; END IF;
IF TG_OP='UPDATE' AND OLD.photo_provenance->>'source'='external' AND p->>'source'<>'external' THEN RAISE EXCEPTION 'Sourced material cannot become original'; END IF;
IF p->>'source'='external' THEN
 IF length(trim(coalesce(p->>'credit',''))) NOT BETWEEN 1 AND 200 OR length(trim(coalesce(p->>'license',''))) NOT BETWEEN 1 AND 300 OR length(coalesce(p->>'source_url',''))>500 OR coalesce(p->>'source_url','') !~ '^https://[^/@[:space:]]+([/?#]|$)' THEN RAISE EXCEPTION 'Sourced posts require credit, secure source and license'; END IF;
 NEW.reward_eligible:=false;
END IF;
has_media:=NEW.media_path IS NOT NULL OR jsonb_array_length(NEW.attachments)>0;
has_video:=NEW.media_type='video' OR EXISTS(SELECT 1 FROM jsonb_array_elements(NEW.attachments) a WHERE a->>'type'='video');
IF NEW.media_path IS NOT NULL AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(NEW.attachments) a WHERE a->>'path'=NEW.media_path AND a->>'type'=NEW.media_type) THEN RAISE EXCEPTION 'Media must match private attachments'; END IF;
IF NEW.status='published' AND (NEW.is_draft OR has_video OR (has_media AND NOT NEW.forum_media_checked)) THEN RAISE EXCEPTION 'Unchecked forum media remains unpublished until media safety checks are available'; END IF;
RETURN NEW; END $$;
CREATE TRIGGER forum_post_guard BEFORE INSERT OR UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.validate_forum_post();
CREATE OR REPLACE FUNCTION public.finalize_ai_moderation(_kind text, _id uuid, _user_id uuid, _decision text, _reason text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF _kind NOT IN ('post','comment') OR _decision NOT IN ('approve','reject','review') OR length(_reason)>500 THEN RAISE EXCEPTION 'Invalid moderation result'; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text,0));
IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=_user_id) OR EXISTS(SELECT 1 FROM public.account_controls WHERE user_id=_user_id AND suspended) THEN RETURN false; END IF;
IF _kind='post' THEN UPDATE public.posts SET moderation_decision=_decision,moderation_reason=_reason,status=CASE _decision WHEN 'approve' THEN 'published' WHEN 'reject' THEN 'hidden' ELSE 'pending' END,reward_eligible=false,forum_media_checked=CASE WHEN forum_country IS NOT NULL THEN _decision='approve' AND media_type IS DISTINCT FROM 'video' AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(attachments) a WHERE a->>'type'='video') ELSE forum_media_checked END WHERE id=_id AND user_id=_user_id AND status='pending' AND moderation_decision='unchecked';
ELSE UPDATE public.comments SET moderation_decision=_decision,moderation_reason=_reason,status=CASE _decision WHEN 'approve' THEN 'published' WHEN 'reject' THEN 'hidden' ELSE 'pending' END WHERE id=_id AND user_id=_user_id AND status='pending' AND moderation_decision='unchecked' AND EXISTS(SELECT 1 FROM public.posts p WHERE p.id=comments.post_id AND p.status='published'); END IF;
RETURN FOUND; END $$;