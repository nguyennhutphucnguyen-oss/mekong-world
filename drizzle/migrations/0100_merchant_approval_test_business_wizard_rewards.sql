ALTER TABLE public.places ADD COLUMN IF NOT EXISTS is_test boolean NOT NULL DEFAULT false;
ALTER TABLE public.places ADD COLUMN IF NOT EXISTS business_template text;
ALTER TABLE public.places ADD COLUMN IF NOT EXISTS category_details jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.places ADD CONSTRAINT places_business_template_check CHECK (business_template IS NULL OR business_template ~ '^[a-z_]{2,40}$');
ALTER TABLE public.places ADD CONSTRAINT places_category_details_object CHECK (jsonb_typeof(category_details)='object' AND pg_column_size(category_details) < 200000);
CREATE INDEX IF NOT EXISTS places_is_test_idx ON public.places (is_test) WHERE is_test;

CREATE OR REPLACE FUNCTION public.guard_test_place() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF TG_OP='UPDATE' AND OLD.is_test AND NOT NEW.is_test THEN RAISE EXCEPTION 'Test businesses stay test data'; END IF;
  IF NEW.is_test AND (TG_OP='INSERT' OR NOT OLD.is_test) AND NOT (coalesce(auth.role(),'')='service_role' OR public.has_role(auth.uid(),'owner')) THEN
    RAISE EXCEPTION 'Only the app owner creates test businesses' USING ERRCODE='42501'; END IF;
  IF NEW.is_test THEN NEW.is_published := false; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER aa_guard_test_place BEFORE INSERT OR UPDATE ON public.places FOR EACH ROW EXECUTE FUNCTION public.guard_test_place();

CREATE POLICY places_hide_test_anon ON public.places AS RESTRICTIVE FOR SELECT TO anon USING (NOT is_test);
CREATE POLICY places_hide_test_member ON public.places AS RESTRICTIVE FOR SELECT TO authenticated USING (NOT is_test OR (SELECT public.has_role((SELECT auth.uid()),'owner')));

ALTER TABLE public.notifications DROP CONSTRAINT notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (type = ANY (ARRAY['reaction','comment','reply','mention','follow','share','post_approved','post_rejected','quote_received','quote_accepted','business_approved','business_rejected','payment_received']));

