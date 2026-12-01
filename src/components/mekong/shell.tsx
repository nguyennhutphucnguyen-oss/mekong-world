import { Link, useRouterState } from "@tanstack/react-router";
import {
  Flower2,
  House,
  Play,
  Plus,
  Languages,
  UserRound,
  Globe,
  ArrowUpRight,
  Waves,
} from "lucide-react";
import { PiMark, PiSignInButton } from "./pi-signin";
import { Button } from "@/components/ui/button";
import { useMekong } from "./context";
import { LanguagePicker } from "./language-picker";
import { navigationWords } from "@/lib/mekong/languages";
import { HOME_TABS } from "@/lib/mekong/home-discovery";
const nav = [
  { to: HOME_TABS[0], key: "home", icon: House },
  { to: HOME_TABS[1], key: "flow", icon: Play },
  { to: HOME_TABS[2], key: "create", icon: Plus },
  { to: HOME_TABS[3], key: "translate", icon: Languages },
  { to: HOME_TABS[4], key: "profile", icon: UserRound },
] as const;
export function Header() {
  const { t, preferredLanguage, setPreferredLanguage, user } = useMekong();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const label = (key: typeof nav[number]["key"]) => key === "flow" ? "Flow" : key === "translate" ? navigationWords(preferredLanguage).translate : key === "create" && preferredLanguage === "en" ? "Create" : t[key];
  const active = (to: typeof HOME_TABS[number]) => path === to || (to !== "/" && path.startsWith(`${to}/`));
  return (
    <>
      <div className="hidden"><PiSignInButton automatic/></div>
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <Flower2 />
            </span>
            <span>
              MEKONG <strong>WORLD</strong>
              <small>From Mekong to the World</small>
            </span>
          </Link>
          <nav className="desktop-nav" aria-label="Main navigation">
            {nav.map(({ to, key, icon: Icon }) => (
              <Button asChild variant="ghost" key={to} className={active(to) ? "nav-active" : ""}>
                <Link to={to} aria-current={active(to) ? "page" : undefined}>
                  <Icon />
                  {label(key)}
                </Link>
              </Button>
            ))}
          </nav>
          <div className="header-tools">
            <div className="header-language"><Globe size={16}/><LanguagePicker value={preferredLanguage} onChange={setPreferredLanguage} label={t.language}/></div>
            <Button asChild className="signin-button" size="sm">
              <Link to={user ? "/profile" : "/auth"}>
                {user ? <UserRound /> : <PiMark/>}
                {user ? t.profile : preferredLanguage === "vi" ? "Đăng nhập bằng Pi" : "Sign in with Pi"}
              </Link>
            </Button>
          </div>
        </div>
      </header>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {nav.map(({ to, key, icon: Icon }) => (
          <Button asChild variant="ghost" key={to} className={`${active(to) ? "nav-active" : ""} ${key === "create" ? "nav-create" : ""}`}>
            <Link to={to} aria-current={active(to) ? "page" : undefined}>
              <Icon />
              <span>{label(key)}</span>
            </Link>
          </Button>
        ))}
      </nav>
    </>
  );
}
export function Footer() {
  const { t, preferredLanguage } = useMekong();
  const path = useRouterState({ select: s => s.location.pathname });
  if (path === "/flow" || path.startsWith("/flow/") || path === "/create") return null;
  return (
    <footer className="site-footer">
      <div>
        <span className="footer-brand">
          <Waves /> MEKONG WORLD
        </span>
        <p>{t.footer}</p>
      </div>
      <div className="footer-links">
        <Link to="/policies">{preferredLanguage==="vi"?"Chính sách & minh bạch":"Policies & transparency"}</Link>
        <Link to="/translate">{navigationWords(preferredLanguage).translate}</Link>
        <Link to="/privacy">{t.privacy}</Link>
        <Link to="/terms">{t.terms}</Link>
        <Link to="/guidelines">{t.guidelines}</Link>
        <Link to="/integration">
          Pi Network <ArrowUpRight size={13} />
        </Link>
      </div>
      <small>© 2026 MEKONG WORLD · Testnet MVP</small>
    </footer>
  );
}
