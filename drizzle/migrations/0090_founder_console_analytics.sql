CREATE TABLE public.app_events (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('daily_active','first_signin','post_published','reaction','comment','follow','share','checkin','journey_design','quote_request','business_view','business_directions')),
  day date NOT NULL DEFAULT (now() AT TIME ZONE 'utc')::date,
  created_at timestamptz NOT NULL DEFAULT now(),
  country_code text,
  ref_id uuid
);
GRANT ALL ON public.app_events TO service_role;
GRANT USAGE ON SEQUENCE public.app_events_id_seq TO service_role;
ALTER TABLE public.app_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Founder reads app events" ON public.app_events FOR SELECT TO authenticated USING ((SELECT public.is_founder()));
GRANT SELECT ON public.app_events TO authenticated;
CREATE UNIQUE INDEX app_events_once_per_day ON public.app_events (user_id, day) WHERE type = 'daily_active';
CREATE UNIQUE INDEX app_events_first_signin ON public.app_events (user_id) WHERE type = 'first_signin';
CREATE INDEX app_events_type_day ON public.app_events (type, day);

CREATE TABLE public.analytics_daily (
  day date NOT NULL, metric text NOT NULL, dimension text NOT NULL DEFAULT '', value numeric NOT NULL DEFAULT 0,
  PRIMARY KEY (day, metric, dimension)
);
GRANT SELECT ON public.analytics_daily TO authenticated;
GRANT ALL ON public.analytics_daily TO service_role;
ALTER TABLE public.analytics_daily ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Founder reads analytics rollup" ON public.analytics_daily FOR SELECT TO authenticated USING ((SELECT public.is_founder()));

CREATE TABLE public.analytics_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id), monthly_ai_budget numeric CHECK (monthly_ai_budget IS NULL OR monthly_ai_budget >= 0),
  cost_per_design numeric NOT NULL DEFAULT 0.05 CHECK (cost_per_design >= 0), updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.analytics_settings (id) VALUES (true);
GRANT SELECT ON public.analytics_settings TO authenticated;
GRANT ALL ON public.analytics_settings TO service_role;
ALTER TABLE public.analytics_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Founder reads analytics settings" ON public.analytics_settings FOR SELECT TO authenticated USING ((SELECT public.is_founder()));

CREATE OR REPLACE FUNCTION public.log_app_event(_user uuid, _type text, _ref uuid DEFAULT NULL, _country text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _user IS NULL THEN RETURN; END IF;
  INSERT INTO public.app_events(user_id, type, ref_id, country_code) VALUES (_user, _type, _ref, _country) ON CONFLICT DO NOTHING;
END $$;
REVOKE EXECUTE ON FUNCTION public.log_app_event(uuid, text, uuid, text) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.account_active_touch()
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE ok boolean := public.account_is_active();
BEGIN
  IF ok THEN INSERT INTO public.app_events(user_id, type) VALUES (auth.uid(), 'daily_active') ON CONFLICT DO NOTHING; END IF;
  RETURN ok;
END $$;
REVOKE EXECUTE ON FUNCTION public.account_active_touch() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.account_active_touch() TO authenticated;

CREATE OR REPLACE FUNCTION public.app_events_trigger() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  CASE TG_TABLE_NAME
  WHEN 'posts' THEN IF NEW.status = 'published' AND NOT NEW.is_draft AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'published') THEN PERFORM public.log_app_event(NEW.user_id, 'post_published', NEW.id, NEW.forum_country); END IF;
  WHEN 'likes' THEN PERFORM public.log_app_event(NEW.user_id, 'reaction', NEW.post_id);
  WHEN 'comments' THEN IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'published') THEN PERFORM public.log_app_event(NEW.user_id, 'comment', NEW.post_id); END IF;
  WHEN 'follows' THEN PERFORM public.log_app_event(NEW.follower_id, 'follow', NEW.following_id);
  WHEN 'explorer_checkins' THEN PERFORM public.log_app_event(NEW.user_id, 'checkin', NEW.place_id, NEW.country_code);
  WHEN 'flight_quote_requests' THEN PERFORM public.log_app_event(NEW.user_id, 'quote_request', NEW.agent_place_id);
  WHEN 'business_insight_events' THEN IF NEW.user_id IS NOT NULL THEN PERFORM public.log_app_event(NEW.user_id, CASE WHEN NEW.kind = 'directions' THEN 'business_directions' ELSE 'business_view' END, NEW.place_id); END IF;
  WHEN 'pi_identity_links' THEN PERFORM public.log_app_event(NEW.user_id, 'first_signin');
  WHEN 'journey_ai_usage' THEN IF TG_OP = 'INSERT' OR NEW.designs > OLD.designs THEN PERFORM public.log_app_event(NEW.user_id, 'journey_design'); END IF;
  ELSE NULL;
  END CASE;
  RETURN NEW;
