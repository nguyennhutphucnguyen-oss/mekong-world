import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Flower2 } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMekong } from "@/components/mekong/context";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead(
      "Join the community",
      "Sign in securely to save places and share authentic Mekong Delta moments.",
    ),
  component: Auth,
});
function Auth() {
  const { t, language, user } = useMekong();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  async function submit(form: FormData) {
    setMessage("");
    setBusy(true);
    try {
      const email = z
        .email()
        .max(255)
        .parse(String(form.get("email") ?? "").trim());
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage(
          language === "en"
            ? "Check your email for a password reset link."
            : "Kiểm tra email để đặt lại mật khẩu.",
        );
        return;
      }
      const password = z.string().min(8).max(128).parse(form.get("password"));
      if (mode === "signup") {
        const username = z.string().trim().min(1).max(60).parse(form.get("username"));
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { username } },
        });
        if (error) throw error;
        setMessage(t.confirmation);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: "/profile" });
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Unable to sign in");
    } finally {
      setBusy(false);
    }
  }
  async function social(provider: "google" | "lovable") {
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) throw result.error;
      if (!result.redirected) await navigate({ to: "/profile" });
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Unable to sign in");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page-width">
      <div className="auth-layout">
        <Flower2 size={39} className="mx-auto text-primary mb-4" />
        <h1>{mode === "signup" ? t.signup : mode === "forgot" ? t.reset : t.login}</h1>
        <p>{t.tagline}</p>
        {user ? (
          <Button asChild className="w-full">
            <Link to="/profile">{t.profile}</Link>
          </Button>
        ) : (
          <div className="form-panel">
            {mode !== "forgot" && (
              <div className="auth-social">
                <Button
                  variant="outline"
                  className="google-button"
                  disabled={busy}
                  onClick={() => social("google")}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 2.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  {language === "en" ? "Continue with Google" : "Tiếp tục với Google"}
                </Button>
                <Button variant="outline" disabled={busy} onClick={() => social("lovable")}>
                  <LovableMark />
                  {language === "en" ? "Continue with Lovable" : "Tiếp tục với Lovable"}
                </Button>
                <span className="muted-note text-center">
                  {language === "en" ? "or continue with email" : "hoặc sử dụng email"}
                </span>
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit(new FormData(e.currentTarget));
              }}
            >
              {mode === "signup" && (
                <div className="field">
                  <label htmlFor="username">{t.username}</label>
                  <Input
                    id="username"
                    name="username"
                    maxLength={60}
                    required
                    autoComplete="nickname"
                  />
                </div>
              )}
              <div className="field">
                <label htmlFor="email">{t.email}</label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  maxLength={255}
                  required
                  autoComplete="email"
                />
              </div>
              {mode !== "forgot" && (
                <div className="field">
                  <label htmlFor="password">{t.password}</label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    minLength={8}
                    maxLength={128}
                    required
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  />
                </div>
              )}
              {message && (
                <p role="status" className="muted-note mb-4">
                  {message}
                </p>
              )}
              <Button disabled={busy} className="w-full">
                {busy
                  ? t.loading
                  : mode === "signup"
                    ? t.signup
                    : mode === "forgot"
                      ? t.reset
                      : t.signIn}
              </Button>
            </form>
            <Button
              variant="link"
              className="w-full mt-2"
              onClick={() => {
                setMode(mode === "signup" ? "login" : "signup");
                setMessage("");
              }}
            >
              {mode === "signup" ? t.signIn : t.signup}
            </Button>
            {mode === "login" && (
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setMode("forgot");
                  setMessage("");
                }}
              >
                {t.forgot}
              </Button>
            )}
            <p className="muted-note mt-3">
              <Link to="/terms">{t.terms}</Link> · <Link to="/privacy">{t.privacy}</Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
