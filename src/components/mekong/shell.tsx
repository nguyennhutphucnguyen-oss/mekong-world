import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { Flower2, House, Play, Plus, Languages, UserRound, ArrowLeft } from "lucide-react";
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
  const { t, preferredLanguage, language } = useMekong(), en = language === "en";
  const path = useRouterState({ select: (s) => s.location.pathname });
  const router = useRouter();
  const label = (key: typeof nav[number]["key"]) => key === "flow" ? "Flow" : key === "translate" ? navigationWords(preferredLanguage).translate : key === "create" ? (en ? "Post" : "Đăng") : key === "home" ? (en ? "Home" : "Trang chủ") : t[key];
  const active = (to: typeof HOME_TABS[number]) => path === to || (to !== "/" && path.startsWith(`${to}/`));
  const sub = path !== "/" && !TAB_ROOTS.includes(path);
  const back = () => { if (window.history.length > 1) router.history.back(); else void router.navigate({ to: "/" }); };
  return (
    <>
      <div className="hidden"><PiSignInButton automatic/></div>
      <header className="site-header">
        <div className="header-inner">
          <div className="header-start">
            {sub && <Button variant="ghost" size="icon" className="header-icon" aria-label={en ? "Back" : "Quay lại"} onClick={back}><ArrowLeft /></Button>}
            <Link to="/" className="brand">
              {!sub && <span className="brand-mark"><Flower2 /></span>}
              <span>MEKONG <strong>WORLD</strong><small>From Mekong to the World</small></span>
            </Link>
          </div>
          <nav className="desktop-nav" aria-label="Main navigation">
            {nav.map(({ to, key, icon: Icon }) => (
              <Button asChild variant="ghost" key={to} className={`${active(to) ? "nav-active" : ""} ${key === "create" ? "nav-create" : ""}`}>
                <Link to={to} aria-current={active(to) ? "page" : undefined}><Icon />{label(key)}</Link>
              </Button>
            ))}
          </nav>
          <div className="header-tools"><NotificationBell /></div>
        </div>
      </header>
      <nav className="mobile-nav" aria-label="Mobile navigation">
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
  const path = useRouterState({ select: s => s.location.pathname });
  if (path === "/flow" || path.startsWith("/flow/") || path === "/create") return null;
  return <footer className="site-footer"><small>© 2026 MEKONG WORLD · From Mekong to the World · Testnet MVP</small></footer>;
}
