ALTER TABLE public.exchange_rate_cache ADD COLUMN IF NOT EXISTS pi_status text NOT NULL DEFAULT 'not_configured' CHECK (pi_status IN ('not_configured','ok','held','error'));
ALTER TABLE public.exchange_rate_cache ADD COLUMN IF NOT EXISTS pi_source text NOT NULL DEFAULT '';
ALTER TABLE public.exchange_rate_cache ADD COLUMN IF NOT EXISTS pi_api_calls integer NOT NULL DEFAULT 0;
ALTER TABLE public.exchange_rate_cache ADD COLUMN IF NOT EXISTS pi_checked_at timestamptz;

CREATE TABLE public.pi_price_samples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  price_usd numeric(20,10) CHECK (price_usd IS NULL OR price_usd > 0),
  source text NOT NULL DEFAULT 'coinmarketcap',
  status text NOT NULL CHECK (status IN ('accepted','held','rejected','error')),
  source_updated_at timestamptz,
  error text NOT NULL DEFAULT '' CHECK (length(error) <= 300),
  fetched_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX pi_price_samples_fetched_idx ON public.pi_price_samples (fetched_at DESC);
GRANT SELECT ON public.pi_price_samples TO authenticated;
GRANT ALL ON public.pi_price_samples TO service_role;
ALTER TABLE public.pi_price_samples ENABLE ROW LEVEL SECURITY;
CREATE POLICY pi_price_owner_read ON public.pi_price_samples FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()),'owner')));

CREATE TABLE public.pi_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('business','tip')),
  place_id uuid REFERENCES public.places(id) ON DELETE SET NULL,
  item_id uuid REFERENCES public.place_items(id) ON DELETE SET NULL,
  item_name text NOT NULL DEFAULT '' CHECK (length(item_name) <= 200),
  fiat_amount numeric(18,2),
  fiat_currency text CHECK (fiat_currency IS NULL OR fiat_currency ~ '^[A-Z]{3}$'),
  pi_usd numeric(20,10),
  amount_pi numeric(18,7) NOT NULL CHECK (amount_pi > 0 AND amount_pi <= 10000),
  memo text NOT NULL CHECK (length(memo) BETWEEN 1 AND 120),
  status text NOT NULL DEFAULT 'created' CHECK (status IN ('created','approved','completed','cancelled','failed')),
  payment_id text UNIQUE CHECK (payment_id IS NULL OR length(payment_id) <= 120),
  txid text CHECK (txid IS NULL OR length(txid) <= 200),
  sandbox boolean NOT NULL DEFAULT true CHECK (sandbox),
  quote_expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (kind='tip' OR place_id IS NOT NULL)
);
CREATE INDEX pi_orders_payer_idx ON public.pi_orders (payer_id, created_at DESC);
CREATE INDEX pi_orders_place_idx ON public.pi_orders (place_id, created_at DESC);
CREATE INDEX pi_orders_item_idx ON public.pi_orders (item_id);
GRANT SELECT ON public.pi_orders TO authenticated;
GRANT ALL ON public.pi_orders TO service_role;
ALTER TABLE public.pi_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY pi_orders_read ON public.pi_orders FOR SELECT TO authenticated USING (payer_id=(SELECT auth.uid()) OR (place_id IS NOT NULL AND (SELECT public.manages_business(place_id))) OR (SELECT public.has_role((SELECT auth.uid()),'owner')));

CREATE TABLE public.pi_payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.pi_orders(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (length(status) <= 40),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX pi_payment_events_order_idx ON public.pi_payment_events (order_id, created_at);
GRANT SELECT ON public.pi_payment_events TO authenticated;
GRANT ALL ON public.pi_payment_events TO service_role;
ALTER TABLE public.pi_payment_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY pi_events_read ON public.pi_payment_events FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.pi_orders o WHERE o.id=order_id AND (o.payer_id=(SELECT auth.uid()) OR (o.place_id IS NOT NULL AND public.manages_business(o.place_id)) OR public.has_role((SELECT auth.uid()),'owner'))));