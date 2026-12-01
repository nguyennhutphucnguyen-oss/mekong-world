DROP POLICY IF EXISTS corrections_insert ON public.payment_corrections;
REVOKE INSERT ON public.payment_corrections FROM authenticated, anon;
COMMENT ON TABLE public.payment_corrections IS 'DEPRECATED: public payment suggestions retired; owner/app-owner edits use save_business_payment_methods.';