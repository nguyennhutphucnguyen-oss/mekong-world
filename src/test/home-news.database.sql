-- Rollback-only validation: no test post, follow, block or suspension survives.
DO $$
DECLARE a uuid := 'c8064cdb-a85f-4309-b522-bb9802a925f9'; b uuid := 'e4a7f422-e491-4e14-b518-ee653d15fb6d';
 ids uuid[] := ARRAY[]::uuid[]; new_id uuid; row_post public.posts; started timestamptz := clock_timestamp(); old_stamp timestamptz; old_revision integer; n integer;
BEGIN
 FOR i IN 1..12 LOOP
  INSERT INTO public.posts(user_id,body,is_share,is_feedback,status,audience) VALUES(a,'Rollback-only news test '||i,true,false,'pending','public') RETURNING posts.id INTO new_id;
  UPDATE public.posts SET status='published',moderation_decision='approve' WHERE posts.id=new_id;
  ids:=array_append(ids,new_id);
 END LOOP;
 SELECT count(*) INTO n FROM public.community_feed_page('latest',0,10,NULL); IF n<>10 THEN RAISE EXCEPTION 'FAIL ten-item page: %',n; END IF;
 SELECT post_id INTO new_id FROM public.community_feed_page('latest',0,10,NULL) LIMIT 1; IF new_id<>ids[12] THEN RAISE EXCEPTION 'FAIL newest-first publication order'; END IF;
 SELECT * INTO row_post FROM public.posts WHERE posts.id=ids[1]; old_stamp:=row_post.feed_published_at; old_revision:=row_post.revision;
 UPDATE public.posts SET feed_published_at='2099-01-01' WHERE posts.id=ids[1];
 SELECT * INTO row_post FROM public.posts WHERE posts.id=ids[1]; IF row_post.feed_published_at<>old_stamp OR row_post.revision<>old_revision OR row_post.status<>'published' THEN RAISE EXCEPTION 'FAIL timestamp spoof changed publication/revision'; END IF;
 IF NOT public.community_feed_eligible(row_post,'latest',NULL) THEN RAISE EXCEPTION 'FAIL public stranger visibility'; END IF;
 row_post.is_share:=false; row_post.is_gallery:=true; IF NOT public.community_feed_eligible(row_post,'latest',NULL) THEN RAISE EXCEPTION 'FAIL gallery type excluded'; END IF;
 row_post.is_gallery:=false; row_post.is_simple_moment:=true; IF NOT public.community_feed_eligible(row_post,'latest',NULL) THEN RAISE EXCEPTION 'FAIL moments excluded'; END IF;
 row_post.is_simple_moment:=false; row_post.is_flow:=true; IF NOT public.community_feed_eligible(row_post,'latest',NULL) THEN RAISE EXCEPTION 'FAIL Flow type excluded'; END IF;
 row_post.audience:='only_me'; IF public.community_feed_eligible(row_post,'latest',a) THEN RAISE EXCEPTION 'FAIL owner-only item entered global feed'; END IF;
 row_post.audience:='followers'; IF public.community_feed_eligible(row_post,'latest',NULL) OR public.community_feed_eligible(row_post,'following',NULL) THEN RAISE EXCEPTION 'FAIL stranger follower visibility'; END IF;
 INSERT INTO public.follows(follower_id,following_id) VALUES(b,a) ON CONFLICT DO NOTHING;
 IF NOT public.community_feed_eligible(row_post,'following',b) THEN RAISE EXCEPTION 'FAIL followed author missing'; END IF;
 row_post.is_draft:=true; IF public.community_feed_eligible(row_post,'following',b) THEN RAISE EXCEPTION 'FAIL draft visibility'; END IF; row_post.is_draft:=false;
 row_post.status:='pending'; IF public.community_feed_eligible(row_post,'following',b) THEN RAISE EXCEPTION 'FAIL moderation visibility'; END IF; row_post.status:='published'; row_post.audience:='public';
 INSERT INTO public.member_blocks(user_id,blocked_id) VALUES(b,a) ON CONFLICT DO NOTHING;
 IF public.community_feed_eligible(row_post,'latest',b) THEN RAISE EXCEPTION 'FAIL blocked author visible'; END IF;
 INSERT INTO public.account_controls(user_id,suspended,reason) VALUES(a,true,'Rollback-only test') ON CONFLICT(user_id) DO UPDATE SET suspended=true;
 IF public.community_feed_eligible(row_post,'latest',NULL) THEN RAISE EXCEPTION 'FAIL suspended author visible'; END IF;
 UPDATE public.account_controls SET suspended=false WHERE user_id=a;
 n:=public.community_feed_updates('latest',started); IF n<12 THEN RAISE EXCEPTION 'FAIL new-post counter'; END IF;
 SELECT count(*) INTO n FROM public.community_feed_page('latest',0,10,started) f WHERE f.post_id=ANY(ids); IF n<>0 THEN RAISE EXCEPTION 'FAIL frozen cursor included later publications'; END IF;
 RAISE EXCEPTION 'HOME_NEWS_TESTS_PASSED_ROLLED_BACK';
END $$;