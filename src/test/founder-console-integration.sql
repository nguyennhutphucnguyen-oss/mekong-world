-- Run via run_sql; raises RESULT so everything rolls back. Expect denied=t visible_rows_as_member=0 daily_rows=1.
DO $t$ DECLARE n int; denied boolean := false; BEGIN
  PERFORM set_config('request.jwt.claims','{"sub":"c8064cdb-a85f-4309-b522-bb9802a925f9","role":"authenticated"}',true);
  PERFORM set_config('role','authenticated',true);
  PERFORM public.account_active_touch(); PERFORM public.account_active_touch();
  BEGIN PERFORM public.founder_analytics_overview(7); EXCEPTION WHEN insufficient_privilege THEN denied := true; END;
  SELECT count(*) INTO n FROM public.app_events;
  PERFORM set_config('role','postgres',true);
  RAISE EXCEPTION 'RESULT denied=% visible_rows_as_member=% daily_rows=%', denied, n, (SELECT count(*) FROM public.app_events WHERE user_id='c8064cdb-a85f-4309-b522-bb9802a925f9' AND type='daily_active' AND day=current_date);
END $t$;
