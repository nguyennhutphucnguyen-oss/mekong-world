CREATE TABLE public.passport_points (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id), source_id uuid, kind text NOT NULL CHECK(kind IN ('earn','redeem')), amount integer NOT NULL CHECK(amount>0), reason text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(source_id,kind));
GRANT SELECT ON public.passport_points TO authenticated; GRANT ALL ON public.passport_points TO service_role;
ALTER TABLE public.passport_points ENABLE ROW LEVEL SECURITY;
CREATE POLICY points_owner_read ON public.passport_points FOR SELECT TO authenticated USING (user_id=(select auth.uid()) OR (select public.is_founder()));
CREATE INDEX passport_points_owner ON public.passport_points(user_id,created_at DESC);
CREATE TABLE public.passport_ranks (id text PRIMARY KEY, min bigint NOT NULL CHECK(min>=0 AND min<=1000000000), en text NOT NULL CHECK(length(en) BETWEEN 1 AND 60), vi text NOT NULL CHECK(length(vi) BETWEEN 1 AND 60), frame text NOT NULL CHECK(frame IN ('explorer','navigator','ambassador','legend')), active boolean NOT NULL DEFAULT true);
GRANT SELECT ON public.passport_ranks TO anon,authenticated; GRANT ALL ON public.passport_ranks TO service_role;
ALTER TABLE public.passport_ranks ENABLE ROW LEVEL SECURITY;
CREATE POLICY ranks_public_read ON public.passport_ranks FOR SELECT TO anon,authenticated USING (active);
INSERT INTO public.passport_ranks(id,min,en,vi,frame) VALUES ('explorer',0,'Explorer','Nhà khám phá','explorer'),('navigator',50,'River Navigator','Người lái đò','navigator'),('ambassador',150,'Mekong Ambassador','Đại sứ Mekong','ambassador'),('legend',300,'Delta Legend','Huyền thoại châu thổ','legend');
CREATE TABLE public.passport_badge_definitions (id text PRIMARY KEY CHECK(id IN ('founding_pioneer','founding_partner')), en text NOT NULL, vi text NOT NULL, active boolean NOT NULL DEFAULT false, min_points bigint NOT NULL DEFAULT 0 CHECK(min_points BETWEEN 0 AND 1000000000), require_business boolean NOT NULL DEFAULT false, criteria text NOT NULL DEFAULT '' CHECK(length(criteria)<=1000));
GRANT SELECT ON public.passport_badge_definitions TO authenticated; GRANT ALL ON public.passport_badge_definitions TO service_role;
ALTER TABLE public.passport_badge_definitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY badge_def_founder_read ON public.passport_badge_definitions FOR SELECT TO authenticated USING ((select public.is_founder()));
INSERT INTO public.passport_badge_definitions(id,en,vi,require_business) VALUES ('founding_pioneer','Founding Pioneer','Người tiên phong',false),('founding_partner','Founding Partner','Đối tác sáng lập',true);
CREATE TABLE public.passport_badge_awards (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES public.profiles(id),badge_id text NOT NULL REFERENCES public.passport_badge_definitions(id),evidence text NOT NULL CHECK(length(evidence) BETWEEN 10 AND 1000),awarded_by uuid NOT NULL,awarded_at timestamptz NOT NULL DEFAULT now(),revoked_at timestamptz,UNIQUE(user_id,badge_id));
GRANT SELECT ON public.passport_badge_awards TO authenticated; GRANT ALL ON public.passport_badge_awards TO service_role;
ALTER TABLE public.passport_badge_awards ENABLE ROW LEVEL SECURITY;
CREATE POLICY badge_owner_founder_read ON public.passport_badge_awards FOR SELECT TO authenticated USING(user_id=(select auth.uid()) OR (select public.is_founder()));
CREATE INDEX passport_badges_badge ON public.passport_badge_awards(badge_id);
CREATE FUNCTION public.passport_points_immutable() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN RAISE EXCEPTION 'Point History is append-only'; END $$;
CREATE TRIGGER passport_points_immutable BEFORE UPDATE OR DELETE ON public.passport_points FOR EACH ROW EXECUTE FUNCTION public.passport_points_immutable();
CREATE FUNCTION public.record_passport_points() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NEW.status='published' AND NEW.reward_eligible AND NOT ((NEW.is_gallery OR NEW.forum_country IS NOT NULL) AND coalesce(NEW.photo_provenance->>'source','')='external') THEN
INSERT INTO public.passport_points(user_id,source_id,kind,amount,reason) VALUES(NEW.user_id,NEW.id,'earn',10,'Eligible published contribution') ON CONFLICT(source_id,kind) DO NOTHING;
END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.record_passport_points() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER record_passport_points AFTER INSERT OR UPDATE OF status,reward_eligible ON public.posts FOR EACH ROW EXECUTE FUNCTION public.record_passport_points();
INSERT INTO public.passport_points(user_id,source_id,kind,amount,reason) SELECT user_id,id,'earn',10,'Existing eligible published contribution' FROM public.posts WHERE status='published' AND reward_eligible AND NOT ((is_gallery OR forum_country IS NOT NULL) AND coalesce(photo_provenance->>'source','')='external');
CREATE FUNCTION public.configure_passport_ranks(_ranks jsonb,_reason text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE r jsonb; previous bigint := -1; ids text[] := '{}'; before_rows jsonb; BEGIN
IF NOT public.is_founder() OR NOT public.account_is_active() THEN RAISE EXCEPTION 'Active founder required'; END IF;
IF length(trim(_reason)) NOT BETWEEN 10 AND 1000 OR jsonb_typeof(_ranks)<>'array' OR jsonb_array_length(_ranks) NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'Valid ranks and audit reason required'; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended('passport-config',0));
SELECT jsonb_agg(to_jsonb(t) ORDER BY min) INTO before_rows FROM public.passport_ranks t WHERE active;
FOR r IN SELECT * FROM jsonb_array_elements(_ranks) LOOP
IF (r->>'min')::bigint<=previous OR (previous=-1 AND (r->>'min')::bigint<>0) OR r->>'id'=ANY(ids) OR coalesce(r->>'id','') !~ '^[a-z][a-z0-9_-]{0,30}$' OR length(coalesce(r->>'en',''))  NOT BETWEEN 1 AND 60 OR length(coalesce(r->>'vi','')) NOT BETWEEN 1 AND 60 THEN RAISE EXCEPTION 'Unique named ranks must increase from zero'; END IF;
previous:=(r->>'min')::bigint; ids:=array_append(ids,r->>'id'); END LOOP;
UPDATE public.passport_ranks SET active=false WHERE NOT (id=ANY(ids));
FOR r IN SELECT * FROM jsonb_array_elements(_ranks) LOOP INSERT INTO public.passport_ranks(id,min,en,vi,frame,active) VALUES(r->>'id',(r->>'min')::bigint,r->>'en',r->>'vi',r->>'frame',true) ON CONFLICT(id) DO UPDATE SET min=excluded.min,en=excluded.en,vi=excluded.vi,frame=excluded.frame,active=true; END LOOP;
INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,details) VALUES(auth.uid(),'passport_ranks_configured','passport_ranks',jsonb_build_object('before',before_rows,'after',_ranks,'reason',_reason)); RETURN true; END $$;
REVOKE ALL ON FUNCTION public.configure_passport_ranks(jsonb,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.configure_passport_ranks(jsonb,text) TO authenticated;
CREATE FUNCTION public.configure_passport_badge(_badge jsonb,_reason text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE before_row jsonb; BEGIN
IF NOT public.is_founder() OR NOT public.account_is_active() THEN RAISE EXCEPTION 'Active founder required'; END IF;
IF length(trim(_reason)) NOT BETWEEN 10 AND 1000 OR ((_badge->>'active')::boolean AND length(trim(_badge->>'criteria'))<10) OR length(coalesce(_badge->>'en','')) NOT BETWEEN 1 AND 60 OR length(coalesce(_badge->>'vi','')) NOT BETWEEN 1 AND 60 THEN RAISE EXCEPTION 'Eligibility criteria and audit reason required'; END IF;
SELECT to_jsonb(t) INTO before_row FROM public.passport_badge_definitions t WHERE id=_badge->>'id' FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Unknown badge'; END IF;
UPDATE public.passport_badge_definitions SET en=_badge->>'en',vi=_badge->>'vi',active=(_badge->>'active')::boolean,min_points=(_badge->>'min_points')::bigint,require_business=(_badge->>'require_business')::boolean,criteria=_badge->>'criteria' WHERE id=_badge->>'id';
INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,details) VALUES(auth.uid(),'passport_badge_configured','passport_badge_definitions',jsonb_build_object('before',before_row,'after',_badge,'reason',_reason)); RETURN true; END $$;
REVOKE ALL ON FUNCTION public.configure_passport_badge(jsonb,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.configure_passport_badge(jsonb,text) TO authenticated;
CREATE FUNCTION public.award_passport_badge(_user uuid,_badge text,_revoke boolean,_reason text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE b public.passport_badge_definitions; earned bigint; BEGIN
IF NOT public.is_founder() OR NOT public.account_is_active() THEN RAISE EXCEPTION 'Active founder required'; END IF;
IF length(trim(_reason)) NOT BETWEEN 10 AND 1000 THEN RAISE EXCEPTION 'Evidence reason required'; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended(_user::text,0));
SELECT * INTO b FROM public.passport_badge_definitions WHERE id=_badge FOR SHARE; IF NOT FOUND THEN RAISE EXCEPTION 'Unknown badge'; END IF;
IF _revoke THEN UPDATE public.passport_badge_awards SET revoked_at=now() WHERE user_id=_user AND badge_id=_badge AND revoked_at IS NULL; IF NOT FOUND THEN RAISE EXCEPTION 'Active award unavailable'; END IF;
ELSE
IF NOT b.active OR length(trim(b.criteria))<10 OR EXISTS(SELECT 1 FROM public.account_controls WHERE user_id=_user AND suspended) THEN RAISE EXCEPTION 'Badge inactive or member suspended'; END IF;
SELECT coalesce(sum(amount),0) INTO earned FROM public.passport_points WHERE user_id=_user AND kind='earn';
IF earned<b.min_points OR (b.require_business AND NOT EXISTS(SELECT 1 FROM public.places WHERE owner_id=_user AND verified AND deleted_at IS NULL)) THEN RAISE EXCEPTION 'Member does not meet eligibility'; END IF;
INSERT INTO public.passport_badge_awards(user_id,badge_id,evidence,awarded_by) VALUES(_user,_badge,_reason,auth.uid()) ON CONFLICT(user_id,badge_id) DO UPDATE SET evidence=excluded.evidence,awarded_by=excluded.awarded_by,awarded_at=now(),revoked_at=NULL;
END IF;
INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) VALUES(auth.uid(),CASE WHEN _revoke THEN 'passport_badge_revoked' ELSE 'passport_badge_awarded' END,'profiles',_user,jsonb_build_object('badge',_badge,'evidence',_reason,'eligibility',to_jsonb(b))); RETURN true; END $$;
REVOKE ALL ON FUNCTION public.award_passport_badge(uuid,text,boolean,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.award_passport_badge(uuid,text,boolean,text) TO authenticated;
CREATE FUNCTION public.passport_identities(_users uuid[]) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
SELECT coalesce(jsonb_object_agg(p.id,jsonb_build_object('frame',r.frame,'en',r.en,'vi',r.vi,'badges',coalesce((SELECT jsonb_agg(jsonb_build_object('id',b.id,'en',b.en,'vi',b.vi)) FROM public.passport_badge_awards a JOIN public.passport_badge_definitions b ON b.id=a.badge_id WHERE a.user_id=p.id AND a.revoked_at IS NULL),'[]'::jsonb))),'{}'::jsonb)
FROM public.profiles p CROSS JOIN LATERAL (SELECT * FROM public.passport_ranks WHERE active AND min <= (SELECT coalesce(sum(amount),0) FROM public.passport_points WHERE user_id=p.id AND kind='earn') ORDER BY min DESC LIMIT 1) r
WHERE p.id=ANY(_users[1:200]) AND (p.id=auth.uid() OR (auth.uid() IS NOT NULL AND public.has_role(auth.uid(),'admin')) OR EXISTS(SELECT 1 FROM public.posts WHERE user_id=p.id AND status='published') OR EXISTS(SELECT 1 FROM public.comments c JOIN public.posts po ON po.id=c.post_id WHERE c.user_id=p.id AND c.status='published' AND po.status='published')); $$;
REVOKE ALL ON FUNCTION public.passport_identities(uuid[]) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.passport_identities(uuid[]) TO anon,authenticated;
CREATE FUNCTION public.my_passport() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT jsonb_build_object('lifetime',coalesce(sum(amount) FILTER(WHERE kind='earn'),0),'redeemable',greatest(0,coalesce(sum(amount) FILTER(WHERE kind='earn'),0)-coalesce(sum(amount) FILTER(WHERE kind='redeem'),0))) FROM public.passport_points WHERE user_id=auth.uid(); $$;
REVOKE ALL ON FUNCTION public.my_passport() FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.my_passport() TO authenticated;