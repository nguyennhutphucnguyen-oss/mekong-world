REVOKE ALL ON public.content_translation_cache FROM anon,authenticated;
REVOKE ALL ON public.member_language_preferences FROM anon,authenticated;
GRANT SELECT ON public.member_language_preferences TO authenticated;
GRANT ALL ON public.content_translation_cache,public.member_language_preferences TO service_role;