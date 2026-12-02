import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { PiSignInButton } from "@/components/mekong/pi-signin";
import { PiSafetyCallout } from "@/components/mekong/pi-browser-open";
import { pageHead } from "@/lib/mekong/content";
import brandEmblem from "@/assets/brand/mekong-world-emblem.webp";
import { LoginPoster } from "@/components/mekong/login-poster";
import { useTempOwnerGoogleGuard } from "@/components/mekong/temp-owner-google";
export const Route = createFileRoute("/auth")({
  head: () => pageHead("MEKONG WORLD · Pi Sign-in", "Sign in to MEKONG WORLD exclusively through Pi Network. Customers and businesses use verified Pi identities."),
  component: Auth,
});
function Auth() {
  const { t, language, user } = useMekong();
  useTempOwnerGoogleGuard();
  if (!user) return <LoginPoster/>;
  return <div className="page-width"><div className="auth-layout">
    <img src={brandEmblem} width={88} height={88} alt="MEKONG WORLD" className="mx-auto mb-4 object-contain"/>
    <h1>{language === "en" ? "Continue with Pi Network" : "Tiếp tục với Pi Network"}</h1><p>{t.tagline}</p>
    <div className="form-panel mt-6 grid gap-4"><PiSignInButton/><PiSafetyCallout/>
      {user && <Button asChild className="w-full"><Link to="/profile">{t.profile}</Link></Button>}
      <p className="muted-note"><Link to="/terms">{t.terms}</Link> · <Link to="/privacy">{t.privacy}</Link></p>
    </div>
  </div></div>;
}
