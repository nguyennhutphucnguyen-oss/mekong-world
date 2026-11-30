CREATE OR REPLACE FUNCTION public.record_place_checkin(_place uuid, _lat double precision, _lng double precision, _accuracy double precision, _captured_at timestamptz, _nonce uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); p record; d double precision; allowed double precision; prev record;
  sig text[] := '{}'; st text; hrs double precision; existing record;
BEGIN
  IF uid IS NULL OR NOT public.account_is_active() THEN RAISE EXCEPTION 'Sign in with an active account'; END IF;
  BEGIN
    INSERT INTO checkin_attempts(nonce, user_id, place_id) VALUES (_nonce, uid, _place);
  EXCEPTION WHEN unique_violation THEN RETURN jsonb_build_object('result','replay'); END;
  IF _captured_at < now() - interval '90 seconds' OR _captured_at > now() + interval '15 seconds' THEN
    UPDATE checkin_attempts SET outcome='stale' WHERE nonce=_nonce; RETURN jsonb_build_object('result','stale'); END IF;
  IF _accuracy IS NULL OR _accuracy > 150 OR _accuracy < 0 THEN
    UPDATE checkin_attempts SET outcome='inaccurate' WHERE nonce=_nonce; RETURN jsonb_build_object('result','inaccurate'); END IF;
  SELECT id, latitude, longitude, country_code, coalesce(nullif(locality,''), city) loc INTO p FROM places
    WHERE id=_place AND is_published AND deleted_at IS NULL AND latitude IS NOT NULL AND longitude IS NOT NULL;
  IF NOT FOUND THEN UPDATE checkin_attempts SET outcome='unavailable' WHERE nonce=_nonce; RETURN jsonb_build_object('result','unavailable'); END IF;
  d := 6371000 * 2 * asin(sqrt(power(sin(radians(p.latitude-_lat)/2),2) + cos(radians(_lat))*cos(radians(p.latitude))*power(sin(radians(p.longitude-_lng)/2),2)));
  allowed := least(250, 100 + _accuracy);
  IF d > allowed THEN UPDATE checkin_attempts SET outcome='too_far' WHERE nonce=_nonce;
    RETURN jsonb_build_object('result','too_far','distance',round(d)); END IF;
  SELECT * INTO existing FROM place_checkins WHERE user_id=uid AND place_id=_place;
  IF FOUND THEN UPDATE checkin_attempts SET outcome='duplicate' WHERE nonce=_nonce;
    RETURN jsonb_build_object('result','already','status',existing.status); END IF;
  SELECT c.created_at, pl.latitude, pl.longitude INTO prev FROM place_checkins c JOIN places pl ON pl.id=c.place_id
    WHERE c.user_id=uid AND c.status<>'revoked' ORDER BY c.created_at DESC LIMIT 1;
  IF FOUND AND prev.latitude IS NOT NULL THEN
    hrs := greatest(extract(epoch FROM now()-prev.created_at)/3600, 1.0/3600);
    IF (6371 * 2 * asin(sqrt(power(sin(radians(p.latitude-prev.latitude)/2),2) + cos(radians(prev.latitude))*cos(radians(p.latitude))*power(sin(radians(p.longitude-prev.longitude)/2),2)))) / hrs > 900
      THEN sig := array_append(sig, 'implausible_travel'); END IF;
  END IF;
  IF (SELECT count(*) FROM checkin_attempts WHERE user_id=uid AND created_at > now()-interval '10 minutes') > 30 THEN sig := array_append(sig, 'rapid_attempts'); END IF;
  IF (SELECT count(*) FROM place_checkins WHERE user_id=uid AND created_at > now()-interval '1 hour') >= 15 THEN sig := array_append(sig, 'burst'); END IF;
  IF _accuracy = 0 THEN sig := array_append(sig, 'unrealistic_accuracy'); END IF;
  st := CASE WHEN cardinality(sig) > 0 THEN 'flagged' ELSE 'verified' END;
  INSERT INTO place_checkins(user_id, place_id, country_code, locality, distance_m, accuracy_m, status, signals)
    VALUES (uid, _place, coalesce(p.country_code,''), coalesce(p.loc,''), round(d), round(_accuracy), st, sig);
  UPDATE checkin_attempts SET outcome=st WHERE nonce=_nonce;
  RETURN jsonb_build_object('result', st, 'count', (SELECT count(*) FROM place_checkins WHERE user_id=uid AND status='verified'));
END $$;
CREATE INDEX IF NOT EXISTS checkin_appeals_checkin_idx ON public.checkin_appeals(checkin_id);
CREATE INDEX IF NOT EXISTS checkin_appeals_user_idx ON public.checkin_appeals(user_id);
CREATE INDEX IF NOT EXISTS place_checkins_place_idx ON public.place_checkins(place_id);
CREATE INDEX IF NOT EXISTS place_checkins_status_idx ON public.place_checkins(status, created_at DESC);