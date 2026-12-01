-- Run via run_sql; raises RESULT so everything rolls back.
-- Expect: member_review_denied=t member_test_denied=t anon_sees_test=0 member_sees_test=0 approved=verified hihi_verified=t rejected=rejected member_reads_licence=0 owner_reads_licence=1 founder_excluded=t short_reason_denied=t
DO $t$ DECLARE owner uuid := 'dfaa6ff1-7f38-4aed-808f-ccf7280dcdd6'; member uuid := 'c8064cdb-a85f-4309-b522-bb9802a925f9'; hihi uuid := 'e4dda56e-a6c5-4a6f-88fb-c1d22c6246e5';
  cat uuid; tid uuid; r1 boolean := false; r2 boolean := false; r3 boolean := false; a int; m int; ap text; rj text; ml int; ol int; v boolean;
BEGIN
  SELECT id INTO cat FROM public.place_categories WHERE slug='coffee';
  PERFORM set_config('request.jwt.claims', json_build_object('sub',member,'role','authenticated')::text, true); PERFORM set_config('role','authenticated',true);
  BEGIN PERFORM public.owner_review_business(hihi,true,''); EXCEPTION WHEN insufficient_privilege THEN r1 := true; END;
  BEGIN PERFORM public.owner_create_test_business(cat,'cafe'); EXCEPTION WHEN insufficient_privilege THEN r2 := true; END;
  PERFORM set_config('request.jwt.claims', json_build_object('sub',owner,'role','authenticated')::text, true);
  tid := public.owner_create_test_business(cat,'cafe');
  ap := public.owner_review_business(hihi,true,'');
  SELECT verified INTO v FROM public.places WHERE id=hihi;
  BEGIN PERFORM public.owner_review_business(tid,false,'no'); EXCEPTION WHEN OTHERS THEN r3 := true; END;
  rj := public.owner_review_business(tid,false,'Thiếu ảnh thực tế');
  INSERT INTO public.business_private_details(place_id,licence_number) VALUES(tid,'GP-123');
  SELECT count(*) INTO ol FROM public.business_private_details WHERE place_id=tid;
  PERFORM set_config('request.jwt.claims', json_build_object('sub',member,'role','authenticated')::text, true);
  SELECT count(*) INTO m FROM public.places WHERE id=tid;
  SELECT count(*) INTO ml FROM public.business_private_details WHERE place_id=tid;
  PERFORM set_config('request.jwt.claims','{"role":"anon"}',true); PERFORM set_config('role','anon',true);
  SELECT count(*) INTO a FROM public.places WHERE id=tid;
  PERFORM set_config('role','postgres',true);
  RAISE EXCEPTION 'RESULT member_review_denied=% member_test_denied=% anon_sees_test=% member_sees_test=% approved=% hihi_verified=% rejected=% member_reads_licence=% owner_reads_licence=% founder_excluded=% short_reason_denied=%',
    r1, r2, a, m, ap, v, rj, ml, ol, public.account_reward_excluded(owner), r3;
END $t$;
