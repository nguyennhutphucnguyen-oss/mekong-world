ALTER TABLE public.likes ADD COLUMN IF NOT EXISTS reaction text NOT NULL DEFAULT 'love';
ALTER TABLE public.likes ADD CONSTRAINT likes_reaction_check CHECK (reaction IN ('love','beautiful','haha','wow','amazing','fire'));
REVOKE UPDATE ON public.likes FROM authenticated;
GRANT UPDATE (reaction) ON public.likes TO authenticated;
CREATE POLICY likes_update_own ON public.likes FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
COMMENT ON COLUMN public.likes.reaction IS 'Emoji reaction; every row still counts as one like for metrics and rewards.';
ALTER TABLE public.member_reuse_preferences ADD COLUMN IF NOT EXISTS allow_music boolean NOT NULL DEFAULT false;
ALTER TABLE public.member_reuse_preferences ALTER COLUMN allow_flow SET DEFAULT false;