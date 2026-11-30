ALTER TABLE public.business_claims ADD COLUMN evidence_kind text NOT NULL DEFAULT 'unclassified' CHECK(evidence_kind IN('unclassified','official_record','business_contact','independent_attestation'));
DO $$ DECLARE d text;BEGIN
SELECT pg_get_functiondef('public.review_business_claim(uuid,boolean,text)'::regprocedure) INTO d;
d:=replace(d,'_note text)','_note text, _evidence_kind text)');
d:=replace(d,'IF NOT public.has_role(auth.uid(),''admin'') OR NOT public.account_is_active()', 'IF NOT public.is_founder()');
d:=replace(d,'IF length(trim(_note)) NOT BETWEEN 3 AND 500','IF _approve IS NULL OR (_approve AND coalesce(_evidence_kind,'''') NOT IN(''official_record'',''business_contact'',''independent_attestation'')) OR length(trim(_note)) NOT BETWEEN 10 AND 500');
d:=replace(d,'review_note=trim(_note),reviewed_by=auth.uid()', 'review_note=trim(_note),evidence_kind=CASE WHEN _approve THEN _evidence_kind ELSE ''unclassified'' END,reviewed_by=auth.uid()');
d:=replace(d,'''note'',trim(_note)', '''note'',trim(_note),''evidence_kind'',_evidence_kind');EXECUTE d;
END $$;
REVOKE ALL ON FUNCTION public.review_business_claim(uuid,boolean,text,text) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.review_business_claim(uuid,boolean,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.review_business_claim(_id uuid,_approve boolean,_note text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF _approve THEN RAISE EXCEPTION 'Reliable evidence classification required';END IF;RETURN public.review_business_claim(_id,false,_note,'unclassified');END $$;