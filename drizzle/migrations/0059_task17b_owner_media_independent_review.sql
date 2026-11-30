CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
SELECT (_user_id = (select auth.uid()) OR coalesce(auth.role(),'')='service_role')
AND EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role)
AND NOT EXISTS(SELECT 1 FROM public.account_controls WHERE user_id=_user_id AND suspended);
$$;
CREATE FUNCTION public.guard_profile_media_owner() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF (NEW.avatar_path IS NOT NULL AND (split_part(NEW.avatar_path,'/',1)<>NEW.id::text OR NEW.avatar_path LIKE '%..%' OR NEW.avatar_path LIKE '%\%')) OR (NEW.cover_path IS NOT NULL AND (split_part(NEW.cover_path,'/',1)<>NEW.id::text OR NEW.cover_path LIKE '%..%' OR NEW.cover_path LIKE '%\%')) THEN RAISE EXCEPTION 'Profile photos must belong to this profile' USING ERRCODE='42501'; END IF; RETURN NEW; END $$;
CREATE TRIGGER profile_media_owner BEFORE INSERT OR UPDATE OF avatar_path,cover_path ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_profile_media_owner();
ALTER POLICY comments_moderate ON public.comments USING(user_id<>(select auth.uid()) AND (select public.has_role((select auth.uid()),'admin'))) WITH CHECK(user_id<>(select auth.uid()) AND (select public.has_role((select auth.uid()),'admin')));
CREATE FUNCTION public.guard_independent_comment_review() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF auth.role()='authenticated' AND NEW.user_id=auth.uid() AND (NEW.status IS DISTINCT FROM OLD.status OR NEW.moderation_decision IS DISTINCT FROM OLD.moderation_decision OR NEW.metric_eligible IS DISTINCT FROM OLD.metric_eligible) THEN RAISE EXCEPTION 'Independent comment review required' USING ERRCODE='42501'; END IF;
RETURN NEW; END $$;
CREATE TRIGGER independent_comment_review BEFORE UPDATE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.guard_independent_comment_review();
CREATE FUNCTION public.public_eligible_beauty_ids(_ids uuid[]) RETURNS TABLE(post_id uuid) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT p.id FROM public.posts p WHERE p.id=ANY(_ids) AND cardinality(_ids)<=24 AND p.is_gallery AND p.media_type='image' AND public.safe_flow_media(p) AND NOT EXISTS(SELECT 1 FROM public.media_occurrences o WHERE o.entity_id=p.id AND o.revision=p.revision AND o.path=p.media_path AND o.duplicate_kind NOT IN ('none','unchecked')); $$;
REVOKE ALL ON FUNCTION public.public_eligible_beauty_ids(uuid[]) FROM public;
GRANT EXECUTE ON FUNCTION public.public_eligible_beauty_ids(uuid[]) TO anon,authenticated,service_role;