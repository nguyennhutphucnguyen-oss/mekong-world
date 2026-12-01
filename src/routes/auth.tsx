import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { lovable } from "@/integrations/lovable";
import { completeBusinessGoogleSignIn } from "@/lib/mekong/business-signin.functions";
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
  const en = language === "en", navigate=Route.useNavigate(), complete=useServerFn(completeBusinessGoogleSignIn);
  useEffect(()=>{if(!user||sessionStorage.getItem("mekong-business-oauth")!=="pending")return; sessionStorage.removeItem("mekong-business-oauth"); void complete().then(result=>navigate({to:result.business?"/business":"/profile"})).catch(()=>setMessage(en?"Business sign-in could not be completed. Please retry.":"Chưa hoàn tất đăng nhập doanh nghiệp. Hãy thử lại."));},[user?.id]);
  async function google(){setBusy(true);setMessage("");sessionStorage.setItem("mekong-business-oauth","pending");try{const result=await lovable.auth.signInWithOAuth("google",{redirect_uri:`${window.location.origin}/auth`});if(result.error)throw result.error;}catch{sessionStorage.removeItem("mekong-business-oauth");setMessage(en?"Google business sign-in unavailable. Please retry.":"Chưa đăng nhập được doanh nghiệp bằng Google. Hãy thử lại.");}finally{setBusy(false);}}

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
        <Button variant="link" size="sm" className="w-full mt-4" disabled={busy} onClick={()=>void google()}><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>{en?"Business? Sign in with Google":"Doanh nghiệp? Đăng nhập bằng Google"}</Button>
        {message&&!admin&&<p role="alert" className="text-sm text-muted-foreground mt-3">{message}</p>}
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
