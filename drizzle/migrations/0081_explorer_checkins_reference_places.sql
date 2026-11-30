CREATE TABLE public.checkin_backup_20261130 AS
  SELECT 'place_checkins'::text src, to_jsonb(c) rec, now() backed_up_at FROM public.place_checkins c
  UNION ALL SELECT 'checkin_appeals', to_jsonb(ap), now() FROM public.checkin_appeals ap;
GRANT ALL ON public.checkin_backup_20261130 TO service_role;
ALTER TABLE public.checkin_backup_20261130 ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.reference_places (
  id text PRIMARY KEY CHECK (id ~ '^(wd:Q[0-9]+|osm:[nwr][0-9]+)$'),
  source text NOT NULL CHECK (source IN ('wikidata','openstreetmap')),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 200),
  name_en text NOT NULL DEFAULT '', kind text NOT NULL DEFAULT 'attraction',
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  country_code text NOT NULL DEFAULT '', locality text NOT NULL DEFAULT '', wikidata text NOT NULL DEFAULT '',
  source_url text NOT NULL, license text NOT NULL, active boolean NOT NULL DEFAULT true,
  verified_at timestamptz NOT NULL DEFAULT now(),
  canonical_ref text REFERENCES public.reference_places(id),
  CHECK (canonical_ref IS NULL OR canonical_ref <> id)
);
CREATE UNIQUE INDEX reference_places_wikidata_osm ON public.reference_places(wikidata) WHERE wikidata <> '' AND source = 'openstreetmap' AND canonical_ref IS NULL;
CREATE INDEX ON public.reference_places(latitude, longitude);
CREATE INDEX ON public.reference_places(canonical_ref);
GRANT SELECT ON public.reference_places TO anon, authenticated;
GRANT ALL ON public.reference_places TO service_role;
ALTER TABLE public.reference_places ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads active reference places" ON public.reference_places FOR SELECT TO anon, authenticated USING (active);
ALTER TABLE public.checkin_attempts ADD COLUMN reference_id text;
ALTER TABLE public.places ADD COLUMN reference_id text REFERENCES public.reference_places(id);
CREATE UNIQUE INDEX places_reference_unique ON public.places(reference_id) WHERE reference_id IS NOT NULL AND deleted_at IS NULL;
CREATE TABLE public.explorer_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  place_id uuid REFERENCES public.places(id),
  reference_id text REFERENCES public.reference_places(id),
  canonical_key text NOT NULL,
  country_code text NOT NULL DEFAULT '', locality text NOT NULL DEFAULT '',
  distance_m integer NOT NULL, accuracy_m integer NOT NULL,
  status text NOT NULL CHECK (status IN ('verified','flagged','revoked')),
  signals text[] NOT NULL DEFAULT '{}', review_note text NOT NULL DEFAULT '',
  reviewed_by uuid, reviewed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (place_id IS NOT NULL OR reference_id IS NOT NULL),
  UNIQUE (user_id, canonical_key)
);
CREATE INDEX ON public.explorer_checkins(place_id); CREATE INDEX ON public.explorer_checkins(reference_id);
CREATE INDEX ON public.explorer_checkins(status, created_at DESC);
CREATE TABLE public.explorer_checkin_appeals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checkin_id uuid NOT NULL REFERENCES public.explorer_checkins(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (length(reason) BETWEEN 10 AND 1000),
  resolved boolean NOT NULL DEFAULT false, resolution text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX explorer_one_open_appeal ON public.explorer_checkin_appeals(checkin_id) WHERE NOT resolved;
CREATE INDEX ON public.explorer_checkin_appeals(checkin_id);
CREATE INDEX ON public.explorer_checkin_appeals(user_id);
GRANT SELECT ON public.explorer_checkins, public.explorer_checkin_appeals TO authenticated;
GRANT ALL ON public.explorer_checkins, public.explorer_checkin_appeals TO service_role;
ALTER TABLE public.explorer_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.explorer_checkin_appeals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner or founder reads explorer check-ins" ON public.explorer_checkins FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.is_founder()));
CREATE POLICY "Owner or founder reads explorer appeals" ON public.explorer_checkin_appeals FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.is_founder()));
INSERT INTO public.explorer_checkins(id,user_id,place_id,canonical_key,country_code,locality,distance_m,accuracy_m,status,signals,review_note,reviewed_by,reviewed_at,created_at)
  SELECT id,user_id,place_id,'place:'||place_id,country_code,locality,distance_m,accuracy_m,status,signals,review_note,reviewed_by,reviewed_at,created_at FROM public.place_checkins;
