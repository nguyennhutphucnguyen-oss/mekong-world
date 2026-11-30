CREATE TABLE public.place_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  place_id uuid NOT NULL REFERENCES public.places(id),
  country_code text NOT NULL DEFAULT '',
  locality text NOT NULL DEFAULT '',
  distance_m integer NOT NULL,
  accuracy_m integer NOT NULL,
  status text NOT NULL CHECK (status IN ('verified','flagged','revoked')),
  signals text[] NOT NULL DEFAULT '{}',
  review_note text NOT NULL DEFAULT '',
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, place_id)
);
CREATE TABLE public.checkin_attempts (
  nonce uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  place_id uuid,
  outcome text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX checkin_attempts_user_idx ON public.checkin_attempts(user_id, created_at DESC);
CREATE TABLE public.checkin_appeals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checkin_id uuid NOT NULL REFERENCES public.place_checkins(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (length(reason) BETWEEN 10 AND 1000),
  resolved boolean NOT NULL DEFAULT false,
  resolution text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.place_checkins, public.checkin_appeals TO authenticated;
GRANT ALL ON public.place_checkins, public.checkin_attempts, public.checkin_appeals TO service_role;
ALTER TABLE public.place_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkin_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkin_appeals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner or founder reads check-ins" ON public.place_checkins FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_founder()));
CREATE POLICY "Owner or founder reads check-in appeals" ON public.checkin_appeals FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_founder()));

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
      THEN sig := sig || 'implausible_travel'; END IF;
  END IF;
  IF (SELECT count(*) FROM checkin_attempts WHERE user_id=uid AND created_at > now()-interval '10 minutes') > 30 THEN sig := sig || 'rapid_attempts'; END IF;
  IF (SELECT count(*) FROM place_checkins WHERE user_id=uid AND created_at > now()-interval '1 hour') >= 15 THEN sig := sig || 'burst'; END IF;
  IF _accuracy = 0 THEN sig := sig || 'unrealistic_accuracy'; END IF;
  st := CASE WHEN cardinality(sig) > 0 THEN 'flagged' ELSE 'verified' END;
  INSERT INTO place_checkins(user_id, place_id, country_code, locality, distance_m, accuracy_m, status, signals)
    VALUES (uid, _place, coalesce(p.country_code,''), coalesce(p.loc,''), round(d), round(_accuracy), st, sig);
  UPDATE checkin_attempts SET outcome=st WHERE nonce=_nonce;
  RETURN jsonb_build_object('result', st, 'count', (SELECT count(*) FROM place_checkins WHERE user_id=uid AND status='verified'));
END $$;

CREATE OR REPLACE FUNCTION public.review_place_checkin(_id uuid, _status text, _note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_founder() THEN RAISE EXCEPTION 'Founder permission required'; END IF;
  IF _status NOT IN ('verified','revoked') THEN RAISE EXCEPTION 'Invalid status'; END IF;
  UPDATE place_checkins SET status=_status, review_note=left(coalesce(_note,''),1000), reviewed_by=auth.uid(), reviewed_at=now() WHERE id=_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Check-in not found'; END IF;
  UPDATE checkin_appeals SET resolved=true, resolution=_status WHERE checkin_id=_id AND NOT resolved;
  INSERT INTO admin_audit_logs(actor_id, action, entity_type, entity_id, details)
    VALUES (auth.uid(), 'checkin_'||_status, 'place_checkin', _id, jsonb_build_object('note', left(coalesce(_note,''),1000)));
END $$;

CREATE OR REPLACE FUNCTION public.appeal_place_checkin(_id uuid, _reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF NOT EXISTS (SELECT 1 FROM place_checkins WHERE id=_id AND user_id=auth.uid() AND status IN ('flagged','revoked')) THEN RAISE EXCEPTION 'Only held or revoked check-ins can be appealed'; END IF;
  IF EXISTS (SELECT 1 FROM checkin_appeals WHERE checkin_id=_id AND NOT resolved) THEN RAISE EXCEPTION 'An appeal is already open'; END IF;
  INSERT INTO checkin_appeals(checkin_id, user_id, reason) VALUES (_id, auth.uid(), trim(_reason));
END $$;

CREATE OR REPLACE FUNCTION public.my_reward_visibility()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT NOT public.account_reward_excluded(auth.uid())
$$;

REVOKE EXECUTE ON FUNCTION public.record_place_checkin(uuid,double precision,double precision,double precision,timestamptz,uuid), public.review_place_checkin(uuid,text,text), public.appeal_place_checkin(uuid,text), public.my_reward_visibility() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.record_place_checkin(uuid,double precision,double precision,double precision,timestamptz,uuid), public.review_place_checkin(uuid,text,text), public.appeal_place_checkin(uuid,text), public.my_reward_visibility() TO authenticated, service_role;