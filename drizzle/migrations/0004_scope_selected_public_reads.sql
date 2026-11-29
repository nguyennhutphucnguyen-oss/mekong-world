ALTER TABLE public.places ADD COLUMN is_published boolean NOT NULL DEFAULT false;
UPDATE public.places SET is_published=true;
ALTER POLICY places_read ON public.places TO anon USING(is_published);
CREATE POLICY places_member_read ON public.places FOR SELECT TO authenticated USING(is_published OR (select public.has_role((select auth.uid()),'admin')));
ALTER POLICY profiles_read ON public.profiles TO anon USING(id IN (SELECT user_id FROM public.posts WHERE status='published') OR id IN (SELECT user_id FROM public.comments));
CREATE POLICY profiles_member_read ON public.profiles FOR SELECT TO authenticated USING(id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')) OR id IN (SELECT user_id FROM public.posts WHERE status='published') OR id IN (SELECT user_id FROM public.comments));
DROP POLICY media_public_read ON storage.objects;
ALTER POLICY media_member_read ON storage.objects TO authenticated USING(bucket_id='community-media' AND owner_id=(select auth.uid())::text);