EXCEPTION WHEN others THEN RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.app_events_trigger() FROM public, anon, authenticated;
CREATE TRIGGER app_events_posts AFTER INSERT OR UPDATE OF status ON public.posts FOR EACH ROW EXECUTE FUNCTION public.app_events_trigger();
CREATE TRIGGER app_events_likes AFTER INSERT ON public.likes FOR EACH ROW EXECUTE FUNCTION public.app_events_trigger();
CREATE TRIGGER app_events_comments AFTER INSERT OR UPDATE OF status ON public.comments FOR EACH ROW EXECUTE FUNCTION public.app_events_trigger();
CREATE TRIGGER app_events_follows AFTER INSERT ON public.follows FOR EACH ROW EXECUTE FUNCTION public.app_events_trigger();
CREATE TRIGGER app_events_checkins AFTER INSERT ON public.explorer_checkins FOR EACH ROW EXECUTE FUNCTION public.app_events_trigger();
CREATE TRIGGER app_events_quotes AFTER INSERT ON public.flight_quote_requests FOR EACH ROW EXECUTE FUNCTION public.app_events_trigger();
CREATE TRIGGER app_events_biz AFTER INSERT ON public.business_insight_events FOR EACH ROW EXECUTE FUNCTION public.app_events_trigger();
CREATE TRIGGER app_events_pi AFTER INSERT ON public.pi_identity_links FOR EACH ROW EXECUTE FUNCTION public.app_events_trigger();
CREATE TRIGGER app_events_journey AFTER INSERT OR UPDATE OF designs ON public.journey_ai_usage FOR EACH ROW EXECUTE FUNCTION public.app_events_trigger();

CREATE OR REPLACE FUNCTION public.app_events_share() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.type = 'share' AND (TG_OP = 'INSERT' OR NEW.actor_count > OLD.actor_count) THEN PERFORM public.log_app_event(NEW.actor_id, 'share', NEW.post_id); END IF;
  RETURN NEW;
EXCEPTION WHEN others THEN RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.app_events_share() FROM public, anon, authenticated;
CREATE TRIGGER app_events_share AFTER INSERT OR UPDATE OF actor_count ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.app_events_share();

CREATE OR REPLACE FUNCTION public.founder_guard() RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN IF NOT public.is_founder() THEN RAISE EXCEPTION 'Founder permission required' USING ERRCODE = '42501'; END IF; END $$;

