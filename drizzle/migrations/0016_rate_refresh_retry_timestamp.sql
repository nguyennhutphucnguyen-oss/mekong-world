ALTER TABLE public.exchange_rate_cache ADD COLUMN retry_after timestamptz;
UPDATE public.exchange_rate_cache SET retry_after=checked_at, checked_at=NULL WHERE checked_at>now();
CREATE OR REPLACE FUNCTION public.claim_rate_refresh() RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
UPDATE public.exchange_rate_cache SET lease_until=now()+interval '30 seconds',checked_at=now(),retry_after=NULL WHERE id='global' AND (lease_until IS NULL OR lease_until<now()) AND (retry_after IS NULL OR retry_after<now()) AND (checked_at IS NULL OR checked_at<now()-make_interval(secs=>refresh_seconds)); RETURN FOUND; END $$;
REVOKE ALL ON FUNCTION public.claim_rate_refresh() FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.claim_rate_refresh() TO service_role;