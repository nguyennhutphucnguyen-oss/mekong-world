import { BusinessGoogleSignIn } from "@/components/mekong/business-google-signin";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
  head: () => pageHead(UI_COPY.en.u_07e3774629, "Sign in to MEKONG WORLD with your verified Pi identity. No email account required for members."),
  component: Auth,
});
function Auth() {
 const uiCopy = useUiCopy();

  const { t, language, user } = useMekong();
  const en = language === "en";
  const [admin, setAdmin] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  useEffect(()=>{if(new URLSearchParams(window.location.search).get("recovery")==="1")setAdmin(true);},[]);
  async function submit(form: FormData) {
    setMessage(""); setBusy(true);
    try {
      const email = z.email().max(255).parse(String(form.get("email") ?? "").trim()).toLowerCase();
      // Discreet existing-founder recovery only; never create an email member account.
      if (email !== uiCopy.u_2832aac753) throw new Error(uiCopy.u_3935042d1b);
      const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/auth`, shouldCreateUser: false } });
      if (error) throw error;
      setMessage(en ? uiCopy.u_d54ceb0643 : uiCopy.u_d54ceb0643);
    } catch {
      setMessage(en ? uiCopy.u_fa73879c30 : uiCopy.u_fa73879c30);
    } finally { setBusy(false); }
  }
  return <div className="page-width"><div className="auth-layout">
    <Flower2 size={39} className="mx-auto text-primary mb-4"/>
    <h1>{en ? uiCopy.u_07e3774629 : uiCopy.u_07e3774629}</h1><p>{t.tagline}</p>
    <div className="form-panel mt-6"><PiSignInButton/>
      {user ? <Button asChild className="w-full mt-4"><Link to="/profile">{t.profile}</Link></Button> : <>
        <BusinessGoogleSignIn/>
        {message&&!admin&&<p role="alert" className="text-sm text-muted-foreground mt-3">{message}</p>}
        <Button variant="link" size="sm" className="mt-6 text-muted-foreground" onClick={() => setAdmin(!admin)}>{en ? uiCopy.u_1875cc50da : uiCopy.u_1875cc50da}</Button>
        {admin && <form className="mt-3" onSubmit={e => { e.preventDefault(); void submit(new FormData(e.currentTarget)); }}>
          <div className="field"><label htmlFor="email">{t.email}</label><Input id="email" name="email" type="email" maxLength={255} required autoComplete="email"/></div>
          <Button variant="outline" className="w-full" disabled={busy}>{busy ? t.loading : en ? uiCopy.u_8010868009 : uiCopy.u_8010868009}</Button>
          {message && <p role="status" className="text-sm text-muted-foreground mt-3">{message}</p>}
        </form>}
      </>}
      <p className="muted-note mt-4"><Link to="/terms">{t.terms}</Link> · <Link to="/privacy">{t.privacy}</Link></p>
    </div>
  </div></div>;
}
