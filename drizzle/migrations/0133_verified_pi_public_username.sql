ALTER TABLE public.profiles ADD COLUMN pi_username text;
ALTER TABLE public.profiles ADD COLUMN public_handle text GENERATED ALWAYS AS (coalesce(pi_username,handle)) STORED;
CREATE UNIQUE INDEX profiles_public_handle_unique ON public.profiles(lower(public_handle));
COMMENT ON COLUMN public.profiles.handle IS 'Legacy local handle retained for existing links; public display uses public_handle';
COMMENT ON COLUMN public.profiles.pi_username IS 'Exact server-verified Pi username; synchronized only from pi_identity_links';
CREATE FUNCTION public.guard_verified_profile_username() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE verified_name text;
BEGIN
 SELECT pi_username INTO verified_name FROM public.pi_identity_links WHERE user_id=NEW.id;
 IF NEW.pi_username IS DISTINCT FROM OLD.pi_username AND NEW.pi_username IS DISTINCT FROM verified_name THEN
  RAISE EXCEPTION 'Pi username is managed by the verified Pi account';
 END IF;
 IF verified_name IS NOT NULL AND NEW.handle IS DISTINCT FROM OLD.handle THEN
  RAISE EXCEPTION 'Pi username is read-only';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_verified_profile_username BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_verified_profile_username();
CREATE FUNCTION public.sync_verified_pi_profile_username() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 UPDATE public.profiles SET pi_username=NEW.pi_username WHERE id=NEW.user_id AND pi_username IS DISTINCT FROM NEW.pi_username;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.sync_verified_pi_profile_username() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER sync_verified_pi_profile_username AFTER INSERT OR UPDATE OF pi_username ON public.pi_identity_links FOR EACH ROW EXECUTE FUNCTION public.sync_verified_pi_profile_username();
CREATE FUNCTION public.guard_insert_pi_profile_username() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.pi_username IS NOT NULL THEN RAISE EXCEPTION 'Pi username requires server verification'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_insert_pi_profile_username BEFORE INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_insert_pi_profile_username();