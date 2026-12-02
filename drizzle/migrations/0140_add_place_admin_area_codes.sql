ALTER TABLE public.places ADD COLUMN IF NOT EXISTS province_code text, ADD COLUMN IF NOT EXISTS locality_code text;
COMMENT ON COLUMN public.places.province_code IS 'ISO 3166-2 (or dataset) code of the first-level area chosen at registration; name stays in province.';
COMMENT ON COLUMN public.places.locality_code IS 'OpenStreetMap reference of the ward/commune chosen at registration; name stays in locality.';
COMMENT ON TABLE public.business_drafts IS 'DEPRECATED: business registration no longer saves drafts; kept for history.';