CREATE OR REPLACE FUNCTION public.founder_analytics_overview(_days int)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE s date; p date; r jsonb;
BEGIN
  PERFORM public.founder_guard();
  IF _days NOT IN (1,7,30) THEN RAISE EXCEPTION 'Invalid period'; END IF;
  s := current_date - (_days - 1); p := s - _days;
  r := jsonb_build_object(
    'active', jsonb_build_array((SELECT count(DISTINCT user_id) FROM app_events WHERE day >= s), (SELECT count(DISTINCT user_id) FROM app_events WHERE day >= p AND day < s)),
    'new_users', jsonb_build_array((SELECT count(*) FROM auth.users WHERE created_at::date >= s), (SELECT count(*) FROM auth.users WHERE created_at::date >= p AND created_at::date < s)),
    'posts', jsonb_build_array((SELECT count(*) FROM posts WHERE status='published' AND NOT is_draft AND created_at::date >= s), (SELECT count(*) FROM posts WHERE status='published' AND NOT is_draft AND created_at::date >= p AND created_at::date < s)),
    'reactions', jsonb_build_array((SELECT count(*) FROM likes WHERE created_at::date >= s), (SELECT count(*) FROM likes WHERE created_at::date >= p AND created_at::date < s)),
    'comments', jsonb_build_array((SELECT count(*) FROM comments WHERE status='published' AND created_at::date >= s), (SELECT count(*) FROM comments WHERE status='published' AND created_at::date >= p AND created_at::date < s)),
    'checkins', jsonb_build_array((SELECT count(*) FROM explorer_checkins WHERE created_at::date >= s), (SELECT count(*) FROM explorer_checkins WHERE created_at::date >= p AND created_at::date < s)),
    'journeys', jsonb_build_array((SELECT coalesce(sum(designs),0) FROM journey_ai_usage WHERE day >= s), (SELECT coalesce(sum(designs),0) FROM journey_ai_usage WHERE day >= p AND day < s)),
    'quotes', jsonb_build_array((SELECT count(*) FROM flight_quote_requests WHERE created_at::date >= s), (SELECT count(*) FROM flight_quote_requests WHERE created_at::date >= p AND created_at::date < s)),
    'new_businesses', jsonb_build_array((SELECT count(*) FROM places WHERE is_business AND NOT is_demo AND created_at::date >= s), (SELECT count(*) FROM places WHERE is_business AND NOT is_demo AND created_at::date >= p AND created_at::date < s)),
    'series', (SELECT coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'active', (SELECT count(DISTINCT user_id) FROM app_events e WHERE e.day = d::date), 'new', (SELECT count(*) FROM auth.users u WHERE u.created_at::date = d::date)) ORDER BY d), '[]') FROM generate_series(current_date - 29, current_date, '1 day') d),
    'queues', jsonb_build_object(
      'businesses', (SELECT count(*) FROM places WHERE is_business AND NOT verified AND deleted_at IS NULL AND NOT is_demo AND coalesce(listing_decision,'review') <> 'reject'),
      'moderation', (SELECT count(*) FROM posts WHERE status='pending' AND NOT is_draft) + (SELECT count(*) FROM comments WHERE status='pending'),
      'reports', (SELECT count(*) FROM reports WHERE NOT resolved),
      'checkins', (SELECT count(*) FROM explorer_checkins WHERE status NOT IN ('verified','revoked','rejected')),
      'jobs', (SELECT count(*) FROM exchange_rate_cache WHERE fiat_error IS NOT NULL OR pi_error IS NOT NULL) + (SELECT count(*) FROM travel_weather_cache WHERE error IS NOT NULL AND checked_at > now() - interval '1 day')));
  RETURN r;
END $$;

CREATE OR REPLACE FUNCTION public.founder_analytics_users(_days int)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE s date; p date;
BEGIN
  PERFORM public.founder_guard();
  IF _days NOT IN (1,7,30) THEN RAISE EXCEPTION 'Invalid period'; END IF;
  s := current_date - (_days - 1); p := s - _days;
  RETURN (WITH firsts AS (SELECT user_id, min(verified_at) AS at FROM pi_identity_links GROUP BY user_id HAVING min(verified_at)::date >= s),
    active AS (SELECT DISTINCT user_id FROM app_events WHERE day >= s),
    prev AS (SELECT DISTINCT user_id FROM app_events WHERE day >= p AND day < s),
    ranks AS (SELECT a.user_id, (SELECT count(DISTINCT coalesce(c.canonical_key, c.place_id::text)) FROM explorer_checkins c WHERE c.user_id = a.user_id AND c.status = 'verified') AS n FROM active a)
  SELECT jsonb_build_object(
    'funnel', jsonb_build_array(
      (SELECT count(*) FROM firsts),
      (SELECT count(*) FROM firsts f WHERE EXISTS (SELECT 1 FROM posts x WHERE x.user_id = f.user_id AND x.status='published' AND NOT x.is_draft)),
      (SELECT count(*) FROM firsts f WHERE EXISTS (SELECT 1 FROM likes x WHERE x.user_id = f.user_id) OR EXISTS (SELECT 1 FROM comments x WHERE x.user_id = f.user_id) OR EXISTS (SELECT 1 FROM follows x WHERE x.follower_id = f.user_id)),
      (SELECT count(*) FROM firsts f WHERE EXISTS (SELECT 1 FROM app_events e WHERE e.user_id = f.user_id AND e.type='daily_active' AND e.day >= f.at::date + 7))),
    'active', (SELECT count(*) FROM active),
    'returning', (SELECT count(*) FROM active a WHERE a.user_id IN (SELECT user_id FROM prev)),
    'countries', (SELECT coalesce(jsonb_agg(t), '[]') FROM (SELECT coalesce(nullif(pr.country,''),'?') AS country, count(*) AS n FROM active a LEFT JOIN profiles pr ON pr.id = a.user_id GROUP BY 1 ORDER BY 2 DESC LIMIT 10) t),
    'ranks', (SELECT jsonb_build_array(count(*) FILTER (WHERE n < 10), count(*) FILTER (WHERE n >= 10 AND n < 30), count(*) FILTER (WHERE n >= 30 AND n < 50), count(*) FILTER (WHERE n >= 50 AND n < 100), count(*) FILTER (WHERE n >= 100 AND n < 200), count(*) FILTER (WHERE n >= 200 AND n < 300), count(*) FILTER (WHERE n >= 300)) FROM ranks),
    'new_in_period', (SELECT count(*) FROM active a JOIN auth.users u ON u.id = a.user_id WHERE u.created_at::date >= s),
    'top', (SELECT coalesce(jsonb_agg(t), '[]') FROM (SELECT pr.id, pr.username, pr.handle,
        (SELECT count(*) FROM posts x WHERE x.user_id = pr.id AND x.status='published' AND NOT x.is_draft AND x.created_at::date >= s) AS posts,
        (SELECT count(*) FROM likes l JOIN posts x ON x.id = l.post_id WHERE x.user_id = pr.id AND l.created_at::date >= s) AS reactions,
        (SELECT count(*) FROM explorer_checkins c WHERE c.user_id = pr.id AND c.created_at::date >= s) AS checkins
      FROM profiles pr WHERE pr.id IN (SELECT user_id FROM active) ORDER BY 4 DESC, 5 DESC, 6 DESC LIMIT 10) t)));
