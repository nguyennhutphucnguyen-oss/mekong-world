import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { House, Play, Plus, Languages, UserRound, ArrowLeft } from "lucide-react";
import brandEmblem from "@/assets/brand/mekong-world-emblem.webp";
import { PiSignInButton } from "./pi-signin";
import { NotificationBell } from "./notifications";
import { Button } from "@/components/ui/button";
import { useMekong } from "./context";
import { navigationWords } from "@/lib/mekong/languages";
import { HOME_TABS } from "@/lib/mekong/home-discovery";
const nav = [
  { to: HOME_TABS[0], key: "home", icon: House },
  { to: HOME_TABS[1], key: "flow", icon: Play },
  { to: HOME_TABS[2], key: "create", icon: Plus },
  { to: HOME_TABS[3], key: "translate", icon: Languages },
  { to: HOME_TABS[4], key: "profile", icon: UserRound },
] as const;
const TAB_ROOTS: readonly string[] = HOME_TABS;
export function Header() {
 const uiCopy = useUiCopy();

  const { t, preferredLanguage, language } = useMekong(), en = language === "en";
  const path = useRouterState({ select: (s) => s.location.pathname });
  const router = useRouter();
  const label = (key: typeof nav[number]["key"]) => key === "flow" ? uiCopy.u_86eff8eb78 : key === "translate" ? navigationWords(language).translate : key === "create" ? (en ? uiCopy.u_dc217fd06c : uiCopy.u_dc217fd06c) : key === "home" ? (en ? uiCopy.u_738a4cd148 : uiCopy.u_738a4cd148) : t[key];
  const active = (to: typeof HOME_TABS[number]) => path === to || (to !== "/" && path.startsWith(`${to}/`));
  const sub = path !== "/" && !TAB_ROOTS.includes(path);
  const back = () => {
    if (router.history.canGoBack()) { router.history.back(); return; }
    // Opened directly: go to the logical parent, never Home.
    const parts = window.location.pathname.split("/").filter(Boolean); parts.pop();
    void router.navigate({ to: parts.length ? `/${parts.join("/")}` : "/profile" });
  };
  return (
    <>
      <div className="hidden"><PiSignInButton automatic/></div>
      <header className="site-header">
        <div className="header-inner">
          <div className="header-start">
            {sub && <Button variant="ghost" size="icon" className="header-icon" aria-label={en ? uiCopy.u_8a09e03d20 : uiCopy.u_8a09e03d20} onClick={back}><ArrowLeft /></Button>}
            <Link to="/" className="brand">
              {!sub && <span className="brand-mark"><img src={brandEmblem} width={32} height={32} alt="" className="h-full w-full object-contain"/></span>}
              <span>{uiCopy.u_72a61c3465}<strong>{uiCopy.u_1a5db92679}</strong><small>{uiCopy.u_1b34623f1c}</small></span>
            </Link>
          </div>
          <nav className="desktop-nav" aria-label={uiCopy.u_f03700cd5e}>
            {nav.map(({ to, key, icon: Icon }) => (
              <Button asChild variant="ghost" key={to} className={`${active(to) ? "nav-active" : ""} ${key === "create" ? "nav-create" : ""}`}>
                <Link to={to} aria-current={active(to) ? "page" : undefined}><Icon />{label(key)}</Link>
              </Button>
            ))}
          </nav>
          <div className="header-tools"><NotificationBell /></div>
        </div>
      </header>
      <nav className="mobile-nav" aria-label={uiCopy.u_464ee7c2cd}>
        {nav.map(({ to, key, icon: Icon }) => (
          <Button asChild variant="ghost" key={to} className={`${active(to) ? "nav-active" : ""} ${key === "create" ? "nav-create" : ""}`}>
            <Link to={to} aria-current={active(to) ? "page" : undefined} aria-label={label(key)}>
              <Icon />
              <span>{label(key)}</span>
            </Link>
          </Button>
        ))}
      </nav>
    </>
  );
}
/** One line on desktop only; policy and settings links live in Profile. */
export function Footer() {
 const uiCopy = useUiCopy();

  const path = useRouterState({ select: s => s.location.pathname });
  if (path === "/flow" || path.startsWith("/flow/") || path === "/create") return null;
  return <footer className="site-footer"><small>{uiCopy.u_8e3de6d245}</small></footer>;
}