CREATE TABLE public.business_private_details (
  place_id uuid PRIMARY KEY REFERENCES public.places(id) ON DELETE CASCADE,
  licence_number text NOT NULL DEFAULT '' CHECK (length(licence_number) <= 80),
  licence_path text CHECK (licence_path IS NULL OR length(licence_path) <= 300),
  representative_name text NOT NULL DEFAULT '' CHECK (length(representative_name) <= 120),
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.business_private_details TO authenticated;
GRANT ALL ON public.business_private_details TO service_role;
ALTER TABLE public.business_private_details ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.manages_business(_place uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT public.has_role(auth.uid(),'owner') OR EXISTS(SELECT 1 FROM public.places p WHERE p.id=_place AND p.deleted_at IS NULL AND (p.owner_id=auth.uid() OR (p.owner_id IS NULL AND p.contributor_id=auth.uid())))
$$;
REVOKE EXECUTE ON FUNCTION public.manages_business(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.manages_business(uuid) TO authenticated, service_role;
CREATE POLICY bpd_read ON public.business_private_details FOR SELECT TO authenticated USING ((SELECT public.manages_business(place_id)));
CREATE POLICY bpd_insert ON public.business_private_details FOR INSERT TO authenticated WITH CHECK ((SELECT public.manages_business(place_id)) AND (SELECT public.account_is_active()));
CREATE POLICY bpd_update ON public.business_private_details FOR UPDATE TO authenticated USING ((SELECT public.manages_business(place_id))) WITH CHECK ((SELECT public.manages_business(place_id)) AND (SELECT public.account_is_active()));

CREATE TABLE public.business_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  place_id uuid REFERENCES public.places(id) ON DELETE CASCADE,
  step integer NOT NULL DEFAULT 1 CHECK (step BETWEEN 1 AND 4),
  data jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(data)='object' AND pg_column_size(data) < 200000),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX business_drafts_user_place_idx ON public.business_drafts (user_id, coalesce(place_id,'00000000-0000-0000-0000-000000000000'::uuid));
CREATE INDEX business_drafts_place_idx ON public.business_drafts (place_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_drafts TO authenticated;
GRANT ALL ON public.business_drafts TO service_role;
ALTER TABLE public.business_drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY drafts_own_select ON public.business_drafts FOR SELECT TO authenticated USING (user_id=(SELECT auth.uid()));
CREATE POLICY drafts_own_insert ON public.business_drafts FOR INSERT TO authenticated WITH CHECK (user_id=(SELECT auth.uid()) AND (SELECT public.account_is_active()) AND (place_id IS NULL OR (SELECT public.manages_business(place_id))));
CREATE POLICY drafts_own_update ON public.business_drafts FOR UPDATE TO authenticated USING (user_id=(SELECT auth.uid())) WITH CHECK (user_id=(SELECT auth.uid()) AND (place_id IS NULL OR (SELECT public.manages_business(place_id))));
CREATE POLICY drafts_own_delete ON public.business_drafts FOR DELETE TO authenticated USING (user_id=(SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.owner_review_business(_place uuid, _approve boolean, _reason text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.places; target uuid; note text := btrim(coalesce(_reason,''));
BEGIN
  IF NOT public.is_founder() THEN RAISE EXCEPTION 'App owner approval required' USING ERRCODE='42501'; END IF;
  SELECT * INTO p FROM public.places WHERE id=_place FOR UPDATE;
  IF NOT FOUND OR p.deleted_at IS NOT NULL OR NOT p.is_business THEN RAISE EXCEPTION 'Business not found'; END IF;
  target := coalesce(p.owner_id, p.contributor_id);
  IF target IS NULL THEN RAISE EXCEPTION 'Business has no registrant'; END IF;
  IF _approve THEN
    IF EXISTS(SELECT 1 FROM public.account_controls WHERE user_id=target AND suspended) THEN RAISE EXCEPTION 'Registrant account is suspended'; END IF;
    IF EXISTS(SELECT 1 FROM public.business_claims WHERE place_id=_place AND status='approved' AND user_id<>target) THEN RAISE EXCEPTION 'Another owner is already approved'; END IF;
    UPDATE public.business_claims SET status='approved', evidence_kind='business_contact', review_note=coalesce(nullif(note,''),'Approved by the app owner after review'), reviewed_by=auth.uid(), reviewed_at=now() WHERE place_id=_place AND user_id=target AND status='pending';
    IF NOT EXISTS(SELECT 1 FROM public.business_claims WHERE place_id=_place AND user_id=target AND status='approved') THEN
      INSERT INTO public.business_claims(place_id,user_id,contact,evidence,status,evidence_kind,review_note,reviewed_by,reviewed_at)
      VALUES(_place,target,left(p.contact,500),'Registered through the business form; reviewed by the app owner','approved','business_contact',coalesce(nullif(note,''),'Approved by the app owner after review'),auth.uid(),now());
    END IF;
    UPDATE public.places SET owner_id=target, verified=true, is_published=NOT p.is_test, listing_decision='approve', listing_reason='' WHERE id=_place;
  ELSE
    IF length(note) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'A rejection reason is required'; END IF;
    UPDATE public.business_claims SET status='rejected', review_note=note, reviewed_by=auth.uid(), reviewed_at=now() WHERE place_id=_place AND status='pending';
    UPDATE public.places SET verified=false, is_published=false, listing_decision='reject', listing_reason=note WHERE id=_place;
  END IF;
  IF target <> auth.uid() AND NOT p.is_test THEN
    INSERT INTO public.notifications(user_id,actor_id,actor_ids,type,place_id,group_key)
    VALUES(target,auth.uid(),ARRAY[auth.uid()],CASE WHEN _approve THEN 'business_approved' ELSE 'business_rejected' END,_place,'business:'||_place||':'||extract(epoch from now())::bigint);
  END IF;
  INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) VALUES(auth.uid(),CASE WHEN _approve THEN 'approve_business' ELSE 'reject_business' END,'places',_place,jsonb_build_object('registrant',target,'reason',note,'test',p.is_test));
  RETURN CASE WHEN _approve THEN 'verified' ELSE 'rejected' END;
END $$;
REVOKE EXECUTE ON FUNCTION public.owner_review_business(uuid,boolean,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.owner_review_business(uuid,boolean,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.owner_create_test_business(_category uuid, _template text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE pid uuid; n integer; cat public.place_categories;
BEGIN
  IF NOT public.is_founder() THEN RAISE EXCEPTION 'App owner required' USING ERRCODE='42501'; END IF;
  IF _template IS NOT NULL AND _template !~ '^[a-z_]{2,40}$' THEN RAISE EXCEPTION 'Invalid template'; END IF;
  SELECT * INTO cat FROM public.place_categories WHERE id=_category AND active;
  IF NOT FOUND THEN RAISE EXCEPTION 'Category required'; END IF;
  SELECT count(*)+1 INTO n FROM public.places WHERE is_test AND deleted_at IS NULL;
  INSERT INTO public.places(name,name_vi,category,category_id,province,city,locality,description,description_vi,address,opening_hours,contact,latitude,longitude,is_demo,is_business,is_test,contributor_id,country_code,currency_code,listing_decision,listing_reason,business_template,cover_path,gallery_paths)
  VALUES('[TEST] '||coalesce(nullif(cat.name_vi,''),cat.name)||' Mẫu '||n,'[TEST] '||coalesce(nullif(cat.name_vi,''),cat.name)||' Mẫu '||n,cat.slug,cat.id,'Cần Thơ','Cần Thơ','Ninh Kiều',
    'Dữ liệu thử nghiệm của chủ ứng dụng — không hiển thị cho khách.','Dữ liệu thử nghiệm của chủ ứng dụng — không hiển thị cho khách.','1 Hai Bà Trưng, Ninh Kiều, Cần Thơ','07:00–21:00','+84 900 000 000',10.0341,105.7880,false,true,true,auth.uid(),'VN','VND','review','Test business',_template,'samples/test-business-cover.png',ARRAY['samples/test-business-1.png','samples/test-business-2.png','samples/test-business-3.png'])
  RETURNING id INTO pid;
  INSERT INTO public.place_items(place_id,kind,name,name_vi,description,description_vi,price_amount,currency_code,active,sort_order)
  VALUES(pid,'product','Sample item A','Món mẫu A','','',35000,'VND',true,1),(pid,'product','Sample item B','Món mẫu B','','',55000,'VND',true,2);
  INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) VALUES(auth.uid(),'create_test_business','places',pid,jsonb_build_object('category',cat.slug));
  RETURN pid;
END $$;
REVOKE EXECUTE ON FUNCTION public.owner_create_test_business(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.owner_create_test_business(uuid,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.owner_delete_test_businesses() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n integer;
BEGIN
  IF NOT public.is_founder() THEN RAISE EXCEPTION 'App owner required' USING ERRCODE='42501'; END IF;
  WITH d AS (DELETE FROM public.places WHERE is_test RETURNING id) SELECT count(*) INTO n FROM d;
  INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) VALUES(auth.uid(),'delete_test_businesses','places',NULL,jsonb_build_object('count',n));
  RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.owner_delete_test_businesses() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.owner_delete_test_businesses() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.account_reward_excluded(_user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT _user IS NULL
    OR NOT EXISTS(SELECT 1 FROM public.pi_identity_links WHERE user_id=_user)
    OR public.has_role(_user,'owner')
    OR EXISTS(SELECT 1 FROM auth.users u JOIN public.user_roles r ON r.user_id=u.id WHERE u.id=_user AND lower(u.email)='nguyennhutphucnguyen@gmail.com' AND u.email_confirmed_at IS NOT NULL AND r.role='admin');
$$;