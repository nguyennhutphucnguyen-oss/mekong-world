CREATE OR REPLACE FUNCTION public.notify_on_comment_reaction() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE recipient uuid; post uuid;
BEGIN
  IF TG_OP='UPDATE' AND NEW.reaction IS NOT DISTINCT FROM OLD.reaction THEN RETURN NEW; END IF;
  SELECT c.user_id,c.post_id INTO recipient,post FROM public.comments c JOIN public.posts p ON p.id=c.post_id WHERE c.id=NEW.comment_id AND c.status='published' AND p.status='published' AND NOT p.is_draft;
  IF recipient IS NULL THEN RETURN NEW; END IF;
  PERFORM public.push_notification(recipient,NEW.user_id,'reaction',post,NEW.comment_id,NULL,NULL,NEW.reaction,'comment-reaction:'||NEW.comment_id::text);
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_on_comment_reaction() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.notify_on_comment_reaction() TO service_role;
CREATE TRIGGER comment_reactions_notify AFTER INSERT OR UPDATE OF reaction ON public.comment_reactions FOR EACH ROW EXECUTE FUNCTION public.notify_on_comment_reaction();
COMMENT ON FUNCTION public.notify_on_comment_reaction() IS 'Grouped recipient-only comment reaction notifications; shared push_notification enforces self exclusion, suspension and recipient preferences. No Points changes.';