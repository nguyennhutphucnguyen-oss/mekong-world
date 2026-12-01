import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead(UI_COPY.en.u_3130514f2b, "Recover your MEKONG WORLD account with a secure email link, without entering a password or verification code."),
  component: Reset,
});
function Reset() {
 const uiCopy = useUiCopy();

  const { t, language, user, ready } = useMekong();
  return (
    <div className="page-width">
      <div className="auth-layout">
        <h1>{language === "en" ? uiCopy.u_3130514f2b : uiCopy.u_3130514f2b}</h1>
        <p role="status">{!ready ? t.loading : user ? (language === "en" ? uiCopy.u_f98dae001a : uiCopy.u_f98dae001a) : (language === "en" ? uiCopy.u_6c5ab5ccec : uiCopy.u_6c5ab5ccec)}</p>
        <Button asChild className="w-full" disabled={!ready}><Link to={user ? "/profile" : "/auth"}>{user ? t.profile : t.signIn}</Link></Button>
      </div>
    </div>
  );
}
