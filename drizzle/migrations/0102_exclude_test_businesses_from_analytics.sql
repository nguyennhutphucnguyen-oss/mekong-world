DO $$ DECLARE f text; d text; BEGIN
FOREACH f IN ARRAY ARRAY['founder_analytics_business()','founder_analytics_overview(integer)'] LOOP
  d := pg_get_functiondef(('public.'||f)::regprocedure);
  d := replace(replace(d,'NOT p.is_demo','NOT p.is_demo AND NOT p.is_test'),'AND NOT is_demo','AND NOT is_demo AND NOT is_test');
  EXECUTE d;
END LOOP; END $$;
DO $$ DECLARE d text; BEGIN
  d := pg_get_functiondef('public.founder_analytics_content(integer)'::regprocedure);
  d := replace(d,'LEFT JOIN places pl ON pl.id = c.place_id','LEFT JOIN places pl ON pl.id = c.place_id AND NOT pl.is_test');
  EXECUTE d;
END $$;