import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Flower2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMekong } from "@/components/mekong/context";
import { PiSignInButton } from "@/components/mekong/pi-signin";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/auth")({
  head: () => pageHead("Sign in with Pi", "Sign in to MEKONG WORLD with your verified Pi identity. No email account required for members."),
  component: Auth,
});
function Auth() {
  const { t, language, user } = useMekong();
  const en = language === "en";
  const [admin, setAdmin] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  async function submit(form: FormData) {
    setMessage(""); setBusy(true);
    try {
      const email = z.email().max(255).parse(String(form.get("email") ?? "").trim()).toLowerCase();
      // Discreet existing-founder recovery only; never create an email member account.
      if (email !== "nguyennhutphucnguyen@gmail.com") throw new Error("Use Pi for member sign-in.");
      const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/auth`, shouldCreateUser: false } });
      if (error) throw error;
      setMessage(en ? "Check your email for a secure admin sign-in link." : "Kiểm tra email để mở liên kết đăng nhập quản trị.");
    } catch {
      setMessage(en ? "Admin sign-in unavailable. Members should sign in with Pi." : "Chưa đăng nhập quản trị được. Thành viên hãy đăng nhập bằng Pi.");
    } finally { setBusy(false); }
  }
  return <div className="page-width"><div className="auth-layout">
    <Flower2 size={39} className="mx-auto text-primary mb-4"/>
    <h1>{en ? "Sign in with Pi" : "Đăng nhập bằng Pi"}</h1><p>{t.tagline}</p>
    <div className="form-panel mt-6"><PiSignInButton/>
      {user ? <Button asChild className="w-full mt-4"><Link to="/profile">{t.profile}</Link></Button> : <>
        <Button variant="link" size="sm" className="mt-6 text-muted-foreground" onClick={() => setAdmin(!admin)}>{en ? "Admin sign-in" : "Đăng nhập quản trị"}</Button>
        {admin && <form className="mt-3" onSubmit={e => { e.preventDefault(); void submit(new FormData(e.currentTarget)); }}>
          <div className="field"><label htmlFor="email">{t.email}</label><Input id="email" name="email" type="email" maxLength={255} required autoComplete="email"/></div>
          <Button variant="outline" className="w-full" disabled={busy}>{busy ? t.loading : en ? "Send admin sign-in link" : "Gửi liên kết quản trị"}</Button>
          {message && <p role="status" className="text-sm text-muted-foreground mt-3">{message}</p>}
        </form>}
      </>}
      <p className="muted-note mt-4"><Link to="/terms">{t.terms}</Link> · <Link to="/privacy">{t.privacy}</Link></p>
    </div>
  </div></div>;
}
