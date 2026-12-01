import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight, Check, UserRound, ShieldCheck, ImagePlus, Stamp, Plane, Bookmark, Heart, Ticket, Building2, Bell, Languages, Coins, FileText, Lock, ScrollText, Users, Network, Settings2, FlaskConical, BarChart3, LogOut, History, Gift } from "lucide-react";
import { FIAT_CODES } from "@/lib/mekong/place-validation";
import { LANGUAGES, languageSchema } from "@/lib/mekong/languages";
import { supabase } from "@/integrations/supabase/client";
import { getManagedBusinesses } from "@/lib/mekong/business-hub.functions";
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
function Row(p: RowProps & { onClick: () => void }) { return <li><button type="button" className={rowCls} onClick={p.onClick}><RowBody {...p} /></button></li>; }
function LinkRow(p: RowProps & { to: "/journey" | "/policies" | "/privacy" | "/terms" | "/guidelines" | "/integration" | "/admin" | "/connect" | "/business" }) { return <li><Link to={p.to} className={rowCls}><RowBody {...p} /></Link></li>; }
function Group({ title, children }: { title: string; children: ReactNode }) {
  return <section className="settings-group"><h3>{title}</h3><ul>{children}</ul></section>;
}

/** One consistent grouped settings list. Account rows need a signed-in profile; founder rows re-check on the server. */
export function ProfileSettingsList({ profile, onOpen, onSignOut, showRewards }: { profile?: { handle: string; is_private: boolean }; onOpen?: (view: string) => void; onSignOut?: () => void; showRewards?: boolean }) {
  const { user, language, preferredLanguage, setPreferredLanguage, localCurrency, setLocalCurrency } = useMekong(), en = language === "en";
  const founder = useQuery({ queryKey: ["private", "is-founder", user?.id], enabled: !!user, staleTime: 600_000, queryFn: async () => (await supabase.rpc("is_founder")).data === true });
  const getBiz = useServerFn(getManagedBusinesses);
  const biz = useQuery({ queryKey: ["private", "managed-businesses", user?.id], queryFn: () => getBiz(), enabled: !!user && !!profile, retry: false, staleTime: 60_000 });
  const [picker, setPicker] = useState<"language" | "currency" | null>(null), [confirm, setConfirm] = useState(false);
  const owned = (biz.data?.rows ?? []).filter(r => r.mine || r.contributor || biz.data?.founder), pendingBiz = owned.filter(r => r.status === "pending").length;
  const attention = owned.some(r => r.status !== "verified" || r.checklist.some(c => !c.done));
  const langName = LANGUAGES.find(l => l.code === preferredLanguage)?.name ?? preferredLanguage;
  const currencies = [...new Set(["VND", "USD", "EUR", ...FIAT_CODES])];
  return <nav aria-label={en ? "Settings" : "Cài đặt"} className="settings-list">
    {profile && onOpen && <>
      <Group title={en ? "Account" : "Tài khoản"}>
        <Row icon={UserRound} label={en ? "Edit profile" : "Sửa hồ sơ"} sub={`@${profile.handle} · ${profile.is_private ? (en ? "Private" : "Riêng tư") : (en ? "Public" : "Công khai")}`} onClick={() => onOpen("edit")} />
        <LinkRow to="/integration" icon={ShieldCheck} label={en ? "Pi identity & security" : "Danh tính Pi & bảo mật"} sub={en ? "Pi, devices, sessions" : "Pi, thiết bị, phiên"} />
        <Row icon={ImagePlus} label={en ? "Content privacy" : "Quyền riêng tư nội dung"} sub={en ? "Flow, background music, cover photos" : "Flow, nhạc nền, ảnh bìa"} onClick={() => onOpen("sharing")} />
      </Group>
      <Group title={en ? "Activity" : "Hoạt động"}>
        <Row icon={Stamp} label={en ? "Passport & stamps" : "Hộ chiếu & dấu"} onClick={() => onOpen("passport")} />
        {showRewards && <><Row icon={History} label={en ? "Points history" : "Lịch sử Điểm"} onClick={() => onOpen("history")} /><Row icon={Gift} label={en ? "Rewards" : "Phần thưởng"} onClick={() => onOpen("rewards")} /></>}
        <LinkRow to="/journey" icon={Plane} label={en ? "My Trip" : "Chuyến đi của tôi"} />
        <Row icon={Bookmark} label={en ? "Saved" : "Đã lưu"} onClick={() => onOpen("saved")} />
        <Row icon={Heart} label={en ? "Favourite places" : "Địa điểm yêu thích"} onClick={() => onOpen("favorites")} />
        <LinkRow to="/journey" icon={Ticket} label={en ? "Flight quote requests" : "Yêu cầu báo giá vé"} />
      </Group>
      <Group title={en ? "Business" : "Doanh nghiệp"}>
        {owned.length ? <LinkRow to="/business" icon={Building2} label={en ? "Business management" : "Quản lý doanh nghiệp"} sub={[en ? `${owned.length} business${owned.length > 1 ? "es" : ""}` : `${owned.length} doanh nghiệp`, ...(pendingBiz ? [en ? `${pendingBiz} pending` : `${pendingBiz} chờ duyệt`] : [])].join(" · ")} value={attention ? <span className="mc-dot" role="img" aria-label={en ? "Needs attention" : "Cần chú ý"} /> : undefined} />
          : <LinkRow to="/connect" icon={Building2} label={en ? "Register a business" : "Đăng ký doanh nghiệp"} />}
      </Group>
    </>}
    <Group title={en ? "App" : "Ứng dụng"}>
      {profile && onOpen && <Row icon={Bell} label={en ? "Notifications" : "Thông báo"} onClick={() => onOpen("notifications")} />}
      <Row icon={Languages} label={en ? "Language" : "Ngôn ngữ"} value={langName} onClick={() => setPicker("language")} />
      <Row icon={Coins} label={en ? "Display currency" : "Tiền tệ hiển thị"} value={`${localCurrency} · π`} onClick={() => setPicker("currency")} />
    </Group>
    <Group title={en ? "Information" : "Thông tin"}>
      <LinkRow to="/policies" icon={FileText} label={en ? "Policies & transparency" : "Chính sách & minh bạch"} />
      <LinkRow to="/privacy" icon={Lock} label={en ? "Privacy" : "Quyền riêng tư"} />
      <LinkRow to="/terms" icon={ScrollText} label={en ? "Terms" : "Điều khoản"} />
      <LinkRow to="/guidelines" icon={Users} label={en ? "Community guidelines" : "Nguyên tắc cộng đồng"} />
      <LinkRow to="/integration" icon={Network} label="Pi Network" />
    </Group>
    {founder.data && <Group title={en ? "Administration" : "Quản trị"}>
      <LinkRow to="/admin" icon={Settings2} label={en ? "Admin dashboard" : "Bảng quản trị"} />
      <LinkRow to="/integration" icon={FlaskConical} label="Testnet" />
      <LinkRow to="/business" icon={BarChart3} label="Insights" />
    </Group>}
    {onSignOut && <section className="settings-group"><ul><li><button type="button" className={rowCls} onClick={() => setConfirm(true)}><RowBody icon={LogOut} label={en ? "Sign out" : "Đăng xuất"} danger /></button></li></ul></section>}
    <p className="py-4 text-center text-xs text-muted-foreground">MEKONG WORLD · {en ? "Version" : "Phiên bản"} {APP_VERSION}</p>

    <Sheet open={picker !== null} onOpenChange={o => { if (!o) setPicker(null); }}>
      <SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto">
        <SheetHeader><SheetTitle>{picker === "language" ? (en ? "Language" : "Ngôn ngữ") : (en ? "Display currency" : "Tiền tệ hiển thị")}</SheetTitle></SheetHeader>
        <ul className="settings-group mt-3">{picker === "language" ? LANGUAGES.map(l => <li key={l.code}><button type="button" className={rowCls} onClick={() => { const p = languageSchema.safeParse(l.code); if (p.success) setPreferredLanguage(p.data); setPicker(null); }}><span className="flex-1 text-left text-base">{l.name}</span>{preferredLanguage === l.code && <Check size={18} className="text-primary" />}</button></li>)
          : currencies.map(c => <li key={c}><button type="button" className={rowCls} onClick={() => { setLocalCurrency(c); setPicker(null); }}><span className="flex-1 text-left text-base">{c} · π</span>{localCurrency === c && <Check size={18} className="text-primary" />}</button></li>)}</ul>
      </SheetContent>
    </Sheet>
    <AlertDialog open={confirm} onOpenChange={setConfirm}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{en ? "Sign out?" : "Đăng xuất?"}</AlertDialogTitle><AlertDialogDescription>{en ? "You can sign in again with Pi at any time." : "Bạn có thể đăng nhập lại bằng Pi bất cứ lúc nào."}</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>{en ? "Cancel" : "Huỷ"}</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => onSignOut?.()}>{en ? "Sign out" : "Đăng xuất"}</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </nav>;
}