END $$;

CREATE OR REPLACE FUNCTION public.founder_user_search(_q text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.founder_guard();
  RETURN (SELECT coalesce(jsonb_agg(t), '[]') FROM (SELECT id, username, handle, country FROM profiles
    WHERE length(trim(_q)) >= 2 AND (username ILIKE '%' || replace(replace(trim(_q),'%',''),'_','\_') || '%' OR handle ILIKE '%' || replace(replace(trim(_q),'%',''),'_','\_') || '%') ORDER BY username LIMIT 20) t);
END $$;

CREATE OR REPLACE FUNCTION public.founder_user_detail(_user uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.founder_guard();
  INSERT INTO admin_audit_logs(actor_id, action, entity_type, entity_id, details) VALUES (auth.uid(), 'founder_user_view', 'profiles', _user, '{}'::jsonb);
  RETURN (SELECT jsonb_build_object(
    'profile', (SELECT jsonb_build_object('id', id, 'username', username, 'handle', handle, 'country', country, 'bio', bio) FROM profiles WHERE id = _user),
    'joined', (SELECT created_at FROM auth.users WHERE id = _user),
    'suspended', coalesce((SELECT suspended FROM account_controls WHERE user_id = _user), false),
    'pi', EXISTS (SELECT 1 FROM pi_identity_links WHERE user_id = _user),
    'counts', jsonb_build_object('posts', (SELECT count(*) FROM posts WHERE user_id = _user AND NOT is_draft), 'comments', (SELECT count(*) FROM comments WHERE user_id = _user),
      'reactions', (SELECT count(*) FROM likes WHERE user_id = _user), 'checkins', (SELECT count(*) FROM explorer_checkins WHERE user_id = _user),
      'journeys', (SELECT count(*) FROM journeys WHERE user_id = _user), 'quotes', (SELECT count(*) FROM flight_quote_requests WHERE user_id = _user), 'reports', (SELECT count(*) FROM reports WHERE user_id = _user)),
    'timeline', (SELECT coalesce(jsonb_agg(t ORDER BY t.at DESC), '[]') FROM (
      (SELECT 'post' AS kind, created_at AS at, status AS note FROM posts WHERE user_id = _user AND NOT is_draft ORDER BY created_at DESC LIMIT 10)
      UNION ALL (SELECT 'comment', created_at, status FROM comments WHERE user_id = _user ORDER BY created_at DESC LIMIT 10)
      UNION ALL (SELECT 'reaction', created_at, reaction::text FROM likes WHERE user_id = _user ORDER BY created_at DESC LIMIT 10)
      UNION ALL (SELECT 'checkin', created_at, status FROM explorer_checkins WHERE user_id = _user ORDER BY created_at DESC LIMIT 10)
      UNION ALL (SELECT 'quote', created_at, status FROM flight_quote_requests WHERE user_id = _user ORDER BY created_at DESC LIMIT 5)
      UNION ALL (SELECT 'report', created_at, CASE WHEN resolved THEN 'resolved' ELSE 'open' END FROM reports WHERE user_id = _user ORDER BY created_at DESC LIMIT 5)) t)));
END $$;

CREATE OR REPLACE FUNCTION public.founder_analytics_content(_days int)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE s date;
BEGIN
  PERFORM public.founder_guard();
  IF _days NOT IN (1,7,30) THEN RAISE EXCEPTION 'Invalid period'; END IF;
  s := current_date - (_days - 1);
  RETURN jsonb_build_object(
    'per_day', (SELECT coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'posts', (SELECT count(*) FROM posts x WHERE NOT x.is_draft AND x.created_at::date = d::date)) ORDER BY d), '[]') FROM generate_series(current_date - 29, current_date, '1 day') d),
    'moderation', (SELECT jsonb_build_object('approved', count(*) FILTER (WHERE status='published'), 'rejected', count(*) FILTER (WHERE status IN ('hidden','rejected')), 'pending', count(*) FILTER (WHERE status='pending')) FROM posts WHERE NOT is_draft AND created_at::date >= s),
    'reports', (SELECT count(*) FROM reports WHERE NOT resolved),
    'top_posts', (SELECT coalesce(jsonb_agg(t), '[]') FROM (SELECT x.id, left(coalesce(x.body,''), 80) AS body, pr.username, count(l.*) AS reactions FROM likes l JOIN posts x ON x.id = l.post_id AND x.status='published' LEFT JOIN profiles pr ON pr.id = x.user_id WHERE l.created_at::date >= s GROUP BY x.id, pr.username ORDER BY 4 DESC LIMIT 10) t),
    'top_countries', (SELECT coalesce(jsonb_agg(t), '[]') FROM (SELECT country_code, count(*) AS n FROM explorer_checkins WHERE country_code IS NOT NULL AND created_at::date >= s GROUP BY 1 ORDER BY 2 DESC LIMIT 10) t),
    'top_places', (SELECT coalesce(jsonb_agg(t), '[]') FROM (SELECT coalesce(pl.name, rp.name, c.locality, '?') AS name, count(*) AS n FROM explorer_checkins c LEFT JOIN places pl ON pl.id = c.place_id LEFT JOIN reference_places rp ON rp.id = c.reference_id WHERE c.created_at::date >= s GROUP BY 1 ORDER BY 2 DESC LIMIT 10) t));
