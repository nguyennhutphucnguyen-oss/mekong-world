-- Live function regression checks. The exception subtransactions roll back every synthetic row and any temporary timestamp changes.
DO $$
DECLARE r record; i integer; marker text;
BEGIN
  BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('mekong-preview-owner-login'));
    UPDATE public.dev_login_attempts SET created_at=now()-interval '16 minutes' WHERE created_at>now()-interval '15 minutes';
    FOR i IN 1..6 LOOP
      SELECT * INTO r FROM public.reserve_dev_login('regression.invalid',true);
      IF NOT r.admitted THEN RAISE EXCEPTION 'Success consumed developer failure allowance'; END IF;
      UPDATE public.dev_login_attempts SET outcome='success' WHERE id=r.attempt_id;
    END LOOP;
    FOR i IN 1..6 LOOP
      SELECT * INTO r FROM public.reserve_dev_login('regression.invalid',false);
      IF r.admitted THEN RAISE EXCEPTION 'Refused origin was admitted'; END IF;
    END LOOP;
    FOR i IN 1..5 LOOP
      SELECT * INTO r FROM public.reserve_dev_login('regression.invalid',true);
      IF NOT r.admitted THEN RAISE EXCEPTION 'Developer limit locked before five failures'; END IF;
      UPDATE public.dev_login_attempts SET outcome='failed' WHERE id=r.attempt_id;
    END LOOP;
    SELECT * INTO r FROM public.reserve_dev_login('regression.invalid',true);
    IF r.admitted THEN RAISE EXCEPTION 'Developer limit admitted after five failures'; END IF;
    UPDATE public.dev_login_attempts SET created_at=now()-interval '16 minutes' WHERE origin_host='regression.invalid' AND outcome='failed';
    SELECT * INTO r FROM public.reserve_dev_login('regression.invalid',true);
    IF NOT r.admitted THEN RAISE EXCEPTION 'Developer limit did not expire after fifteen minutes'; END IF;
    RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='developer_checks_rollback';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
  END;
  marker:='regression-'||gen_random_uuid()::text;
  BEGIN
    FOR i IN 1..5 LOOP
      SELECT * INTO r FROM public.reserve_test_password_login(marker,'regression.invalid',true);
      IF NOT r.admitted THEN RAISE EXCEPTION 'Password limit locked before five attempts'; END IF;
      UPDATE public.preview_test_login_attempts SET outcome='failed' WHERE id=r.attempt_id;
    END LOOP;
    SELECT * INTO r FROM public.reserve_test_password_login(marker,'regression.invalid',true);
    IF r.admitted THEN RAISE EXCEPTION 'Password limit admitted sixth attempt'; END IF;
    UPDATE public.preview_test_login_attempts SET created_at=now()-interval '11 minutes' WHERE login_key=marker;
    SELECT * INTO r FROM public.reserve_test_password_login(marker,'regression.invalid',true);
    IF NOT r.admitted THEN RAISE EXCEPTION 'Password limit did not expire after ten minutes'; END IF;
    SELECT * INTO r FROM public.reserve_test_password_login(marker||'-other','regression.invalid',true);
    IF NOT r.admitted THEN RAISE EXCEPTION 'Password limit leaked into another username'; END IF;
    RAISE EXCEPTION USING ERRCODE='ZX002',MESSAGE='password_checks_rollback';
  EXCEPTION WHEN SQLSTATE 'ZX002' THEN NULL;
  END;
  IF has_function_privilege('anon','public.reserve_dev_login(text,boolean)','EXECUTE') OR has_function_privilege('authenticated','public.reserve_test_password_login(text,text,boolean)','EXECUTE') THEN RAISE EXCEPTION 'Private attempt reservations are exposed'; END IF;
END $$;