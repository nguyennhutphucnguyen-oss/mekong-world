-- Rollback-only checks for Chia sẻ privacy, pins, polls, reshares and country chat.
-- Uses two existing non-owner accounts (:a author, :b viewer); the final exception rolls everything back.
DO $$
DECLARE
  a uuid := 'c8064cdb-a85f-4309-b522-bb9802a925f9'; b uuid := 'e4a7f422-e491-4e14-b518-ee653d15fb6d';
  pub uuid := gen_random_uuid(); fol uuid := gen_random_uuid(); me uuid := gen_random_uuid(); x uuid := gen_random_uuid(); pl uuid := gen_random_uuid();
  n int; ok boolean; r jsonb;
BEGIN
  INSERT INTO public.posts(id,user_id,body,status,is_share,audience) VALUES
    (pub,a,'t public','pending',true,'public'),(fol,a,'t followers','pending',true,'followers'),(me,a,'t only me','pending',true,'only_me'),(x,a,'t extra','pending',true,'public');
  INSERT INTO public.posts(id,user_id,body,status,is_share,audience,poll) VALUES(pl,a,'t poll','pending',true,'public','{"options":["A","B"],"ends_at":null}');
  UPDATE public.posts SET audience='followers' WHERE id=fol; UPDATE public.posts SET audience='only_me' WHERE id=me;
  UPDATE public.posts SET status='published' WHERE id IN (pub,fol,me,x,pl);
  DELETE FROM public.follows WHERE follower_id=b AND following_id=a;
  -- privacy as B (not following)
  PERFORM set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO n FROM public.posts WHERE id IN (pub,fol,me);
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL privacy non-follower saw % posts', n; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.community_feed('for_you',0,30) f WHERE f.post_id=pub) THEN RAISE EXCEPTION 'FAIL public post missing from Home feed'; END IF;
  IF EXISTS (SELECT 1 FROM public.community_feed('for_you',0,30) f WHERE f.post_id IN (fol,me)) THEN RAISE EXCEPTION 'FAIL private post in Home feed'; END IF;
  -- reshare card reads the original with the viewer session: only-me original stays hidden
  IF EXISTS (SELECT 1 FROM public.posts WHERE id=me) THEN RAISE EXCEPTION 'FAIL reshare exposes only-me original'; END IF;
  -- poll: one vote, results only after voting
  r := public.poll_results(pl); IF r->'counts' <> 'null'::jsonb THEN RAISE EXCEPTION 'FAIL results visible before vote'; END IF;
  ok := public.vote_poll(pl,0); IF NOT ok THEN RAISE EXCEPTION 'FAIL first vote'; END IF;
  ok := public.vote_poll(pl,1); IF ok THEN RAISE EXCEPTION 'FAIL second vote accepted'; END IF;
  r := public.poll_results(pl); IF (r->>'total')::int <> 1 OR (r->'counts'->>0)::int <> 1 THEN RAISE EXCEPTION 'FAIL poll counts %', r; END IF;
  -- chat writes only via server
  BEGIN INSERT INTO public.country_chat_messages(country,user_id,body) VALUES('VN',b,'hi'); RAISE EXCEPTION 'FAIL direct chat insert allowed';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  EXECUTE 'RESET ROLE';
  INSERT INTO public.follows(follower_id,following_id) VALUES(b,a);
  PERFORM set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO n FROM public.posts WHERE id IN (pub,fol,me);
  IF n <> 2 THEN RAISE EXCEPTION 'FAIL follower saw % posts', n; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.community_feed('following',0,30) f WHERE f.post_id=fol) THEN RAISE EXCEPTION 'FAIL following feed missing follower post'; END IF;
  -- profile list (same row as Home)
  IF NOT EXISTS (SELECT 1 FROM public.posts WHERE user_id=a AND is_share AND id=pub) THEN RAISE EXCEPTION 'FAIL profile list missing Home post'; END IF;
  EXECUTE 'RESET ROLE';
  -- pins as A: max 3
  PERFORM set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  DELETE FROM public.post_pins WHERE user_id=a;
  INSERT INTO public.post_pins(post_id,user_id) VALUES(pub,a),(fol,a),(me,a);
  BEGIN INSERT INTO public.post_pins(post_id,user_id) VALUES(x,a); RAISE EXCEPTION 'FAIL fourth pin allowed';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM NOT LIKE '%at most 3%' THEN RAISE; END IF; END;
  BEGIN INSERT INTO public.post_pins(post_id,user_id) VALUES(pub,b); RAISE EXCEPTION 'FAIL pin for another user';
  EXCEPTION WHEN insufficient_privilege OR raise_exception OR unique_violation THEN IF SQLERRM LIKE 'FAIL%' THEN RAISE; END IF; END;
  EXECUTE 'RESET ROLE';
  -- chat rate limit
  INSERT INTO public.country_chat_messages(country,user_id,body) VALUES('VN',a,'one');
  BEGIN INSERT INTO public.country_chat_messages(country,user_id,body) VALUES('VN',a,'two'); RAISE EXCEPTION 'FAIL chat rate limit';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM NOT LIKE '%wait%' THEN RAISE; END IF; END;
  RAISE EXCEPTION 'TESTS_PASSED';
END $$;
