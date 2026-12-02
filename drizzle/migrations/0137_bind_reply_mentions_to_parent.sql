ALTER TABLE public.comments ADD COLUMN reply_mention_user_id uuid;
CREATE OR REPLACE FUNCTION public.bind_comment_reply_mention() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE parent_user uuid; parent_post uuid;
BEGIN
  IF TG_OP='UPDATE' AND (NEW.parent_id IS DISTINCT FROM OLD.parent_id OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.post_id IS DISTINCT FROM OLD.post_id) THEN RAISE EXCEPTION 'Comment reply identity is immutable'; END IF;
  IF NEW.parent_id IS NULL THEN NEW.reply_mention_user_id:=NULL; RETURN NEW; END IF;
  SELECT user_id,post_id INTO parent_user,parent_post FROM public.comments WHERE id=NEW.parent_id;
  IF parent_user IS NULL OR parent_post IS DISTINCT FROM NEW.post_id THEN RAISE EXCEPTION 'Reply must belong to the same moment'; END IF;
  NEW.reply_mention_user_id:=CASE WHEN parent_user IS DISTINCT FROM NEW.user_id THEN parent_user ELSE NULL END;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.bind_comment_reply_mention() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bind_comment_reply_mention() TO service_role;
CREATE TRIGGER comments_bind_reply_mention BEFORE INSERT OR UPDATE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.bind_comment_reply_mention();
CREATE OR REPLACE FUNCTION public.notify_on_comment() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE owner uuid; parent_author uuid; mentioned record;
BEGIN
  IF NEW.status<>'published' OR (TG_OP='UPDATE' AND OLD.status='published') THEN RETURN NEW; END IF;
  SELECT user_id INTO owner FROM public.posts WHERE id=NEW.post_id;
  IF NEW.parent_id IS NOT NULL THEN
    SELECT user_id INTO parent_author FROM public.comments WHERE id=NEW.parent_id AND post_id=NEW.post_id;
    PERFORM public.push_notification(parent_author,NEW.user_id,'reply',NEW.post_id,NEW.id,NULL,NULL,'','reply:'||NEW.parent_id);
  END IF;
  IF owner IS DISTINCT FROM parent_author THEN PERFORM public.push_notification(owner,NEW.user_id,'comment',NEW.post_id,NEW.id,NULL,NULL,'','comment:'||NEW.post_id); END IF;
  FOR mentioned IN SELECT DISTINCT p.id FROM regexp_matches(coalesce(NEW.body,''),'@([A-Za-z0-9_.]{3,30})','g') m JOIN public.profiles p ON lower(p.public_handle)=lower(m[1]) WHERE p.id IS DISTINCT FROM parent_author LIMIT 10 LOOP
    PERFORM public.push_notification(mentioned.id,NEW.user_id,'mention',NEW.post_id,NEW.id,NULL,NULL,'','mention:'||NEW.id);
  END LOOP;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_on_comment() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.notify_on_comment() TO service_role;
COMMENT ON COLUMN public.comments.reply_mention_user_id IS 'Server-derived required cross-account reply mention. Legacy rows derive the mention from parent_id at read time; roots and self-replies have none.';