DO $m$ DECLARE d text; BEGIN
d := pg_get_functiondef('public.get_business_insight(uuid,integer)'::regprocedure);
IF position('_days NOT IN(7,30,90)' IN d) = 0 THEN RAISE EXCEPTION 'unexpected definition'; END IF;
EXECUTE replace(d, '_days NOT IN(7,30,90)', '_days NOT IN(1,2,7,14,30,60,90)');
END $m$;