END $$;

CREATE OR REPLACE FUNCTION public.founder_analytics_business()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.founder_guard();
  RETURN (WITH b AS (SELECT p.*, CASE WHEN p.verified THEN 'approved' WHEN p.listing_decision = 'reject' THEN 'rejected' ELSE 'pending' END AS st FROM places p WHERE p.is_business AND p.deleted_at IS NULL AND NOT p.is_demo)
  SELECT jsonb_build_object(
    'counts', jsonb_build_object('registered', (SELECT count(*) FROM b), 'pending', (SELECT count(*) FROM b WHERE st='pending'), 'approved', (SELECT count(*) FROM b WHERE st='approved'), 'rejected', (SELECT count(*) FROM b WHERE st='rejected')),
    'by_category', (SELECT coalesce(jsonb_agg(t), '[]') FROM (SELECT coalesce(c.name_vi, c.name, '?') AS name_vi, coalesce(c.name, '?') AS name, count(*) AS n FROM b LEFT JOIN place_categories c ON c.id = b.category_id GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 10) t),
    'by_city', (SELECT coalesce(jsonb_agg(t), '[]') FROM (SELECT coalesce(nullif(city,''),'?') AS city, count(*) AS n FROM b GROUP BY 1 ORDER BY 2 DESC LIMIT 10) t),
    'rows', (SELECT coalesce(jsonb_agg(t), '[]') FROM (SELECT b.id, b.name, b.city, b.st AS status,
        (SELECT count(*) FROM business_insight_events e WHERE e.place_id = b.id AND e.kind='view' AND e.day >= current_date - 29) AS views,
        (SELECT count(*) FROM business_insight_events e WHERE e.place_id = b.id AND e.kind='directions' AND e.day >= current_date - 29) AS directions,
        (SELECT count(*) FROM favorites f WHERE f.place_id = b.id) AS saves, b.reliable_rating AS rating,
        (SELECT count(*) FROM flight_quote_requests q WHERE q.agent_place_id = b.id) AS quotes,
        (SELECT count(*) FILTER (WHERE q.status <> 'requested') FROM flight_quote_requests q WHERE q.agent_place_id = b.id) AS replied
      FROM b ORDER BY b.updated_at DESC LIMIT 100) t)));
