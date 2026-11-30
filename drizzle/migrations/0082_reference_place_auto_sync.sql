CREATE TABLE public.reference_sync_cells (cell text PRIMARY KEY, checked_at timestamptz, expires_at timestamptz, lease_until timestamptz, wikidata_rows integer NOT NULL DEFAULT 0, osm_rows integer NOT NULL DEFAULT 0, status text NOT NULL DEFAULT 'pending');
CREATE TABLE public.reference_sync_providers (id text PRIMARY KEY CHECK (id IN ('wikidata','overpass')), last_request_at timestamptz, request_day date NOT NULL DEFAULT current_date, daily_requests integer NOT NULL DEFAULT 0);
INSERT INTO public.reference_sync_providers(id) VALUES ('wikidata'),('overpass');
GRANT ALL ON public.reference_sync_cells, public.reference_sync_providers TO service_role;
ALTER TABLE public.reference_sync_cells ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reference_sync_providers ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.claim_reference_cell(_cell text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
INSERT INTO public.reference_sync_cells(cell) VALUES(_cell) ON CONFLICT DO NOTHING;
UPDATE public.reference_sync_cells SET lease_until=now()+interval '40 seconds' WHERE cell=_cell AND (expires_at IS NULL OR expires_at<=now()) AND (lease_until IS NULL OR lease_until<now());
RETURN FOUND; END $$;
CREATE FUNCTION public.claim_reference_provider(_id text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
UPDATE public.reference_sync_providers SET last_request_at=now(), daily_requests=CASE WHEN request_day=current_date THEN daily_requests+1 ELSE 1 END, request_day=current_date
WHERE id=_id AND (last_request_at IS NULL OR last_request_at<now()-interval '2 seconds') AND (request_day<>current_date OR daily_requests<2000);
RETURN FOUND; END $$;
REVOKE ALL ON FUNCTION public.claim_reference_cell(text), public.claim_reference_provider(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_reference_cell(text), public.claim_reference_provider(text) TO service_role;