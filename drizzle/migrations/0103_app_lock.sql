CREATE TABLE public.app_lock_settings (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  method text NOT NULL DEFAULT 'pin' CHECK (method IN ('pin','biometric')),
  auto_lock_minutes integer NOT NULL DEFAULT 1 CHECK (auto_lock_minutes IN (0,1,5,15)),
  require_payments boolean NOT NULL DEFAULT true,
  require_delete boolean NOT NULL DEFAULT true,
  require_business boolean NOT NULL DEFAULT true,
  require_admin boolean NOT NULL DEFAULT true,
  pin_hash text CHECK (pin_hash IS NULL OR length(pin_hash) <= 300),
  pin_length integer CHECK (pin_length IS NULL OR pin_length IN (4,6)),
  failed_count integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  needs_pi_reauth boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.app_lock_settings TO service_role;
ALTER TABLE public.app_lock_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.app_lock_unlocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id uuid NOT NULL,
  verified_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  UNIQUE (user_id, session_id)
);
GRANT ALL ON public.app_lock_unlocks TO service_role;
ALTER TABLE public.app_lock_unlocks ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.app_lock_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (length(kind) <= 40),
  success boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX app_lock_events_user_idx ON public.app_lock_events (user_id, created_at DESC);
GRANT SELECT ON public.app_lock_events TO authenticated;
GRANT ALL ON public.app_lock_events TO service_role;
ALTER TABLE public.app_lock_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_lock_events_own ON public.app_lock_events FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));