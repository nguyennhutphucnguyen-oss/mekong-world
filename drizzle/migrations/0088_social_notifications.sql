CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_ids uuid[] NOT NULL DEFAULT '{}',
  type text NOT NULL CHECK (type IN ('reaction','comment','reply','mention','follow','share','post_approved','post_rejected','quote_received','quote_accepted')),
  post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE,
  comment_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
  place_id uuid REFERENCES public.places(id) ON DELETE CASCADE,
  quote_id uuid REFERENCES public.flight_quote_requests(id) ON DELETE CASCADE,
  emoji text NOT NULL DEFAULT '',
  group_key text NOT NULL,
  actor_count integer NOT NULL DEFAULT 1,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.notifications TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Recipients read own notifications" ON public.notifications FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Recipients mark own notifications" ON public.notifications FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE INDEX notifications_user_updated_idx ON public.notifications (user_id, updated_at DESC);
CREATE INDEX notifications_user_unread_idx ON public.notifications (user_id) WHERE read_at IS NULL;
CREATE INDEX notifications_group_idx ON public.notifications (user_id, group_key, created_at DESC);
CREATE INDEX notifications_actor_idx ON public.notifications (actor_id);
CREATE INDEX notifications_post_idx ON public.notifications (post_id);
CREATE INDEX notifications_comment_idx ON public.notifications (comment_id);
CREATE INDEX notifications_place_idx ON public.notifications (place_id);
CREATE INDEX notifications_quote_idx ON public.notifications (quote_id);

