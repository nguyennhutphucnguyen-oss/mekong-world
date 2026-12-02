CREATE OR REPLACE FUNCTION public.review_business_claim(_id uuid, _approve boolean, _note text, _evidence_kind text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $function$
DECLARE c public.business_claims; p public.places;
BEGIN
IF NOT public.is_founder() THEN RAISE EXCEPTION 'Administrator access required' USING ERRCODE='42501'; END IF;
IF _approve IS NULL OR (_approve AND coalesce(_evidence_kind,'') NOT IN('official_record','business_contact','independent_attestation')) OR length(trim(_note)) NOT BETWEEN 10 AND 500 THEN RAISE EXCEPTION 'Review note required'; END IF;
SELECT * INTO c FROM public.business_claims WHERE id=_id;
IF c.id IS NULL THEN RAISE EXCEPTION 'Claim not found'; END IF;
SELECT * INTO p FROM public.places WHERE id=c.place_id FOR UPDATE;
SELECT * INTO c FROM public.business_claims WHERE id=_id FOR UPDATE;
IF c.status<>'pending' THEN RAISE EXCEPTION 'Claim already reviewed'; END IF;
IF _approve AND c.user_id=auth.uid() THEN RAISE EXCEPTION 'Independent business claim review required' USING ERRCODE='42501'; END IF;
IF _approve AND (p.owner_id IS NOT NULL OR p.deleted_at IS NOT NULL OR NOT p.is_business OR NOT p.is_published OR EXISTS(SELECT 1 FROM public.account_controls WHERE user_id=c.user_id AND suspended)) THEN RAISE EXCEPTION 'Business or claimant is unavailable'; END IF;
UPDATE public.business_claims SET status=CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,review_note=trim(_note),evidence_kind=CASE WHEN _approve THEN _evidence_kind ELSE 'unclassified' END,reviewed_by=auth.uid(),reviewed_at=now() WHERE id=_id;
IF _approve THEN UPDATE public.places SET owner_id=c.user_id,verified=true,updated_at=now() WHERE id=c.place_id; END IF;
INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) VALUES(auth.uid(),CASE WHEN _approve THEN 'approve_claim' ELSE 'reject_claim' END,'business_claims',_id,jsonb_build_object('place_id',c.place_id,'claimant',c.user_id,'note',trim(_note),'evidence_kind',_evidence_kind));
RETURN true;
END $function$;