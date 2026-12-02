ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS is_share boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS feeling text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS link_url text,
  ADD COLUMN IF NOT EXISTS reshare_of uuid REFERENCES public.posts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS poll jsonb;
CREATE INDEX IF NOT EXISTS posts_share_feed_idx ON public.posts (created_at DESC) WHERE is_share;
CREATE INDEX IF NOT EXISTS posts_share_user_idx ON public.posts (user_id, created_at DESC) WHERE is_share;
CREATE INDEX IF NOT EXISTS posts_reshare_of_idx ON public.posts (reshare_of);

CREATE OR REPLACE FUNCTION public.guard_share_post() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE n int;
BEGIN
  IF TG_OP='UPDATE' AND NEW.is_share IS DISTINCT FROM OLD.is_share THEN RAISE EXCEPTION 'Share identity is immutable'; END IF;
  IF NOT NEW.is_share THEN RETURN NEW; END IF;
  IF NEW.is_flow OR NEW.is_gallery OR NEW.is_feedback OR NEW.is_simple_moment OR NEW.forum_country IS NOT NULL OR NEW.rating IS NOT NULL OR NEW.price_vnd IS NOT NULL OR NEW.latitude IS NOT NULL THEN RAISE EXCEPTION 'Share posts carry no ratings, prices or exact locations'; END IF;
  IF length(NEW.body) > 3000 OR length(NEW.feeling) > 40 THEN RAISE EXCEPTION 'Share text too long'; END IF;
  IF NEW.link_url IS NOT NULL AND (NEW.link_url !~ '^https?://' OR length(NEW.link_url) > 500) THEN RAISE EXCEPTION 'Invalid link'; END IF;
  IF NEW.reshare_of IS NOT NULL AND NEW.reshare_of = NEW.id THEN RAISE EXCEPTION 'Cannot reshare itself'; END IF;
  IF NEW.poll IS NOT NULL THEN
    IF jsonb_typeof(NEW.poll->'options') <> 'array' THEN RAISE EXCEPTION 'Poll options required'; END IF;
    n := jsonb_array_length(NEW.poll->'options');
    IF n < 2 OR n > 4 THEN RAISE EXCEPTION 'Polls need 2 to 4 options'; END IF;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements(NEW.poll->'options') o WHERE jsonb_typeof(o) <> 'string' OR length(trim(o #>> '{}')) = 0 OR length(o #>> '{}') > 80) THEN RAISE EXCEPTION 'Invalid poll option'; END IF;
    IF TG_OP='UPDATE' AND OLD.poll IS NOT NULL AND NEW.poll->'options' IS DISTINCT FROM OLD.poll->'options' AND EXISTS (SELECT 1 FROM public.post_poll_votes v WHERE v.post_id = NEW.id) THEN RAISE EXCEPTION 'Poll options are fixed after voting starts'; END IF;
  END IF;
  IF length(trim(NEW.body)) = 0 AND NEW.media_path IS NULL AND NEW.link_url IS NULL AND NEW.reshare_of IS NULL AND NEW.poll IS NULL THEN RAISE EXCEPTION 'Add something to share'; END IF;
  RETURN NEW;
END $$;

CREATE TABLE public.post_poll_votes (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  option_index smallint NOT NULL CHECK (option_index BETWEEN 0 AND 3),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);
GRANT SELECT ON public.post_poll_votes TO authenticated;
GRANT ALL ON public.post_poll_votes TO service_role;
ALTER TABLE public.post_poll_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY poll_votes_own_read ON public.post_poll_votes FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX post_poll_votes_user_idx ON public.post_poll_votes (user_id);

CREATE TRIGGER z_share_post_guard BEFORE INSERT OR UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.guard_share_post();

CREATE OR REPLACE FUNCTION public.vote_poll(_post uuid, _option int) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.posts; uid uuid := auth.uid();
BEGIN
  IF uid IS NULL OR NOT public.account_is_active() THEN RAISE EXCEPTION 'Sign in to vote'; END IF;
  SELECT * INTO p FROM public.posts WHERE id = _post;
  IF NOT FOUND OR p.poll IS NULL OR p.status <> 'published' OR NOT public.privacy_post_readable(p, uid) THEN RAISE EXCEPTION 'Poll unavailable'; END IF;
  IF p.poll->>'ends_at' IS NOT NULL AND (p.poll->>'ends_at')::timestamptz <= now() THEN RAISE EXCEPTION 'Poll has ended'; END IF;
  IF _option < 0 OR _option >= jsonb_array_length(p.poll->'options') THEN RAISE EXCEPTION 'Invalid option'; END IF;
  INSERT INTO public.post_poll_votes(post_id, user_id, option_index) VALUES (_post, uid, _option) ON CONFLICT (post_id, user_id) DO NOTHING;
  RETURN FOUND;
END $$;
REVOKE EXECUTE ON FUNCTION public.vote_poll(uuid, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.vote_poll(uuid, int) TO authenticated;

CREATE OR REPLACE FUNCTION public.poll_results(_post uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.posts; uid uuid := auth.uid(); mine int; ended boolean;
BEGIN
  SELECT * INTO p FROM public.posts WHERE id = _post;
  IF NOT FOUND OR p.poll IS NULL OR NOT public.privacy_post_readable(p, uid) THEN RETURN NULL; END IF;
  ended := p.poll->>'ends_at' IS NOT NULL AND (p.poll->>'ends_at')::timestamptz <= now();
  SELECT option_index INTO mine FROM public.post_poll_votes WHERE post_id = _post AND user_id = uid;
  IF mine IS NULL AND NOT ended AND p.user_id IS DISTINCT FROM uid THEN
    RETURN jsonb_build_object('voted', false, 'ended', false, 'counts', NULL, 'total', NULL);
  END IF;
  RETURN jsonb_build_object('voted', mine IS NOT NULL, 'mine', mine, 'ended', ended,
    'counts', (SELECT coalesce(jsonb_agg(coalesce(c.n,0) ORDER BY i), '[]'::jsonb) FROM generate_series(0, jsonb_array_length(p.poll->'options')-1) i LEFT JOIN (SELECT option_index, count(*) n FROM public.post_poll_votes WHERE post_id=_post GROUP BY option_index) c ON c.option_index = i),
    'total', (SELECT count(*) FROM public.post_poll_votes WHERE post_id=_post));
END $$;
REVOKE EXECUTE ON FUNCTION public.poll_results(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.poll_results(uuid) TO anon, authenticated;

CREATE TABLE public.post_pins (
  post_id uuid PRIMARY KEY REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.post_pins TO anon, authenticated;
GRANT INSERT, DELETE ON public.post_pins TO authenticated;
GRANT ALL ON public.post_pins TO service_role;
ALTER TABLE public.post_pins ENABLE ROW LEVEL SECURITY;
CREATE POLICY post_pins_read ON public.post_pins FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY post_pins_insert ON public.post_pins FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND (select public.account_is_active()) AND EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.user_id = (select auth.uid()) AND p.is_share));
CREATE POLICY post_pins_delete ON public.post_pins FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX post_pins_user_idx ON public.post_pins (user_id, created_at DESC);
CREATE OR REPLACE FUNCTION public.guard_pin_limit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('pins:' || NEW.user_id::text));
  IF (SELECT count(*) FROM public.post_pins WHERE user_id = NEW.user_id) >= 3 THEN RAISE EXCEPTION 'You can pin at most 3 posts'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER post_pins_limit BEFORE INSERT ON public.post_pins FOR EACH ROW EXECUTE FUNCTION public.guard_pin_limit();

CREATE OR REPLACE FUNCTION public.community_feed(_mode text, _offset int DEFAULT 0, _limit int DEFAULT 10) RETURNS TABLE(post_id uuid) LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT p.id FROM public.posts p
  WHERE p.is_share AND p.status = 'published' AND NOT p.is_draft
    AND p.created_at > now() - interval '90 days'
    AND (CASE WHEN _mode = 'following' THEN EXISTS (SELECT 1 FROM public.follows f WHERE f.follower_id = auth.uid() AND f.following_id = p.user_id) ELSE p.audience = 'public' END)
    AND public.privacy_post_readable(p, auth.uid())
  ORDER BY CASE WHEN _mode = 'following' THEN 0 ELSE
    -((1 + (SELECT count(*) FROM public.likes l WHERE l.post_id = p.id) + 2 * (SELECT count(*) FROM public.comments c WHERE c.post_id = p.id AND c.status = 'published')) / power(extract(epoch FROM now() - p.created_at) / 3600 + 2, 1.5)) END,
    p.created_at DESC, p.id
  OFFSET greatest(_offset, 0) LIMIT least(greatest(_limit, 1), 30);
$$;
GRANT EXECUTE ON FUNCTION public.community_feed(text, int, int) TO anon, authenticated;

CREATE TABLE public.country_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country text NOT NULL CHECK (country ~ '^[A-Z]{2}$'),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 500),
  language text NOT NULL DEFAULT 'auto',
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published','hidden')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.country_chat_messages TO anon, authenticated;
GRANT DELETE ON public.country_chat_messages TO authenticated;
GRANT ALL ON public.country_chat_messages TO service_role;
ALTER TABLE public.country_chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY chat_read ON public.country_chat_messages FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY chat_delete ON public.country_chat_messages FOR DELETE TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'owner')));
CREATE INDEX country_chat_room_idx ON public.country_chat_messages (country, created_at DESC);
CREATE INDEX country_chat_user_idx ON public.country_chat_messages (user_id, created_at DESC);
CREATE OR REPLACE FUNCTION public.guard_chat_rate() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('chat:' || NEW.user_id::text));
  IF EXISTS (SELECT 1 FROM public.country_chat_messages WHERE user_id = NEW.user_id AND created_at > now() - interval '2 seconds') THEN RAISE EXCEPTION 'Please wait a moment before sending again'; END IF;
  IF EXISTS (SELECT 1 FROM public.account_controls WHERE user_id = NEW.user_id AND suspended) THEN RAISE EXCEPTION 'Account suspended'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER country_chat_rate BEFORE INSERT ON public.country_chat_messages FOR EACH ROW EXECUTE FUNCTION public.guard_chat_rate();
ALTER PUBLICATION supabase_realtime ADD TABLE public.country_chat_messages;

CREATE TABLE public.chat_message_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.country_chat_messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  reason text NOT NULL CHECK (length(reason) BETWEEN 3 AND 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, user_id)
);
GRANT SELECT, INSERT ON public.chat_message_reports TO authenticated;
GRANT ALL ON public.chat_message_reports TO service_role;
ALTER TABLE public.chat_message_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY chat_reports_read ON public.chat_message_reports FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'owner')));
CREATE POLICY chat_reports_insert ON public.chat_message_reports FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND (select public.account_is_active()));
CREATE INDEX chat_message_reports_user_idx ON public.chat_message_reports (user_id);