INSERT INTO public.explorer_checkin_appeals SELECT * FROM public.checkin_appeals;
COMMENT ON TABLE public.place_checkins IS 'DEPRECATED: replaced by explorer_checkins';
COMMENT ON TABLE public.checkin_appeals IS 'DEPRECATED: replaced by explorer_checkin_appeals';
CREATE OR REPLACE FUNCTION public.reference_canonical_id(_ref text) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(r.canonical_ref, r.id) FROM reference_places r WHERE r.id=_ref
$$;
CREATE OR REPLACE FUNCTION public.place_canonical_key(_place uuid) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce('ref:'||public.reference_canonical_id(p.reference_id),
    (SELECT 'ref:'||coalesce(r.canonical_ref, r.id) FROM reference_places r WHERE r.active AND p.latitude IS NOT NULL
       AND abs(r.latitude-p.latitude) < 0.001 AND abs(r.longitude-p.longitude) < 0.001
       AND public.normalize_place_name(r.name) IN (public.normalize_place_name(p.name), public.normalize_place_name(p.name_vi))
       ORDER BY r.id LIMIT 1),
    'place:'||p.id) FROM places p WHERE p.id=_place
$$;
CREATE OR REPLACE FUNCTION public.record_explorer_checkin(_place uuid, _ref text, _lat double precision, _lng double precision, _accuracy double precision, _captured_at timestamptz, _nonce uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); t record; d double precision; prev record; k text;
  sig text[] := '{}'; st text; hrs double precision; existing record;
BEGIN
  IF uid IS NULL OR NOT public.account_is_active() THEN RAISE EXCEPTION 'Sign in with an active account'; END IF;
  IF (_place IS NULL) = (_ref IS NULL) THEN RAISE EXCEPTION 'Choose one place'; END IF;
  IF _lat IS NULL OR _lng IS NULL OR _lat NOT BETWEEN -90 AND 90 OR _lng NOT BETWEEN -180 AND 180 OR _nonce IS NULL THEN RAISE EXCEPTION 'Invalid location'; END IF;
  BEGIN INSERT INTO checkin_attempts(nonce, user_id, place_id, reference_id) VALUES (_nonce, uid, _place, _ref);
  EXCEPTION WHEN unique_violation THEN RETURN jsonb_build_object('result','replay'); END;
  IF _captured_at IS NULL OR _captured_at < now() - interval '90 seconds' OR _captured_at > now() + interval '15 seconds' THEN
    UPDATE checkin_attempts SET outcome='stale' WHERE nonce=_nonce; RETURN jsonb_build_object('result','stale'); END IF;
  IF _accuracy IS NULL OR _accuracy > 150 OR _accuracy < 0 THEN
    UPDATE checkin_attempts SET outcome='inaccurate' WHERE nonce=_nonce; RETURN jsonb_build_object('result','inaccurate'); END IF;
  IF _place IS NOT NULL THEN
    SELECT latitude, longitude, country_code, coalesce(nullif(locality,''), city) loc INTO t FROM places
      WHERE id=_place AND is_published AND NOT is_demo AND deleted_at IS NULL AND latitude IS NOT NULL AND longitude IS NOT NULL;
    k := public.place_canonical_key(_place);
  ELSE
    SELECT latitude, longitude, country_code, locality loc INTO t FROM reference_places WHERE id=_ref AND active;
    k := 'ref:'||public.reference_canonical_id(_ref);
  END IF;
  IF NOT FOUND THEN UPDATE checkin_attempts SET outcome='unavailable' WHERE nonce=_nonce; RETURN jsonb_build_object('result','unavailable'); END IF;
  d := 6371000 * 2 * asin(sqrt(power(sin(radians(t.latitude-_lat)/2),2) + cos(radians(_lat))*cos(radians(t.latitude))*power(sin(radians(t.longitude-_lng)/2),2)));
  IF d > least(250, 100 + _accuracy) THEN UPDATE checkin_attempts SET outcome='too_far' WHERE nonce=_nonce;
    RETURN jsonb_build_object('result','too_far','distance',round(d)); END IF;
  SELECT status INTO existing FROM explorer_checkins WHERE user_id=uid AND canonical_key=k;
  IF FOUND THEN UPDATE checkin_attempts SET outcome='duplicate' WHERE nonce=_nonce; RETURN jsonb_build_object('result','already','status',existing.status); END IF;
  SELECT c.created_at, coalesce(pl.latitude, rp.latitude) latitude, coalesce(pl.longitude, rp.longitude) longitude INTO prev
    FROM explorer_checkins c LEFT JOIN places pl ON pl.id=c.place_id LEFT JOIN reference_places rp ON rp.id=c.reference_id
    WHERE c.user_id=uid AND c.status<>'revoked' ORDER BY c.created_at DESC LIMIT 1;
  IF FOUND AND prev.latitude IS NOT NULL THEN
    hrs := greatest(extract(epoch FROM now()-prev.created_at)/3600, 1.0/3600);
    IF (6371 * 2 * asin(sqrt(power(sin(radians(t.latitude-prev.latitude)/2),2) + cos(radians(prev.latitude))*cos(radians(t.latitude))*power(sin(radians(t.longitude-prev.longitude)/2),2)))) / hrs > 900
      THEN sig := array_append(sig, 'implausible_travel'); END IF;
  END IF;
  IF (SELECT count(*) FROM checkin_attempts WHERE user_id=uid AND created_at > now()-interval '10 minutes') > 30 THEN sig := array_append(sig, 'rapid_attempts'); END IF;
  IF (SELECT count(*) FROM explorer_checkins WHERE user_id=uid AND created_at > now()-interval '1 hour') >= 15 THEN sig := array_append(sig, 'burst'); END IF;
  IF _accuracy = 0 THEN sig := array_append(sig, 'unrealistic_accuracy'); END IF;
  st := CASE WHEN cardinality(sig) > 0 THEN 'flagged' ELSE 'verified' END;
  BEGIN
    INSERT INTO explorer_checkins(user_id, place_id, reference_id, canonical_key, country_code, locality, distance_m, accuracy_m, status, signals)
      VALUES (uid, _place, _ref, k, coalesce(t.country_code,''), coalesce(t.loc,''), round(d), round(_accuracy), st, sig);
  EXCEPTION WHEN unique_violation THEN UPDATE checkin_attempts SET outcome='duplicate' WHERE nonce=_nonce; RETURN jsonb_build_object('result','already'); END;
  UPDATE checkin_attempts SET outcome=st WHERE nonce=_nonce;
  RETURN jsonb_build_object('result', st, 'count', (SELECT count(*) FROM explorer_checkins WHERE user_id=uid AND status='verified'));
