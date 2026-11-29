ALTER TABLE public.profiles ADD COLUMN handle text, ADD COLUMN cover_path text, ADD COLUMN is_private boolean NOT NULL DEFAULT false;
UPDATE public.profiles SET handle = 'explorer_' || left(replace(id::text,'-',''),8) WHERE handle IS NULL;
ALTER TABLE public.profiles ALTER COLUMN handle SET DEFAULT ('explorer_' || left(replace(gen_random_uuid()::text,'-',''),8));
ALTER TABLE public.profiles ALTER COLUMN handle SET NOT NULL;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_handle_format CHECK (handle ~ '^[a-z0-9_.]{3,30}$');
CREATE UNIQUE INDEX profiles_handle_unique ON public.profiles (lower(handle));
CREATE OR REPLACE FUNCTION public.create_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO public.profiles(id,username,handle) VALUES(new.id,coalesce(nullif(left(new.raw_user_meta_data->>'username',60),''),'Explorer'),'explorer_'||left(replace(new.id::text,'-',''),8)); RETURN new; END $$;

CREATE TABLE public.follows (follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (follower_id, following_id), CHECK (follower_id <> following_id));
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated; GRANT ALL ON public.follows TO service_role;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
CREATE INDEX follows_following_idx ON public.follows (following_id);
CREATE POLICY follows_read ON public.follows FOR SELECT TO authenticated USING (follower_id = (select auth.uid()) OR following_id = (select auth.uid()) OR following_id IN (SELECT id FROM public.profiles WHERE is_private = false));
CREATE POLICY follows_insert ON public.follows FOR INSERT TO authenticated WITH CHECK (follower_id = (select auth.uid()) AND (select public.account_is_active()));
CREATE POLICY follows_delete ON public.follows FOR DELETE TO authenticated USING (follower_id = (select auth.uid()));

CREATE TABLE public.saved_posts (user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, post_id));
GRANT SELECT, INSERT, DELETE ON public.saved_posts TO authenticated; GRANT ALL ON public.saved_posts TO service_role;
ALTER TABLE public.saved_posts ENABLE ROW LEVEL SECURITY;
CREATE INDEX saved_posts_post_idx ON public.saved_posts (post_id);
CREATE POLICY saved_read ON public.saved_posts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY saved_insert ON public.saved_posts FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND (select public.account_is_active()));
CREATE POLICY saved_delete ON public.saved_posts FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE POLICY profile_media_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'profile-media' AND owner_id = (select auth.uid())::text);
CREATE POLICY profile_media_upload ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'profile-media' AND (storage.foldername(name))[1] = (select auth.uid())::text AND (select public.account_is_active()));
CREATE POLICY profile_media_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'profile-media' AND owner_id = (select auth.uid())::text);