import { TipPi } from "./pi-payments";
import { TestCustomerLogin } from "./test-customer-login";
import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight, Check, UserRound, ShieldCheck, ImagePlus, Stamp, Plane, Bookmark, Heart, Ticket, Building2, Store, Bell, Languages, Coins, FileText, Lock, ScrollText, Users, Network, Settings2, FlaskConical, BarChart3, LogOut, History, Gift, CircleHelp, Info, Globe2 } from "lucide-react";
import { INTERFACE_LANGUAGES } from "@/lib/mekong/interface-language";
import { supabase } from "@/integrations/supabase/client";
import { getManagedBusinesses } from "@/lib/mekong/business-hub.functions";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useMekong } from "./context";

export const APP_VERSION = "1.0 Testnet";
type Icon = typeof Bell;
type RowProps = { icon: Icon; label: string; sub?: string | undefined; value?: ReactNode; danger?: boolean };

function RowBody({ icon: I, label, sub, value, danger }: RowProps) {
  return <><I size={20} strokeWidth={1.75} className={`shrink-0 ${danger ? "text-destructive" : "text-primary"}`} />
    <span className="min-w-0 flex-1"><span className={`block truncate text-base ${danger ? "text-destructive" : ""}`}>{label}</span>{sub && <span className="block truncate text-[13px] leading-tight text-muted-foreground">{sub}</span>}</span>
    {value && <span className="shrink-0 text-sm text-muted-foreground">{value}</span>}
    {!danger && <ChevronRight size={18} className="shrink-0 text-muted-foreground" />}</>;
}
const rowCls = "settings-row";
function Row(p: RowProps & { onClick: () => void }) { return <li><Button type="button" variant="ghost" className={rowCls} onClick={p.onClick}><RowBody {...p} /></Button></li>; }
function LinkRow(p: RowProps & { to: "/world" | "/journey" | "/policies" | "/privacy" | "/terms" | "/guidelines" | "/integration" | "/admin" | "/connect" | "/business" }) { return <li><Link to={p.to} className={rowCls}><RowBody {...p} /></Link></li>; }
function Group({ title, children }: { title: string; children: ReactNode }) {
  return <section className="settings-group"><h3>{title}</h3><ul>{children}</ul></section>;
}