END $$;
CREATE OR REPLACE FUNCTION public.remerge_checkin_identities(_ids uuid[]) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; g record; keep uuid;
BEGIN
  FOR r IN SELECT c.id, c.user_id, c.canonical_key old_key,
      CASE WHEN c.place_id IS NOT NULL THEN public.place_canonical_key(c.place_id) ELSE 'ref:'||public.reference_canonical_id(c.reference_id) END new_key
    FROM explorer_checkins c WHERE c.id = ANY(_ids) AND c.canonical_key NOT LIKE 'merged:%' FOR UPDATE LOOP
    IF r.new_key = r.old_key OR (SELECT canonical_key FROM explorer_checkins WHERE id=r.id) LIKE 'merged:%' THEN CONTINUE; END IF;
    SELECT id INTO keep FROM explorer_checkins WHERE user_id=r.user_id AND (id=r.id OR canonical_key=r.new_key)
      ORDER BY CASE status WHEN 'verified' THEN 0 WHEN 'flagged' THEN 1 ELSE 2 END, created_at, id LIMIT 1 FOR UPDATE;
    FOR g IN SELECT id, status FROM explorer_checkins WHERE user_id=r.user_id AND (id=r.id OR canonical_key=r.new_key) AND id<>keep LOOP
      UPDATE explorer_checkins SET canonical_key='merged:'||id, status='revoked', signals=array_append(signals,'merged_duplicate'),
        review_note='Same place as check-in '||keep WHERE id=g.id;
      INSERT INTO admin_audit_logs(actor_id, action, entity_type, entity_id, details)
        VALUES (auth.uid(),'checkin_identity_merged','explorer_checkin',g.id,jsonb_build_object('kept',keep,'previous_status',g.status,'key',r.new_key));
    END LOOP;
    UPDATE explorer_checkins SET canonical_key=r.new_key WHERE id=keep;
  END LOOP;
END $$;
CREATE OR REPLACE FUNCTION public.places_remerge_checkins() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.remerge_checkin_identities(ARRAY(SELECT id FROM explorer_checkins WHERE place_id=NEW.id));
  RETURN NEW;
END $$;
CREATE TRIGGER places_merge_checkin_identity AFTER UPDATE OF reference_id ON public.places
  FOR EACH ROW WHEN (NEW.reference_id IS DISTINCT FROM OLD.reference_id) EXECUTE FUNCTION public.places_remerge_checkins();
CREATE OR REPLACE FUNCTION public.references_remerge_checkins() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.remerge_checkin_identities(ARRAY(
    SELECT c.id FROM explorer_checkins c LEFT JOIN places p ON p.id=c.place_id
    WHERE c.reference_id IN (NEW.id, NEW.canonical_ref, OLD.canonical_ref) OR p.reference_id IN (NEW.id, NEW.canonical_ref, OLD.canonical_ref)));
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.guard_reference_canonical() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.canonical_ref IS NOT NULL AND (EXISTS (SELECT 1 FROM reference_places WHERE id=NEW.canonical_ref AND canonical_ref IS NOT NULL)
     OR EXISTS (SELECT 1 FROM reference_places WHERE canonical_ref=NEW.id)) THEN RAISE EXCEPTION 'Canonical reference must be a root record'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER reference_places_canonical_guard BEFORE INSERT OR UPDATE OF canonical_ref ON public.reference_places FOR EACH ROW EXECUTE FUNCTION public.guard_reference_canonical();
