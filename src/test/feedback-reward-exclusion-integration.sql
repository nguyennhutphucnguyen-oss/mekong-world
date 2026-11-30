-- Rollback-only fixtures: no public reviews, ownership changes or rewards persist.
BEGIN;
DO $$
DECLARE
  founder uuid := 'dfaa6ff1-7f38-4aed-808f-ccf7280dcdd6';
  member uuid;
  business uuid := gen_random_uuid();
  row_id uuid;
  reward_type text;
  before_ledger bigint;
BEGIN
  SELECT id INTO member FROM public.profiles WHERE id<>founder ORDER BY id LIMIT 1;
  IF member IS NULL THEN RAISE EXCEPTION 'A non-Founder test recipient is required'; END IF;
  SELECT count(*) INTO before_ledger FROM public.passport_points;
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',founder,'role','service_role')::text,true);
  -- A private business owner fixture tests the business rule independently of Founder identity.
  INSERT INTO public.places(id,name,name_vi,category,is_business,owner_id,is_published,is_demo)
    VALUES(business,'Rollback-only business reward fixture','Kiểm tra riêng tư','restaurant',true,member,false,true);
  FOREACH reward_type IN ARRAY ARRAY['post','like','comment','share','other'] LOOP
    row_id := NULL;
    INSERT INTO public.passport_points(user_id,kind,amount,reason,reward_type)
      VALUES(founder,'earn',3,'Rollback-only Founder exclusion check',reward_type) RETURNING id INTO row_id;
    IF row_id IS NOT NULL THEN RAISE EXCEPTION 'Founder received % reward',reward_type; END IF;
    row_id := NULL;
    INSERT INTO public.passport_points(user_id,kind,amount,reason,reward_type)
      VALUES(member,'earn',3,'Rollback-only business exclusion check',reward_type) RETURNING id INTO row_id;
    IF row_id IS NOT NULL THEN RAISE EXCEPTION 'Business received % reward',reward_type; END IF;
  END LOOP;
  -- Authenticated Feedback and interactions are browser-checked separately:
  -- this SQL role lacks access to the private auth/video trigger helpers.
  IF (SELECT count(*) FROM public.passport_points)<>before_ledger THEN RAISE EXCEPTION 'Ledger changed'; END IF;
  RAISE NOTICE 'PASS: Founder/business zero earnings across post/like/comment/share/other; ledger unchanged';
END $$;
ROLLBACK;
