-- Rollback-only integration checks: run with a privileged test session, never seed app data.
BEGIN;
SELECT set_config('request.jwt.claim.role','service_role',true);
DO $$
DECLARE
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); business uuid := gen_random_uuid();
  public_id uuid := gen_random_uuid(); followers_id uuid := gen_random_uuid(); private_id uuid := gen_random_uuid();
  p public.posts;
BEGIN
  INSERT INTO auth.users(id, aud, role, email, raw_app_meta_data, raw_user_meta_data)
  VALUES(a,'authenticated','authenticated',a::text||'@example.invalid','{"provider":"email"}','{}'),
        (b,'authenticated','authenticated',b::text||'@example.invalid','{"provider":"email"}','{}'),
        (business,'authenticated','authenticated',business::text||'@example.invalid','{"provider":"google","providers":["google"]}','{}');
  IF (SELECT account_type FROM public.profiles WHERE id=business) IS DISTINCT FROM 'business' THEN RAISE EXCEPTION 'Google signup not business-only'; END IF;
  IF NOT public.account_reward_excluded(a) THEN RAISE EXCEPTION 'Unlinked personal account rewarded'; END IF;
  INSERT INTO public.pi_identity_links(user_id,pi_uid,pi_username) VALUES(a,a::text,'test_'||replace(a::text,'-','')),(business,business::text,'test_'||replace(business::text,'-',''));
  IF public.account_reward_excluded(a) THEN RAISE EXCEPTION 'Linked personal account incorrectly excluded'; END IF;
  IF public.account_reward_excluded(business) THEN RAISE EXCEPTION 'Pi-linked business must earn (owner decision)'; END IF;
  BEGIN
    INSERT INTO public.posts(user_id,body,status) VALUES(business,'Rollback-only profile completion check','pending');
    RAISE EXCEPTION 'Incomplete business profile allowed posting';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Complete your business profile before posting' THEN RAISE; END IF;
  END;
  INSERT INTO public.member_reuse_preferences(user_id,audience,comments_policy,sharing_policy,tagging_policy,discoverable)
  VALUES(a,'followers','off','nobody','nobody',false);
  INSERT INTO public.posts(id,user_id,body,status) VALUES(public_id,a,'Rollback-only public privacy check','pending'),(followers_id,a,'Rollback-only follower privacy check','pending'),(private_id,a,'Rollback-only private privacy check','pending');
  UPDATE public.posts SET status='published' WHERE id IN(public_id,followers_id,private_id);
  UPDATE public.posts SET audience='public',comments_policy='everyone',sharing_policy='everyone' WHERE id=public_id;
  UPDATE public.posts SET audience='only_me' WHERE id=private_id;
  -- Existing revision guards reset publication on any changed content, including audience.
  UPDATE public.posts SET status='published' WHERE id IN(public_id,followers_id,private_id);
  SELECT * INTO p FROM public.posts WHERE id=followers_id;
  IF p.privacy_version<>1 OR NOT p.discoverable OR p.comments_policy<>'off' THEN RAISE EXCEPTION 'Snapshot failed'; END IF;
  IF coalesce(public.privacy_post_readable(p,b),false) THEN RAISE EXCEPTION 'Nonfollower can read'; END IF;
  INSERT INTO public.follows(follower_id,following_id) VALUES(b,a);
  IF NOT public.privacy_post_readable(p,b) THEN RAISE EXCEPTION 'Follower cannot read'; END IF;
  IF public.privacy_post_action(followers_id,'comment',b) OR public.privacy_post_action(followers_id,'share',b) THEN RAISE EXCEPTION 'Disabled action allowed'; END IF;
  UPDATE public.member_reuse_preferences SET audience='public',comments_policy='everyone',discoverable=true WHERE user_id=a;
  SELECT * INTO p FROM public.posts WHERE id=followers_id;
  IF p.audience<>'followers' OR p.comments_policy<>'off' OR NOT p.discoverable THEN RAISE EXCEPTION 'Existing post changed with defaults'; END IF;
  PERFORM set_config('privacy.public_id',public_id::text,true);
  PERFORM set_config('privacy.followers_id',followers_id::text,true);
  PERFORM set_config('privacy.private_id',private_id::text,true);
  PERFORM set_config('privacy.owner',a::text,true);
  PERFORM set_config('privacy.viewer',b::text,true);
END $$;
SET LOCAL ROLE anon;
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM public.posts WHERE id=current_setting('privacy.public_id')::uuid) THEN RAISE EXCEPTION 'Public post hidden from guest'; END IF;
  IF EXISTS(SELECT 1 FROM public.posts WHERE id IN(current_setting('privacy.followers_id')::uuid,current_setting('privacy.private_id')::uuid)) THEN RAISE EXCEPTION 'Guest private/follower leak'; END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claim.role','authenticated',true), set_config('request.jwt.claim.sub',current_setting('privacy.viewer'),true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM public.posts WHERE id=current_setting('privacy.followers_id')::uuid) THEN RAISE EXCEPTION 'Follower RLS read denied'; END IF;
  IF EXISTS(SELECT 1 FROM public.posts WHERE id=current_setting('privacy.private_id')::uuid) THEN RAISE EXCEPTION 'Follower only-me leak'; END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claim.role','service_role',true);
INSERT INTO public.member_blocks(user_id,blocked_id) VALUES(current_setting('privacy.owner')::uuid,current_setting('privacy.viewer')::uuid);
SELECT set_config('request.jwt.claim.role','authenticated',true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM public.posts WHERE id IN(current_setting('privacy.public_id')::uuid,current_setting('privacy.followers_id')::uuid)) THEN RAISE EXCEPTION 'Blocked RLS read leaked'; END IF;
  IF public.privacy_post_action(current_setting('privacy.public_id')::uuid,'like') THEN RAISE EXCEPTION 'Blocked like allowed'; END IF;
  IF public.privacy_tag_allowed(current_setting('privacy.owner')::uuid,auth.uid()) THEN RAISE EXCEPTION 'Blocked mention allowed'; END IF;
END $$;
RESET ROLE;
ROLLBACK;