CREATE TABLE public.notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  muted_types text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.notification_preferences TO authenticated;
GRANT ALL ON public.notification_preferences TO service_role;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read notification settings" ON public.notification_preferences FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners create notification settings" ON public.notification_preferences FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners change notification settings" ON public.notification_preferences FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.push_notification(_recipient uuid, _actor uuid, _type text, _post uuid, _comment uuid, _place uuid, _quote uuid, _emoji text, _group text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n public.notifications;
BEGIN
  IF _recipient IS NULL OR _recipient IS NOT DISTINCT FROM _actor THEN RETURN; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _recipient) THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM public.account_controls WHERE suspended AND user_id IN (_recipient, _actor)) THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM public.notification_preferences WHERE user_id = _recipient AND _type = ANY (muted_types)) THEN RETURN; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(_recipient::text || _group, 0));
  SELECT * INTO n FROM public.notifications WHERE user_id = _recipient AND group_key = _group AND created_at > now() - interval '24 hours' ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
  IF FOUND THEN
    UPDATE public.notifications SET
      actor_id = coalesce(_actor, actor_id),
      actor_ids = CASE WHEN _actor IS NULL THEN actor_ids ELSE (ARRAY[_actor] || array_remove(actor_ids, _actor))[1:50] END,
      actor_count = CASE WHEN _actor IS NULL OR _actor = ANY (actor_ids) THEN actor_count ELSE actor_count + 1 END,
      emoji = CASE WHEN _emoji = '' OR position(_emoji IN emoji) > 0 THEN emoji ELSE left(emoji || _emoji, 24) END,
      comment_id = coalesce(_comment, comment_id), quote_id = coalesce(_quote, quote_id),
      read_at = NULL, updated_at = now()
    WHERE id = n.id;
  ELSE
    INSERT INTO public.notifications (user_id, actor_id, actor_ids, type, post_id, comment_id, place_id, quote_id, emoji, group_key)
    VALUES (_recipient, _actor, CASE WHEN _actor IS NULL THEN '{}'::uuid[] ELSE ARRAY[_actor] END, _type, _post, _comment, _place, _quote, coalesce(_emoji, ''), _group);
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.push_notification(uuid, uuid, text, uuid, uuid, uuid, uuid, text, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.push_notification(uuid, uuid, text, uuid, uuid, uuid, uuid, text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.notify_mentions(_text text, _actor uuid, _post uuid, _comment uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record;
BEGIN
  FOR r IN SELECT DISTINCT p.id FROM regexp_matches(coalesce(_text, ''), '@([A-Za-z0-9_.]{3,30})', 'g') m JOIN public.profiles p ON lower(p.handle) = lower(m[1]) LIMIT 10 LOOP
    PERFORM public.push_notification(r.id, _actor, 'mention', _post, _comment, NULL, NULL, '', 'mention:' || coalesce(_comment, _post)::text);
  END LOOP;
END $$;
REVOKE EXECUTE ON FUNCTION public.notify_mentions(text, uuid, uuid, uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.reaction_emoji(_r text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _r WHEN 'beautiful' THEN '😍' WHEN 'haha' THEN '😂' WHEN 'wow' THEN '😮' WHEN 'amazing' THEN '🤩' WHEN 'fire' THEN '🔥' ELSE '❤️' END $$;

CREATE OR REPLACE FUNCTION public.notify_on_like() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner uuid;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.reaction IS NOT DISTINCT FROM OLD.reaction THEN RETURN NEW; END IF;
  SELECT user_id INTO owner FROM public.posts WHERE id = NEW.post_id AND status = 'published';
  PERFORM public.push_notification(owner, NEW.user_id, 'reaction', NEW.post_id, NULL, NULL, NULL, public.reaction_emoji(NEW.reaction), 'reaction:' || NEW.post_id);
  RETURN NEW;
END $$;
CREATE TRIGGER likes_notify AFTER INSERT OR UPDATE OF reaction ON public.likes FOR EACH ROW EXECUTE FUNCTION public.notify_on_like();

CREATE OR REPLACE FUNCTION public.notify_on_comment() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner uuid; parent_author uuid;
BEGIN
  IF NEW.status <> 'published' OR (TG_OP = 'UPDATE' AND OLD.status = 'published') THEN RETURN NEW; END IF;
  SELECT user_id INTO owner FROM public.posts WHERE id = NEW.post_id;
  IF NEW.parent_id IS NOT NULL THEN
    SELECT user_id INTO parent_author FROM public.comments WHERE id = NEW.parent_id;
    PERFORM public.push_notification(parent_author, NEW.user_id, 'reply', NEW.post_id, NEW.id, NULL, NULL, '', 'reply:' || NEW.parent_id);
  END IF;
  IF owner IS DISTINCT FROM parent_author THEN
    PERFORM public.push_notification(owner, NEW.user_id, 'comment', NEW.post_id, NEW.id, NULL, NULL, '', 'comment:' || NEW.post_id);
  END IF;
  PERFORM public.notify_mentions(NEW.body, NEW.user_id, NEW.post_id, NEW.id);
  RETURN NEW;
END $$;
CREATE TRIGGER comments_notify AFTER INSERT OR UPDATE OF status ON public.comments FOR EACH ROW EXECUTE FUNCTION public.notify_on_comment();

CREATE OR REPLACE FUNCTION public.notify_on_post() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.is_draft THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status = 'published' THEN
    PERFORM public.push_notification(NEW.user_id, NULL, 'post_approved', NEW.id, NULL, NULL, NULL, '', 'moderation:' || NEW.id || ':' || NEW.revision);
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status = 'hidden' THEN
    PERFORM public.push_notification(NEW.user_id, NULL, 'post_rejected', NEW.id, NULL, NULL, NULL, '', 'moderation:' || NEW.id || ':' || NEW.revision);
  END IF;
  IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'published') THEN
    PERFORM public.notify_mentions(NEW.body, NEW.user_id, NEW.id, NULL);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER posts_notify AFTER INSERT OR UPDATE OF status ON public.posts FOR EACH ROW EXECUTE FUNCTION public.notify_on_post();

CREATE OR REPLACE FUNCTION public.notify_on_follow() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.push_notification(NEW.following_id, NEW.follower_id, 'follow', NULL, NULL, NULL, NULL, '', 'follow');
  RETURN NEW;
END $$;
CREATE TRIGGER follows_notify AFTER INSERT ON public.follows FOR EACH ROW EXECUTE FUNCTION public.notify_on_follow();

CREATE OR REPLACE FUNCTION public.notify_on_quote() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE agent uuid;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
  SELECT owner_id INTO agent FROM public.places WHERE id = NEW.agent_place_id;
  IF NEW.status = 'quoted' THEN
    PERFORM public.push_notification(NEW.user_id, agent, 'quote_received', NULL, NULL, NEW.agent_place_id, NEW.id, '', 'quote:' || NEW.id || ':quoted');
  ELSIF NEW.status = 'accepted' THEN
    PERFORM public.push_notification(agent, NEW.user_id, 'quote_accepted', NULL, NULL, NEW.agent_place_id, NEW.id, '', 'quote:' || NEW.id || ':accepted');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER flight_quotes_notify AFTER UPDATE OF status ON public.flight_quote_requests FOR EACH ROW EXECUTE FUNCTION public.notify_on_quote();

CREATE OR REPLACE FUNCTION public.record_share(_post uuid, _profile uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); target uuid;
BEGIN
  IF me IS NULL OR (_post IS NULL) = (_profile IS NULL) THEN RETURN false; END IF;
  IF _post IS NOT NULL THEN
    SELECT user_id INTO target FROM public.posts WHERE id = _post AND status = 'published' AND NOT is_draft;
    PERFORM public.push_notification(target, me, 'share', _post, NULL, NULL, NULL, '', 'share:' || _post);
  ELSE
    SELECT id INTO target FROM public.profiles WHERE id = _profile;
    PERFORM public.push_notification(target, me, 'share', NULL, NULL, NULL, NULL, '', 'share:profile');
  END IF;
  RETURN target IS NOT NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.record_share(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.record_share(uuid, uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.notify_on_like(), public.notify_on_comment(), public.notify_on_post(), public.notify_on_follow(), public.notify_on_quote() FROM public, anon, authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;