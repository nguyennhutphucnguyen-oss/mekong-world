INSERT INTO public.place_categories (slug, name, name_vi, active, sort_order)
SELECT 'flight-agents', 'Flight Ticket Agents', 'Đại lý vé máy bay', true, 12
WHERE NOT EXISTS (SELECT 1 FROM public.place_categories WHERE slug = 'flight-agents');

CREATE TABLE public.flight_agent_profiles (
  place_id uuid PRIMARY KEY REFERENCES public.places(id) ON DELETE CASCADE,
  departure_countries text[] NOT NULL DEFAULT '{}',
  destinations text[] NOT NULL DEFAULT '{}',
  airlines text[] NOT NULL DEFAULT '{}',
  accepts_pi boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT flight_agent_departures_iso CHECK (array_to_string(departure_countries, ',') ~ '^([A-Z]{2}(,[A-Z]{2})*)?$'),
  CONSTRAINT flight_agent_destinations_iso CHECK (array_to_string(destinations, ',') ~ '^([A-Z]{2}(,[A-Z]{2})*)?$'),
  CONSTRAINT flight_agent_sizes CHECK (cardinality(airlines) <= 10 AND cardinality(departure_countries) <= 250 AND cardinality(destinations) <= 250)
);
GRANT SELECT ON public.flight_agent_profiles TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.flight_agent_profiles TO authenticated;
GRANT ALL ON public.flight_agent_profiles TO service_role;
ALTER TABLE public.flight_agent_profiles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.owns_verified_place(_place uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.places p WHERE p.id = _place AND p.owner_id = auth.uid() AND p.verified AND p.deleted_at IS NULL)
$$;
REVOKE EXECUTE ON FUNCTION public.owns_verified_place(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.owns_verified_place(uuid) TO authenticated, service_role;

CREATE POLICY "Published agents are public; owners and founder see their own" ON public.flight_agent_profiles FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.places p WHERE p.id = place_id AND p.is_published AND p.verified AND p.deleted_at IS NULL) OR ((select auth.uid()) IS NOT NULL AND ((select public.owns_verified_place(place_id)) OR (select public.is_founder()))));
CREATE POLICY "Verified owners or founder insert agent profile" ON public.flight_agent_profiles FOR INSERT TO authenticated
WITH CHECK ((select public.account_is_active()) AND ((select public.owns_verified_place(place_id)) OR (select public.is_founder())));
CREATE POLICY "Verified owners or founder update agent profile" ON public.flight_agent_profiles FOR UPDATE TO authenticated
USING ((select public.owns_verified_place(place_id)) OR (select public.is_founder()))
WITH CHECK ((select public.account_is_active()) AND ((select public.owns_verified_place(place_id)) OR (select public.is_founder())));
CREATE POLICY "Verified owners or founder delete agent profile" ON public.flight_agent_profiles FOR DELETE TO authenticated
USING ((select public.owns_verified_place(place_id)) OR (select public.is_founder()));

CREATE TABLE public.flight_quote_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  agent_place_id uuid NOT NULL REFERENCES public.places(id) ON DELETE CASCADE,
  origin text NOT NULL CHECK (origin ~ '^[A-Z]{2}$'),
  destination text NOT NULL CHECK (destination ~ '^[A-Z]{2}$'),
  start_date date NOT NULL,
  end_date date NOT NULL,
  travelers integer NOT NULL CHECK (travelers BETWEEN 1 AND 20),
  flight_option text NOT NULL DEFAULT '' CHECK (char_length(flight_option) <= 300),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','quoted','accepted','declined','expired')),
  quote_pi numeric CHECK (quote_pi IS NULL OR quote_pi > 0),
  quote_fiat numeric CHECK (quote_fiat IS NULL OR quote_fiat > 0),
  quote_fiat_currency text CHECK (quote_fiat_currency IS NULL OR quote_fiat_currency ~ '^[A-Z]{3}$'),
  valid_until timestamptz,
  agent_note text CHECK (agent_note IS NULL OR char_length(agent_note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);
CREATE INDEX flight_quote_requests_user_idx ON public.flight_quote_requests (user_id, created_at DESC);
CREATE INDEX flight_quote_requests_agent_idx ON public.flight_quote_requests (agent_place_id, created_at DESC);
GRANT SELECT ON public.flight_quote_requests TO authenticated;
GRANT ALL ON public.flight_quote_requests TO service_role;
ALTER TABLE public.flight_quote_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers, addressed agents and founder read quote requests" ON public.flight_quote_requests FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR public.owns_verified_place(agent_place_id) OR (select public.is_founder()));

CREATE OR REPLACE FUNCTION public.request_flight_quote(_agent uuid, _origin text, _destination text, _start date, _end date, _travelers integer, _option text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.account_is_active() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.flight_agent_profiles a JOIN public.places p ON p.id = a.place_id
    WHERE a.place_id = _agent AND a.accepts_pi AND p.is_published AND p.verified AND p.deleted_at IS NULL AND p.owner_id IS DISTINCT FROM auth.uid()
      AND _origin = ANY(a.departure_countries) AND ('WW' = ANY(a.destinations) OR _destination = ANY(a.destinations))) THEN
    RAISE EXCEPTION 'This agent does not serve this route';
  END IF;
  IF (SELECT count(*) FROM public.flight_quote_requests WHERE user_id = auth.uid() AND created_at > now() - interval '1 day') >= 20 THEN RAISE EXCEPTION 'Too many quote requests today'; END IF;
  INSERT INTO public.flight_quote_requests (user_id, agent_place_id, origin, destination, start_date, end_date, travelers, flight_option)
  VALUES (auth.uid(), _agent, _origin, _destination, _start, _end, _travelers, left(coalesce(_option, ''), 300)) RETURNING id INTO _id;
  RETURN _id;
END $$;

CREATE OR REPLACE FUNCTION public.reply_flight_quote(_id uuid, _pi numeric, _fiat numeric, _currency text, _valid_until timestamptz, _note text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.account_is_active() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF _pi IS NULL OR _pi <= 0 OR _valid_until IS NULL OR _valid_until <= now() OR _valid_until > now() + interval '60 days' THEN RAISE EXCEPTION 'Invalid quote'; END IF;
  UPDATE public.flight_quote_requests r SET status = 'quoted', quote_pi = _pi, quote_fiat = _fiat, quote_fiat_currency = CASE WHEN _fiat IS NULL THEN NULL ELSE _currency END,
    valid_until = _valid_until, agent_note = left(_note, 500), updated_at = now()
  WHERE r.id = _id AND r.status IN ('requested','quoted') AND public.owns_verified_place(r.agent_place_id);
  RETURN FOUND;
END $$;

CREATE OR REPLACE FUNCTION public.respond_flight_quote(_id uuid, _accept boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.account_is_active() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  UPDATE public.flight_quote_requests SET status = CASE WHEN valid_until < now() THEN 'expired' WHEN _accept THEN 'accepted' ELSE 'declined' END, updated_at = now()
  WHERE id = _id AND user_id = auth.uid() AND status = 'quoted';
  RETURN FOUND;
END $$;

REVOKE EXECUTE ON FUNCTION public.request_flight_quote(uuid, text, text, date, date, integer, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.reply_flight_quote(uuid, numeric, numeric, text, timestamptz, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.respond_flight_quote(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.request_flight_quote(uuid, text, text, date, date, integer, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reply_flight_quote(uuid, numeric, numeric, text, timestamptz, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.respond_flight_quote(uuid, boolean) TO authenticated, service_role;