END $$;

CREATE OR REPLACE FUNCTION public.founder_analytics_travel()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.founder_guard();
  RETURN jsonb_build_object(
    'per_day', (SELECT coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'designs', (SELECT coalesce(sum(designs),0) FROM journey_ai_usage u WHERE u.day = d::date)) ORDER BY d), '[]') FROM generate_series(current_date - 29, current_date, '1 day') d),
    'month_designs', (SELECT coalesce(sum(designs),0) FROM journey_ai_usage WHERE day >= date_trunc('month', current_date)::date),
    'cache_entries', (SELECT count(*) FROM journey_ai_cache WHERE expires_at > now()),
    'routes', (SELECT coalesce(jsonb_agg(t), '[]') FROM (SELECT coalesce(nationality,'?') AS origin, coalesce(destination_country,'?') AS destination, count(*) AS n FROM journeys GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 10) t),
    'settings', (SELECT jsonb_build_object('budget', monthly_ai_budget, 'cost', cost_per_design) FROM analytics_settings));
END $$;

CREATE OR REPLACE FUNCTION public.founder_set_ai_budget(_budget numeric, _cost numeric)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.founder_guard();
  IF (_budget IS NOT NULL AND _budget < 0) OR _cost IS NULL OR _cost < 0 THEN RAISE EXCEPTION 'Invalid budget'; END IF;
  UPDATE analytics_settings SET monthly_ai_budget = _budget, cost_per_design = _cost, updated_at = now() WHERE id;
  INSERT INTO admin_audit_logs(actor_id, action, entity_type, entity_id, details) VALUES (auth.uid(), 'founder_ai_budget', 'analytics_settings', NULL, jsonb_build_object('budget', _budget, 'cost', _cost));
END $$;

CREATE OR REPLACE FUNCTION public.founder_analytics_system()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.founder_guard();
  RETURN jsonb_build_object(
    'rates', (SELECT jsonb_build_object('checked_at', max(checked_at), 'fiat_error', bool_or(fiat_error IS NOT NULL), 'pi_error', bool_or(pi_error IS NOT NULL)) FROM exchange_rate_cache),
    'weather', (SELECT jsonb_build_object('checked_at', max(checked_at), 'errors', count(*) FILTER (WHERE error IS NOT NULL AND checked_at > now() - interval '1 day')) FROM travel_weather_cache),
    'knowledge', (SELECT jsonb_build_object('checked_at', max(last_request_at)) FROM reference_sync_providers),
    'rollup', (SELECT max(day) FROM analytics_daily),
    'security', (SELECT coalesce(jsonb_agg(t), '[]') FROM (SELECT action, created_at FROM pi_security_events ORDER BY created_at DESC LIMIT 10) t));
END $$;

CREATE OR REPLACE FUNCTION public.rollup_analytics_daily(_day date DEFAULT current_date - 1)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO analytics_daily(day, metric, dimension, value)
  SELECT _day, type, '', count(DISTINCT CASE WHEN type = 'daily_active' THEN user_id END) + count(*) FILTER (WHERE type <> 'daily_active') FROM app_events WHERE day = _day GROUP BY type
  ON CONFLICT (day, metric, dimension) DO UPDATE SET value = EXCLUDED.value;
END $$;
REVOKE EXECUTE ON FUNCTION public.rollup_analytics_daily(date) FROM public, anon, authenticated;

DO $g$ DECLARE f text; BEGIN
  FOREACH f IN ARRAY ARRAY['founder_analytics_overview(int)','founder_analytics_users(int)','founder_user_search(text)','founder_user_detail(uuid)','founder_analytics_content(int)','founder_analytics_business()','founder_analytics_travel()','founder_set_ai_budget(numeric,numeric)','founder_analytics_system()','founder_guard()'] LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%s FROM public, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', f);
  END LOOP;
END $g$;

SELECT cron.schedule('analytics-daily-rollup', '15 0 * * *', 'SELECT public.rollup_analytics_daily()');