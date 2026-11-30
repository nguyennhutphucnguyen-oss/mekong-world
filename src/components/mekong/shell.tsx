import { Link, useRouterState } from "@tanstack/react-router";
import {
  Flower2,
  House,
  Compass,
  Plus,
  Users,
  UserRound,
  Globe,
  ArrowUpRight,
  Waves,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong } from "./context";
import { LanguagePicker } from "./language-picker";
import { navigationWords } from "@/lib/mekong/languages";
const nav = [
  { to: "/", key: "home", icon: House },
  { to: "/explore", key: "explore", icon: Compass },
  { to: "/create", key: "create", icon: Plus },
  { to: "/community", key: "community", icon: Users },
  { to: "/profile", key: "profile", icon: UserRound },
] as const;
export function Header() {
  const { t, preferredLanguage, setPreferredLanguage, user } = useMekong();
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <Flower2 />
            </span>
            <span>
              MEKONG <strong>WORLD</strong>
              <small>{t.tagline}</small>
            </span>
          </Link>
          <nav className="desktop-nav" aria-label="Main navigation">
            {nav.map(({ to, key, icon: Icon }) => (
              <Button asChild variant="ghost" key={to} className={path === to ? "nav-active" : ""}>
                <Link to={to}>
                  <Icon />
                  {t[key]}
                </Link>
              </Button>
            ))}
          </nav>
          <div className="header-tools">
            <div className="header-language"><Globe size={16}/><LanguagePicker value={preferredLanguage} onChange={setPreferredLanguage} label={t.language}/></div>
            <Button asChild className="signin-button" size="sm">
              <Link to={user ? "/profile" : "/auth"}>
                <UserRound />
                {user ? t.profile : t.signIn}
              </Link>
            </Button>
          </div>
        </div>
      </header>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {nav.map(({ to, key, icon: Icon }) => (
          <Button asChild variant="ghost" key={to} className={path === to ? "nav-active" : ""}>
            <Link to={to}>
              <Icon />
              <span>{t[key]}</span>
            </Link>
          </Button>
        ))}
      </nav>
    </>
  );
}
export function Footer() {
  const { t, preferredLanguage } = useMekong();
  return (
    <footer className="site-footer">
      <div>
        <span className="footer-brand">
          <Waves /> MEKONG WORLD
        </span>
        <p>{t.footer}</p>
      </div>
      <div className="footer-links">
        <Link to="/flow">Mekong Flow</Link>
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
