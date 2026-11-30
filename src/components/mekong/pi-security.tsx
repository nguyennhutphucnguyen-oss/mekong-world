import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Fingerprint, ShieldCheck, Link2, Trash2, Save, LogOut, History, Wrench, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { piSetupQuery } from "@/lib/mekong/pi.queries";
import { beginPiLink, finishPiLink, getMyPiSecurity, configurePiSetup, recordGlobalLogout } from "@/lib/mekong/pi.functions";
import { beginDeviceRegistration, finishDeviceRegistration, beginDeviceVerification, finishDeviceVerification, removeMyDevice } from "@/lib/mekong/device-security.functions";
import { authenticateOfficialPi } from "@/lib/mekong/pi-sdk";
import { useMekong } from "./context";
import { endAccountSession } from "@/lib/mekong/session-hygiene";

export type SecuritySection = "overview" | "pi" | "device" | "activity" | "sessions" | "developer";
export function PiSecurityPanel({ section = "overview", onOpen }: { section?: SecuritySection; onOpen?: (s: SecuritySection) => void }) {
  const { user, ready, language } = useMekong(), en = language === "en";
  const client = useQueryClient(), setup = useQuery(piSetupQuery);
  const navigate = useNavigate();
  const get = useServerFn(getMyPiSecurity), beginPi = useServerFn(beginPiLink), finishPi = useServerFn(finishPiLink);
  const register = useServerFn(beginDeviceRegistration), finishRegister = useServerFn(finishDeviceRegistration), verify = useServerFn(beginDeviceVerification), finishVerify = useServerFn(finishDeviceVerification), remove = useServerFn(removeMyDevice);
  const configure = useServerFn(configurePiSetup), logoutEvent = useServerFn(recordGlobalLogout);
  const mine = useQuery({ queryKey: ["private", "pi-security", user?.id], queryFn: () => get(), enabled: ready && !!user, retry: false });
  const [busy, setBusy] = useState(false), [consent, setConsent] = useState(false), [supported, setSupported] = useState(false), [origin, setOrigin] = useState("");
  useEffect(() => { setSupported(window.isSecureContext && typeof window.PublicKeyCredential !== "undefined"); setOrigin(window.location.origin); }, []);
  async function act(task: () => Promise<unknown>, success: string) {
    setBusy(true);
    try { await task(); await client.invalidateQueries({ queryKey: ["private", "pi-security"] }); toast.success(success); }
    catch (e) { toast.error(e instanceof Error ? e.message : (en ? "Verification unavailable. Use official Pi authentication." : "Chưa xác minh được. Hãy dùng xác thực Pi chính thức.")); }
    finally { setBusy(false); }
  }
  const configured = setup.data?.enabled && setup.data.development_origin === origin;
  if (section === "overview") {
    const devices = mine.data?.devices.length ?? 0;
    const rows: { id: SecuritySection; icon: typeof ShieldCheck; title: string; status: string; show: boolean }[] = [
      { id: "pi", icon: Link2, title: en ? "Pi identity" : "Danh tính Pi", status: mine.data?.link ? `@${mine.data.link.pi_username}` : configured ? (en ? "Not linked" : "Chưa liên kết") : (en ? "Unavailable here · setup pending" : "Chưa khả dụng · đang chờ cấu hình"), show: true },
      { id: "device", icon: Fingerprint, title: en ? "Device verification" : "Xác minh thiết bị", status: !supported ? (en ? "Not supported in this browser" : "Trình duyệt chưa hỗ trợ") : devices ? (en ? `${devices} device${devices > 1 ? "s" : ""}` : `${devices} thiết bị`) : (en ? "Off" : "Chưa bật"), show: !!user },
      { id: "activity", icon: History, title: en ? "Security activity" : "Hoạt động bảo mật", status: mine.data?.events.length ? (en ? `${mine.data.events.length} recent` : `${mine.data.events.length} gần đây`) : (en ? "No recent activity" : "Không có hoạt động"), show: !!user },
      { id: "sessions", icon: LogOut, title: en ? "Sessions" : "Phiên đăng nhập", status: en ? "Sign out all devices" : "Đăng xuất mọi thiết bị", show: !!user },
      { id: "developer", icon: Wrench, title: en ? "Testnet developer setup" : "Cấu hình Testnet", status: setup.data?.enabled ? (en ? "Sandbox enabled" : "Đã bật sandbox") : (en ? "Sandbox off" : "Sandbox đang tắt"), show: !!mine.data?.founder },
    ];
    return <div className="grid gap-4">
      <p className="text-sm text-muted-foreground" role="status">{en ? "Pi payments, redemption and payouts are off. Pi-only sign-in is not supported yet." : "Thanh toán, đổi điểm và chi trả Pi đang tắt. Chưa hỗ trợ đăng nhập chỉ bằng Pi."}</p>
      {mine.isError && <p role="alert" className="text-sm text-destructive">{mine.error.message}</p>}
      <ul className="settings-menu">{rows.filter(r => r.show).map(r => <li key={r.id}><button type="button" onClick={() => onOpen?.(r.id)}><r.icon size={18} className="text-primary shrink-0"/><span className="min-w-0"><strong>{r.title}</strong><small className="truncate">{r.status}</small></span><ChevronRight size={16} className="shrink-0 text-muted-foreground"/></button></li>)}</ul>
    </div>;
  }
  return <div className="grid gap-6">
    {section === "pi" && <>
    <section className="border-b border-border pb-6">
      <div className="flex items-center gap-3"><ShieldCheck className="text-primary"/><h2 className="text-xl">{en ? "Pi identity · Testnet development" : "Danh tính Pi · Phát triển Testnet"}</h2></div>
      <p className="mt-3 text-sm text-muted-foreground" role="status">{setup.isError ? (en ? "Pi setup unavailable." : "Chưa tải được cấu hình Pi.") : configured ? (en ? "Official sandbox verification enabled for this registered origin." : "Đã bật xác minh sandbox chính thức cho URL này.") : (en ? "Development URL not configured here. Pi verification is disabled." : "Chưa cấu hình Development URL tại đây. Xác minh Pi đang tắt.")}</p>
      <p className="mt-3 text-sm">{en ? "Pi-only account sign-in is not supported by the current account service. Verified Pi linking does not create a login session, merge accounts, or grant a Trust badge." : "Dịch vụ tài khoản hiện tại chưa hỗ trợ đăng nhập chỉ bằng Pi. Liên kết Pi không tạo phiên đăng nhập, gộp tài khoản hay cấp huy hiệu Trust."}</p>
      {mine.data?.link && <p className="mt-4 font-medium text-primary">{en ? "Linked Pi identity" : "Danh tính Pi đã liên kết"}: @{mine.data.link.pi_username}</p>}
      {user ? <><label className="evidence-row mt-4"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/>{en ? "Link my verified Pi identity to this existing account only." : "Chỉ liên kết danh tính Pi đã xác minh với tài khoản hiện tại này."}</label><Button className="mt-4" disabled={!consent || !configured || busy} onClick={() => void act(async () => { const challenge = await beginPi(); const access_token = await authenticateOfficialPi(); await finishPi({ data: { challenge_id: challenge.challenge_id, access_token, confirmed: true } }); }, en ? "Pi identity verified and linked." : "Đã xác minh và liên kết danh tính Pi.")}><Link2/>{en ? "Authenticate with official Pi" : "Xác thực bằng Pi chính thức"}</Button></> : <div className="mt-4 flex flex-wrap gap-3"><Button disabled><Link2/>{en ? "Official Pi · setup required" : "Pi chính thức · cần cấu hình"}</Button><Button asChild variant="outline"><Link to="/auth">{en ? "Existing account sign-in" : "Đăng nhập tài khoản hiện có"}</Link></Button></div>}
    </section>
    </>}
    {section === "device" && <>
    {user && <section className="border-b border-border pb-6">
      <div className="flex items-center gap-3"><Fingerprint className="text-primary"/><h2 className="text-xl">{en ? "Optional device verification" : "Xác minh thiết bị tùy chọn"}</h2></div>
      <p className="mt-3 text-sm text-muted-foreground">{en ? "Face ID, fingerprint or device PIN stays on your device. Only a public key is stored. This verifies an existing session; it is not standalone passkey login." : "Face ID, vân tay hoặc PIN chỉ nằm trên thiết bị. Chỉ lưu khóa công khai. Chức năng này xác minh phiên hiện tại, không phải đăng nhập độc lập bằng passkey."}</p>
      {!supported && <p className="mt-3 text-sm" role="status">{en ? "Device verification is unavailable in this browser. Official Pi verification remains the fallback once configured." : "Trình duyệt chưa hỗ trợ xác minh thiết bị. Có thể dùng xác minh Pi chính thức sau khi cấu hình."}</p>}
      <div className="mt-4 flex flex-wrap gap-3"><Button variant="outline" disabled={!supported || busy} onClick={() => void act(async () => { const c = await register(); const { startRegistration } = await import("@simplewebauthn/browser"); const response = await startRegistration({ optionsJSON: c.options }); await finishRegister({ data: { challenge_id: c.challenge_id, response } }); }, en ? "Device verification added." : "Đã thêm xác minh thiết bị.")}><Fingerprint/>{en ? "Add device verification" : "Thêm xác minh thiết bị"}</Button><Button variant="outline" disabled={!supported || busy || !mine.data?.devices.some(d => d.origin === origin)} onClick={() => void act(async () => { const c = await verify(); const { startAuthentication } = await import("@simplewebauthn/browser"); const response = await startAuthentication({ optionsJSON: c.options }); await finishVerify({ data: { challenge_id: c.challenge_id, response } }); }, en ? "Device signature verified." : "Đã xác minh chữ ký thiết bị.")}><ShieldCheck/>{en ? "Verify this device" : "Xác minh thiết bị này"}</Button></div>
      <ul className="mt-4 divide-y divide-border">{mine.data?.devices.map(d => <li key={d.credential_id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="break-all text-sm">{d.origin}</p><small className="text-muted-foreground">{new Date(d.created_at).toLocaleDateString()}</small></div><Button variant="ghost" size="icon" disabled={busy} aria-label={en ? "Remove device verification" : "Gỡ xác minh thiết bị"} onClick={() => { if (window.confirm(en ? "Remove this device verification key?" : "Gỡ khóa xác minh thiết bị này?")) void act(() => remove({ data: d.credential_id }), en ? "Device removed." : "Đã gỡ thiết bị."); }}><Trash2/></Button></li>)}</ul>
    </section>}
    </>}
    {mine.isError && <p role="alert" className="text-sm text-destructive">{mine.error.message}</p>}
    {section === "activity" && <>
    {!!mine.data?.events.length && <details open className="border-b border-border pb-6"><summary className="cursor-pointer text-primary">{en ? "Recent security activity" : "Hoạt động bảo mật gần đây"}</summary><ul className="mt-3 divide-y divide-border">{mine.data.events.map((event, index) => <li key={`${event.created_at}-${index}`} className="py-2 text-sm"><p>{event.action === "logout_all" ? (en ? "Sign-out requested for all devices" : "Yêu cầu đăng xuất mọi thiết bị") : event.action === "device_registered" ? (en ? "Device key added" : "Đã thêm khóa thiết bị") : event.action === "device_verified" ? (en ? "Device signature verified" : "Đã xác minh chữ ký thiết bị") : event.action === "device_removed" ? (en ? "Device key removed" : "Đã gỡ khóa thiết bị") : event.action === "setup_changed" ? (en ? "Testnet setup changed" : "Đã đổi cấu hình Testnet") : (en ? "Pi identity verified" : "Đã xác minh danh tính Pi")}</p><small className="text-muted-foreground">{new Date(event.created_at).toLocaleString()}</small></li>)}</ul></details>}
    </>}
    {section === "developer" && <>
    {mine.data?.founder && <FounderPiSetup current={setup.data?.development_origin ?? ""} enabled={setup.data?.enabled ?? false} busy={busy} onSave={(development_origin, enabled) => act(() => configure({ data: { development_origin, enabled, registered_testnet: true } }).then(() => client.invalidateQueries({ queryKey: ["pi-setup"] })), en ? "Testnet setup saved." : "Đã lưu cấu hình Testnet.")}/>}
    </>}
    {section === "sessions" && <>
    {user && <section><Button variant="outline" disabled={busy} onClick={() => void act(async () => { await logoutEvent(); await endAccountSession({ cancelQueries: () => client.cancelQueries(), clear: () => client.clear(), signOut: scope => supabase.auth.signOut({ scope }), navigate: () => navigate({ to: "/auth", replace: true }) }); }, en ? "Signed out everywhere." : "Đã đăng xuất mọi nơi.")}><LogOut/>{en ? "Sign out all devices" : "Đăng xuất mọi thiết bị"}</Button><p className="mt-3 text-xs text-muted-foreground">{en ? "Refresh sessions are revoked. Already-issued access tokens can remain valid until they expire." : "Phiên làm mới bị thu hồi. Token truy cập đã cấp có thể còn hiệu lực đến khi hết hạn."}</p></section>}
    </>}
  </div>;
}

function FounderPiSetup({ current, enabled, busy, onSave }: { current: string; enabled: boolean; busy: boolean; onSave: (origin: string, enabled: boolean) => Promise<void> }) {
  const { language } = useMekong(), en = language === "en";
  const [url, setUrl] = useState(current), [active, setActive] = useState(enabled), [confirmed, setConfirmed] = useState(false);
  return <section className="border-b border-border pb-6"><h2 className="text-xl">{en ? "Founder · Testnet setup" : "Founder · Cấu hình Testnet"}</h2><form className="mt-4 grid gap-4" onSubmit={e => { e.preventDefault(); void onSave(url, active); }}><label className="field">{en ? "Registered Development URL origin" : "Origin của Development URL đã đăng ký"}<Input aria-label="Pi Development URL" type="url" required maxLength={300} value={url} onChange={e => setUrl(e.target.value)}/></label><label className="evidence-row"><input type="checkbox" required checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/>{en ? "I registered this exact HTTPS origin in my draft Testnet app." : "Tôi đã đăng ký chính xác origin HTTPS này trong ứng dụng Testnet nháp."}</label><label className="evidence-row"><input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)}/>{en ? "Enable official sandbox identity verification" : "Bật xác minh danh tính sandbox chính thức"}</label><Button type="submit" variant="outline" disabled={!confirmed || busy}><Save/>{en ? "Save Testnet setup" : "Lưu cấu hình Testnet"}</Button></form></section>;
}