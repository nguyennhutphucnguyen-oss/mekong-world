ALTER TABLE public.preview_test_accounts ADD COLUMN login_username text, ADD COLUMN enabled boolean NOT NULL DEFAULT true;
ALTER TABLE public.preview_test_accounts DROP CONSTRAINT preview_test_accounts_slot_check;
ALTER TABLE public.preview_test_accounts ADD CONSTRAINT preview_test_accounts_slot_check CHECK(slot>0);
ALTER TABLE public.preview_test_accounts ADD CONSTRAINT preview_test_accounts_username_check CHECK(login_username IS NULL OR login_username ~ '^[a-z0-9_]{3,32}$');
CREATE UNIQUE INDEX preview_test_username_unique ON public.preview_test_accounts(lower(login_username)) WHERE login_username IS NOT NULL;
COMMENT ON COLUMN public.preview_test_accounts.login_username IS 'TEMPORARY preview-only credentials; password is stored only by Cloud Auth. Remove credential access before submission.';
CREATE TABLE public.preview_test_login_attempts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),created_at timestamptz NOT NULL DEFAULT now(),login_key text NOT NULL,origin_host text NOT NULL,admitted boolean NOT NULL DEFAULT false,outcome text NOT NULL DEFAULT 'pending' CHECK(outcome IN('pending','refused','locked','failed','success')));
GRANT ALL ON public.preview_test_login_attempts TO service_role;
ALTER TABLE public.preview_test_login_attempts ENABLE ROW LEVEL SECURITY;
CREATE INDEX preview_test_login_key_created ON public.preview_test_login_attempts(login_key,created_at DESC);
CREATE OR REPLACE FUNCTION public.reserve_test_password_login(_key text,_host text,_permitted boolean) RETURNS TABLE(attempt_id uuid,admitted boolean) LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE permit boolean:=false;attempt uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('mekong-test-password:'||_key));
 IF _permitted THEN SELECT count(*)<5 INTO permit FROM public.preview_test_login_attempts WHERE login_key=_key AND admitted AND created_at>now()-interval '10 minutes'; END IF;
 INSERT INTO public.preview_test_login_attempts(login_key,origin_host,admitted,outcome) VALUES(left(_key,128),left(_host,253),permit,CASE WHEN NOT _permitted THEN 'refused' WHEN NOT permit THEN 'locked' ELSE 'pending' END) RETURNING id INTO attempt;
 RETURN QUERY SELECT attempt,permit;
END $$;
REVOKE ALL ON FUNCTION public.reserve_test_password_login(text,text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_test_password_login(text,text,boolean) TO service_role;
CREATE OR REPLACE FUNCTION public.preview_test_session_allowed() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.preview_test_sessions s JOIN public.preview_test_accounts a ON a.user_id=s.user_id WHERE a.enabled AND a.is_test AND s.user_id=auth.uid() AND s.session_id=public.current_mekong_session_id() AND s.expires_at>now()); $$;
REVOKE ALL ON FUNCTION public.preview_test_session_allowed() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.preview_test_session_allowed() TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.guard_test_account_role() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF NEW.role<>'user' AND public.account_is_test(NEW.user_id) THEN RAISE EXCEPTION 'Test customers cannot hold administrator roles' USING ERRCODE='42501'; END IF;RETURN NEW;END $$;
CREATE TRIGGER test_account_role_guard BEFORE INSERT OR UPDATE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.guard_test_account_role();
CREATE OR REPLACE FUNCTION public.guard_test_account_identity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF NEW.user_id IS NOT NULL AND (EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=NEW.user_id AND role<>'user') OR EXISTS(SELECT 1 FROM public.pi_identity_links WHERE user_id=NEW.user_id)) THEN RAISE EXCEPTION 'Only isolated test customers can be assigned' USING ERRCODE='42501'; END IF;RETURN NEW;END $$;
CREATE TRIGGER test_account_identity_guard BEFORE INSERT OR UPDATE OF user_id ON public.preview_test_accounts FOR EACH ROW EXECUTE FUNCTION public.guard_test_account_identity();