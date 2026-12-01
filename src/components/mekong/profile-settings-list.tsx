import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Plane, Languages, FileText, Lock, ScrollText, Users, ShieldCheck, Settings2, FlaskConical, BarChart3, Coins } from "lucide-react";
import { FIAT_CODES } from "@/lib/mekong/place-validation";
import { supabase } from "@/integrations/supabase/client";
import { useMekong } from "./context";
import { LanguagePicker } from "./language-picker";

/** Simple settings list at the bottom of Profile; founder rows are shown only to the founder (pages re-check on the server). */
export function ProfileSettingsList() {
  const { user, language, preferredLanguage, setPreferredLanguage, t, localCurrency, setLocalCurrency } = useMekong(), en = language === "en";
  const founder = useQuery({ queryKey: ["private", "is-founder", user?.id], enabled: !!user, staleTime: 600_000, queryFn: async () => (await supabase.rpc("is_founder")).data === true });
  const row = "flex min-h-12 items-center gap-3 px-4 py-2 text-base";
  const links = [
    { to: "/journey", icon: Plane, label: en ? "My Trip" : "Chuyến đi của tôi" },
    { to: "/policies", icon: FileText, label: en ? "Policies & transparency" : "Chính sách & minh bạch" },
    { to: "/privacy", icon: Lock, label: en ? "Privacy" : "Quyền riêng tư" },
    { to: "/terms", icon: ScrollText, label: en ? "Terms" : "Điều khoản" },
    { to: "/guidelines", icon: Users, label: en ? "Community guidelines" : "Nguyên tắc cộng đồng" },
    { to: "/integration", icon: ShieldCheck, label: "Pi Network" },
  ] as const;
  const founderLinks = [
    { to: "/admin", icon: Settings2, label: en ? "Administration" : "Quản trị" },
    { to: "/integration", icon: FlaskConical, label: "Testnet" },
    { to: "/connect", icon: BarChart3, label: "Insights" },
  ] as const;
  return <nav aria-label={en ? "Settings" : "Cài đặt"} className="profile-settings-list mt-8 overflow-hidden rounded-2xl border bg-card">
    <ul className="divide-y">
      <li className={row}><Languages size={20} className="shrink-0 text-primary" /><span className="min-w-0 flex-1">{en ? "Language" : "Ngôn ngữ"}</span><div className="w-40 shrink-0"><LanguagePicker value={preferredLanguage} onChange={setPreferredLanguage} label={t.language} /></div></li>
      <li className={row}><Coins size={20} className="shrink-0 text-primary" /><label htmlFor="display-currency" className="min-w-0 flex-1">{en ? "Display currency" : "Tiền tệ hiển thị"}</label><select id="display-currency" className="field-select h-11 w-40 shrink-0" value={localCurrency} onChange={e => setLocalCurrency(e.target.value)}>{[...new Set(["VND", "USD", "EUR", ...FIAT_CODES])].map(c => <option key={c}>{c}</option>)}</select></li>
      {links.map(l => <li key={l.label}><Link to={l.to} className={row}><l.icon size={20} className="shrink-0 text-primary" /><span className="min-w-0 flex-1">{l.label}</span><ChevronRight size={18} className="shrink-0 text-muted-foreground" /></Link></li>)}
      {founder.data && founderLinks.map(l => <li key={l.label}><Link to={l.to} className={row}><l.icon size={20} className="shrink-0 text-primary" /><span className="min-w-0 flex-1">{l.label}</span><ChevronRight size={18} className="shrink-0 text-muted-foreground" /></Link></li>)}
    </ul>
  </nav>;
}