/** One consistent grouped settings list. Account rows need a signed-in profile; founder rows re-check on the server. */
export function ProfileSettingsList({ profile, onOpen, onSignOut, showRewards }: { profile?: { handle: string; is_private: boolean; account_type?: string }; onOpen?: (view: string) => void; onSignOut?: () => void; showRewards?: boolean }) {
 const uiCopy = useUiCopy();

  const { user, language, setLanguage } = useMekong(), en = language === "en";
  const founder = useQuery({ queryKey: ["private", "is-founder", user?.id], enabled: !!user, staleTime: 600_000, queryFn: async () => (await supabase.rpc("is_founder")).data === true });
  const getBiz = useServerFn(getManagedBusinesses);
  const biz = useQuery({ queryKey: ["private", "managed-businesses", user?.id], queryFn: () => getBiz(), enabled: !!user && !!profile, retry: false, staleTime: 60_000 });
  const claims = useQuery({ queryKey: ["private", "business-claims", user?.id], enabled: !!user, staleTime: 60_000, queryFn: async () => { if (!user) return []; const r = await supabase.from("business_claims").select("status,review_note").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20); return r.error ? [] : (r.data ?? []) as { status: string; review_note: string | null }[]; } });
  const [picker, setPicker] = useState<"language" | "about" | null>(null), [confirm, setConfirm] = useState(false);
  const owned = (biz.data?.rows ?? []).filter(r => r.mine || r.contributor || biz.data?.founder), pendingBiz = owned.filter(r => r.status === "pending").length;
  const attention = owned.some(r => r.status !== "verified" || r.checklist.some(c => !c.done));
  const claimState: "none" | "pending" | "approved" | "rejected" =
    claims.data?.some(c => c.status === "pending") || biz.data?.rows.some(r => r.mine && r.status === "pending") ? "pending"
      : claims.data?.some(c => c.status === "approved") || biz.data?.rows.some(r => r.status === "verified") ? "approved"
        : claims.data?.some(c => c.status === "rejected") || biz.data?.rows.some(r => r.status === "rejected") ? "rejected" : "none";
  const claimReason = claims.data?.find(c => c.status === "rejected")?.review_note || biz.data?.rows.find(r => r.status === "rejected")?.reason || "";
  const claimLabel = claimState === "pending" ? uiCopy.u_2e8b5d1a47 : claimState === "approved" ? uiCopy.u_1165d88205 : claimState === "rejected" ? uiCopy.u_c5051bf796 : uiCopy.u_9c4f7ab215;
  const langName = INTERFACE_LANGUAGES.find(l => l.code === language)?.name ?? language;
  return <nav aria-label={en ? uiCopy.u_01f3f39ff2 : uiCopy.u_01f3f39ff2} className="settings-list">
    {profile && <TestCustomerLogin inProfile/>}
    {profile && onOpen && <>
      <Group title={en ? uiCopy.u_4a60abe525 : uiCopy.u_4a60abe525}>
        <Row icon={UserRound} label={en ? uiCopy.u_b70d1e2772 : uiCopy.u_b70d1e2772} sub={`@${profile.handle} · ${profile.is_private ? (en ? uiCopy.u_01493cb16c : uiCopy.u_01493cb16c) : (en ? uiCopy.u_cde252312d : uiCopy.u_cde252312d)}`} onClick={() => onOpen("edit")} />
        <LinkRow to="/integration" icon={ShieldCheck} label={en ? uiCopy.u_4d7c0bc5f0 : uiCopy.u_4d7c0bc5f0} sub={en ? uiCopy.u_217f19dcbc : uiCopy.u_217f19dcbc} />
        <Row icon={Bell} label={en ? uiCopy.u_5d6af377c2 : uiCopy.u_5d6af377c2} onClick={() => onOpen("notifications")} />
      </Group>
      <Group title={en ? uiCopy.u_3db9ee71af : uiCopy.u_3db9ee71af}>
        <LinkRow to="/world" icon={Globe2} label={en ? "Explore the world" : "Khám phá thế giới"}/>
        <LinkRow to="/journey" icon={Plane} label={en ? uiCopy.u_28198a6582 : uiCopy.u_28198a6582} />
        <Row icon={Stamp} label={en ? uiCopy.u_bb02051e91 : uiCopy.u_bb02051e91} onClick={() => onOpen("passport")} />
        {showRewards && <><Row icon={History} label={en ? uiCopy.u_57832ad3e4 : uiCopy.u_57832ad3e4} onClick={() => onOpen("history")} /><Row icon={Gift} label={en ? uiCopy.u_57aa6fd75c : uiCopy.u_57aa6fd75c} onClick={() => onOpen("rewards")} /></>}
      </Group>
      <Group title={en ? uiCopy.u_15541185c5 : uiCopy.u_15541185c5}>
        <Row icon={ImagePlus} label={en ? uiCopy.u_15541185c5 : uiCopy.u_15541185c5} sub={en ? uiCopy.u_298becb8b3 : uiCopy.u_298becb8b3} onClick={() => onOpen("sharing")} />
      </Group>
      <Group title={en ? uiCopy.u_42d662171e : uiCopy.u_42d662171e}>
        <li><Link to="/connect" search={{ category: "business" }} className={rowCls}><RowBody icon={Store} label={en ? uiCopy.u_255c4aa833 : uiCopy.u_255c4aa833} sub={claimState === "rejected" && claimReason ? `${claimLabel} · ${claimReason}` : claimLabel} /></Link></li>
        {owned.length > 0 && <LinkRow to="/business" icon={Building2} label={en ? uiCopy.u_60c7394bd4 : uiCopy.u_60c7394bd4} sub={[en ? formatUi(uiCopy.u_44aca8db0b, [owned.length, owned.length > 1 ? "es" : ""]) : formatUi(uiCopy.u_44aca8db0b, [owned.length]), ...(pendingBiz ? [en ? formatUi(uiCopy.u_3afdc6c1a1, [pendingBiz]) : formatUi(uiCopy.u_3afdc6c1a1, [pendingBiz])] : [])].join(" · ")} value={attention ? <span className="mc-dot" role="img" aria-label={en ? uiCopy.u_c69d4f4a7b : uiCopy.u_c69d4f4a7b} /> : undefined} />}
      </Group>
    </>}
    {!profile && <Group title={en ? uiCopy.u_4a60abe525 : uiCopy.u_4a60abe525}><Row icon={Languages} label={en ? uiCopy.u_65074a8565 : uiCopy.u_65074a8565} value={langName} onClick={() => setPicker("language")} /></Group>}
    <Group title={en ? uiCopy.u_ed2a55ae3b : uiCopy.u_ed2a55ae3b}>
      <li><Button asChild variant="ghost" className={rowCls}><a href="mailto:nguyennhutphucnguyen@gmail.com?subject=MEKONG%20WORLD%20feedback"><RowBody icon={CircleHelp} label={en ? uiCopy.u_479580d1b3 : uiCopy.u_479580d1b3}/></a></Button></li>
      <LinkRow to="/policies" icon={FileText} label={en ? uiCopy.u_3e9a03bcba : uiCopy.u_3e9a03bcba} />
      <Row icon={Info} label={en ? uiCopy.u_a598b6c56f : uiCopy.u_a598b6c56f} value={APP_VERSION} onClick={() => setPicker("about")} />
    </Group>
    {founder.data && <section className="settings-group"><ul><LinkRow to="/admin" icon={Settings2} label={en ? uiCopy.u_4623fc8c85 : uiCopy.u_4623fc8c85} value={<span className="pf-chip">{en ? uiCopy.u_152f9b37b1 : uiCopy.u_152f9b37b1}</span>} /></ul></section>}
    {onSignOut && <section className="settings-group"><ul><li><button type="button" className={rowCls} onClick={() => setConfirm(true)}><RowBody icon={LogOut} label={en ? uiCopy.u_d513aac0be : uiCopy.u_d513aac0be} danger /></button></li></ul></section>}

    <Sheet open={picker !== null} onOpenChange={o => { if (!o) setPicker(null); }}>
      <SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto">
        <SheetHeader><SheetTitle>{picker === "about" ? (en ? uiCopy.u_fab57af0e8 : uiCopy.u_fab57af0e8) : (en ? uiCopy.u_65074a8565 : uiCopy.u_65074a8565)}</SheetTitle></SheetHeader>
        <>{picker === "about" ? <div className="grid gap-3 py-5"><strong>{uiCopy.u_ad6016449d}</strong><p>{uiCopy.u_1b34623f1c}</p><p className="text-sm text-muted-foreground">{en ? uiCopy.u_ba3f384884 : uiCopy.u_ba3f384884} {APP_VERSION}</p><TipPi /></div> : <ul className="settings-group mt-3">{INTERFACE_LANGUAGES.map(l => <li key={l.code}><button type="button" className={rowCls} onClick={() => { setLanguage(l.code); setPicker(null); }}><span className="flex-1 text-left text-base">{l.name}</span>{language === l.code && <Check size={18} className="text-primary" />}</button></li>)}</ul>}</>
        </SheetContent>
    </Sheet>
    <AlertDialog open={confirm} onOpenChange={setConfirm}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{en ? uiCopy.u_51cca71e02 : uiCopy.u_51cca71e02}</AlertDialogTitle><AlertDialogDescription>{en ? uiCopy.u_05236168c1 : uiCopy.u_05236168c1}</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>{en ? uiCopy.u_33639e921b : uiCopy.u_33639e921b}</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => onSignOut?.()}>{en ? uiCopy.u_d513aac0be : uiCopy.u_d513aac0be}</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </nav>;
}
