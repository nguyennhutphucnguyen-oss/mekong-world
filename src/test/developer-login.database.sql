-- Rollback-only integration test; never changes live attempt history.
BEGIN;
SELECT set_config('request.jwt.claim.role','service_role',true);
DO $$
DECLARE result record; n integer;
BEGIN
  -- Isolate the reservation count inside this transaction; rollback restores history.
  UPDATE public.dev_login_attempts SET admitted=false WHERE admitted AND created_at>now()-interval '15 minutes';
  SELECT * INTO result FROM public.reserve_dev_login('public-origin-test',false);
  IF result.admitted THEN RAISE EXCEPTION 'Public/disabled login admitted'; END IF;
  FOR n IN 1..5 LOOP
    SELECT * INTO result FROM public.reserve_dev_login('localhost',true);
    IF NOT result.admitted THEN RAISE EXCEPTION 'Attempt % unexpectedly blocked',n; END IF;
    UPDATE public.dev_login_attempts SET outcome='failed' WHERE id=result.attempt_id;
  END LOOP;
  SELECT * INTO result FROM public.reserve_dev_login('localhost',true);
  IF result.admitted THEN RAISE EXCEPTION 'Sixth attempt bypassed lockout'; END IF;
  UPDATE public.dev_login_attempts SET created_at=now()-interval '16 minutes' WHERE origin_host='localhost' AND admitted;
  SELECT * INTO result FROM public.reserve_dev_login('localhost',true);
  IF NOT result.admitted THEN RAISE EXCEPTION 'Expired window failed to release lockout'; END IF;
  IF has_table_privilege('anon','public.dev_login_attempts','SELECT') OR has_table_privilege('authenticated','public.dev_login_attempts','INSERT') THEN RAISE EXCEPTION 'Private attempts exposed'; END IF;
  IF has_function_privilege('authenticated','public.reserve_dev_login(text,boolean)','EXECUTE') THEN RAISE EXCEPTION 'Members can reserve developer login'; END IF;
END $$;
ROLLBACK;