CREATE TRIGGER reference_places_merge_checkin_identity AFTER UPDATE OF canonical_ref ON public.reference_places
  FOR EACH ROW WHEN (NEW.canonical_ref IS DISTINCT FROM OLD.canonical_ref) EXECUTE FUNCTION public.references_remerge_checkins();
CREATE OR REPLACE FUNCTION public.link_place_reference(_place uuid, _ref text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_founder() THEN RAISE EXCEPTION 'Founder permission required'; END IF;
  UPDATE places SET reference_id=_ref WHERE id=_place AND deleted_at IS NULL;
  INSERT INTO admin_audit_logs(actor_id, action, entity_type, entity_id, details) VALUES (auth.uid(),'place_reference_linked','place',_place,jsonb_build_object('reference',_ref));
END $$;
CREATE OR REPLACE FUNCTION public.review_explorer_checkin(_id uuid, _status text, _note text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_founder() THEN RAISE EXCEPTION 'Founder permission required'; END IF;
  IF _status NOT IN ('verified','revoked') THEN RAISE EXCEPTION 'Invalid status'; END IF;
  UPDATE explorer_checkins SET status=_status, review_note=left(coalesce(_note,''),1000), reviewed_by=auth.uid(), reviewed_at=now()
    WHERE id=_id AND canonical_key NOT LIKE 'merged:%';
  IF NOT FOUND THEN RAISE EXCEPTION 'Check-in not found'; END IF;
  UPDATE explorer_checkin_appeals SET resolved=true, resolution=_status WHERE checkin_id=_id AND NOT resolved;
  INSERT INTO admin_audit_logs(actor_id, action, entity_type, entity_id, details) VALUES (auth.uid(),'checkin_'||_status,'explorer_checkin',_id,jsonb_build_object('note',left(coalesce(_note,''),1000)));
END $$;
CREATE OR REPLACE FUNCTION public.appeal_explorer_checkin(_id uuid, _reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF NOT EXISTS (SELECT 1 FROM explorer_checkins WHERE id=_id AND user_id=auth.uid() AND status IN ('flagged','revoked') AND canonical_key NOT LIKE 'merged:%') THEN RAISE EXCEPTION 'Only held or revoked check-ins can be appealed'; END IF;
  INSERT INTO explorer_checkin_appeals(checkin_id, user_id, reason) VALUES (_id, auth.uid(), trim(_reason));
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'An appeal is already open';
END $$;
REVOKE EXECUTE ON FUNCTION public.place_canonical_key(uuid), public.record_explorer_checkin(uuid,text,double precision,double precision,double precision,timestamptz,uuid), public.link_place_reference(uuid,text), public.review_explorer_checkin(uuid,text,text), public.appeal_explorer_checkin(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.record_explorer_checkin(uuid,text,double precision,double precision,double precision,timestamptz,uuid), public.link_place_reference(uuid,text), public.review_explorer_checkin(uuid,text,text), public.appeal_explorer_checkin(uuid,text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.place_canonical_key(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.block_legacy_checkin_writes() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Legacy check-ins are retired; use explorer check-ins'; END $$;
CREATE TRIGGER place_checkins_read_only BEFORE INSERT OR UPDATE ON public.place_checkins FOR EACH ROW EXECUTE FUNCTION public.block_legacy_checkin_writes();
CREATE TRIGGER checkin_appeals_read_only BEFORE INSERT OR UPDATE ON public.checkin_appeals FOR EACH ROW EXECUTE FUNCTION public.block_legacy_checkin_writes();
REVOKE EXECUTE ON FUNCTION public.record_place_checkin(uuid,double precision,double precision,double precision,timestamptz,uuid), public.review_place_checkin(uuid,text,text), public.appeal_place_checkin(uuid,text) FROM authenticated, anon, public;
REVOKE EXECUTE ON FUNCTION public.reference_canonical_id(text), public.remerge_checkin_identities(uuid[]), public.places_remerge_checkins(), public.references_remerge_checkins(), public.block_legacy_checkin_writes(), public.guard_reference_canonical() FROM public, anon, authenticated;
COMMENT ON FUNCTION public.record_place_checkin(uuid,double precision,double precision,double precision,timestamptz,uuid) IS 'DEPRECATED: replaced by record_explorer_checkin';
REVOKE ALL ON public.explorer_checkins, public.explorer_checkin_appeals, public.checkin_backup_20261130 FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.explorer_checkins, public.explorer_checkin_appeals, public.reference_places FROM authenticated;
REVOKE ALL ON public.checkin_backup_20261130 FROM authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.reference_places FROM anon;