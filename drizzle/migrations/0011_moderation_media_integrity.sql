CREATE POLICY reviewed_media_immutable ON storage.objects AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK(bucket_id<>'community-media' OR NOT EXISTS(SELECT 1 FROM public.posts p WHERE p.media_path=name AND p.user_id=(select auth.uid())));
CREATE INDEX moderation_appeals_post_idx ON public.moderation_appeals(post_id);
CREATE INDEX moderation_appeals_comment_idx ON public.moderation_appeals(comment_id);
CREATE INDEX reports_comment_idx ON public.reports(comment_id);
CREATE INDEX posts_media_path_idx ON public.posts(media_path) WHERE media_path IS NOT NULL;