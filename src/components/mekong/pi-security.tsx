import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Fingerprint, ShieldCheck, Link2, Trash2, LogOut, History, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { piSetupQuery } from "@/lib/mekong/pi.queries";
import { beginPiLink, finishPiLink, getMyPiSecurity, recordGlobalLogout } from "@/lib/mekong/pi.functions";
import { beginDeviceRegistration, finishDeviceRegistration, beginDeviceVerification, finishDeviceVerification, removeMyDevice } from "@/lib/mekong/device-security.functions";
import { authenticateOfficialPi } from "@/lib/mekong/pi-sdk";
import { PiSignInButton } from "./pi-signin";
import { useMekong } from "./context";
import { endAccountSession } from "@/lib/mekong/session-hygiene";

export type SecuritySection = "overview" | "pi" | "device" | "activity" | "sessions";
export function PiSecurityPanel({ section = "overview", onOpen }: { section?: SecuritySection; onOpen?: (s: SecuritySection) => void }) {
 const uiCopy = useUiCopy();

  const { user, ready, language } = useMekong(), en = language === "en";
  const client = useQueryClient(), setup = useQuery(piSetupQuery);
  const navigate = useNavigate();
  const get = useServerFn(getMyPiSecurity), beginPi = useServerFn(beginPiLink), finishPi = useServerFn(finishPiLink);
  const register = useServerFn(beginDeviceRegistration), finishRegister = useServerFn(finishDeviceRegistration), verify = useServerFn(beginDeviceVerification), finishVerify = useServerFn(finishDeviceVerification), remove = useServerFn(removeMyDevice);
  const logoutEvent = useServerFn(recordGlobalLogout);
  const mine = useQuery({ queryKey: ["private", "pi-security", user?.id], queryFn: () => get(), enabled: ready && !!user, retry: false });
  const [busy, setBusy] = useState(false), [consent, setConsent] = useState(false), [supported, setSupported] = useState(false), [origin, setOrigin] = useState("");
  useEffect(() => { setSupported(window.isSecureContext && typeof window.PublicKeyCredential !== "undefined"); setOrigin(window.location.origin); }, []);
  async function act(task: () => Promise<unknown>, success: string) {
    setBusy(true);
    try { await task(); await client.invalidateQueries({ queryKey: ["private", "pi-security"] }); toast.success(success); }
    catch (e) { toast.error(e instanceof Error ? e.message : (en ? uiCopy.u_01c7b13144 : uiCopy.u_01c7b13144)); }
    finally { setBusy(false); }
  }
  const configured = setup.data?.enabled && setup.data.development_origin === origin;
  if (section === "overview") {
    const devices = mine.data?.devices.length ?? 0;
    const rows: { id: SecuritySection; icon: typeof ShieldCheck; title: string; status: string; show: boolean }[] = [
      { id: "pi", icon: Link2, title: en ? uiCopy.u_63b3c66007 : uiCopy.u_63b3c66007, status: mine.data?.link ? `@${mine.data.link.pi_username}` : (en ? uiCopy.u_fc7b0380fd : uiCopy.u_fc7b0380fd), show: true },
      { id: "device", icon: Fingerprint, title: en ? uiCopy.u_ae176e3ff5 : uiCopy.u_ae176e3ff5, status: !supported ? (en ? uiCopy.u_fb307393b4 : uiCopy.u_fb307393b4) : devices ? (en ? formatUi(uiCopy.u_6f21cd9728, [devices, devices > 1 ? "s" : ""]) : formatUi(uiCopy.u_6f21cd9728, [devices])) : (en ? uiCopy.u_14516b280b : uiCopy.u_14516b280b), show: !!user },
      { id: "activity", icon: History, title: en ? uiCopy.u_01e33f9773 : uiCopy.u_01e33f9773, status: mine.data?.events.length ? (en ? formatUi(uiCopy.u_1a4ae63496, [mine.data.events.length]) : formatUi(uiCopy.u_1a4ae63496, [mine.data.events.length])) : (en ? uiCopy.u_3061c365f8 : uiCopy.u_3061c365f8), show: !!user },
      { id: "sessions", icon: LogOut, title: en ? uiCopy.u_73a85507b1 : uiCopy.u_73a85507b1, status: en ? uiCopy.u_1d36f41dba : uiCopy.u_1d36f41dba, show: !!user },
    ];
    return <div className="grid gap-4">
      <p className="text-sm text-muted-foreground" role="status">{en ? uiCopy.u_e5b53ca98e : uiCopy.u_e5b53ca98e}</p>
      {mine.isError && <p role="alert" className="text-sm text-destructive">{mine.error.message}</p>}
      <ul className="settings-menu">{rows.filter(r => r.show).map(r => <li key={r.id}><button type="button" onClick={() => onOpen?.(r.id)}><r.icon size={18} className="text-primary shrink-0"/><span className="min-w-0"><strong>{r.title}</strong><small className="truncate">{r.status}</small></span><ChevronRight size={16} className="shrink-0 text-muted-foreground"/></button></li>)}</ul>
    </div>;
  }
  return <div className="grid gap-6">
    {section === "pi" && <>
    <section className="border-b border-border pb-6">
      <div className="flex items-center gap-3"><ShieldCheck className="text-primary"/><h2 className="text-xl">{en ? uiCopy.u_63b3c66007 : uiCopy.u_63b3c66007}</h2></div>

      <p className="mt-3 text-sm">{en ? uiCopy.u_e9ba956537 : uiCopy.u_e9ba956537}</p>
      {mine.data?.link && <p className="mt-4 font-medium text-primary">{en ? uiCopy.u_1accbc7554 : uiCopy.u_1accbc7554}: @{mine.data.link.pi_username}</p>}
      {user ? <><label className="evidence-row mt-4"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/>{en ? uiCopy.u_96bd150c67 : uiCopy.u_96bd150c67}</label><Button className="mt-4" disabled={!consent || !configured || busy} onClick={() => void act(async () => { const challenge = await beginPi(); const access_token = await authenticateOfficialPi(); await finishPi({ data: { challenge_id: challenge.challenge_id, access_token, confirmed: true } }); }, en ? uiCopy.u_d20b32004f : uiCopy.u_d20b32004f)}><Link2/>{en ? uiCopy.u_b0ff1600e4 : uiCopy.u_b0ff1600e4}</Button></> : <div className="mt-4"><PiSignInButton/></div>}
    </section>
    </>}
    {section === "device" && <>
    {user && <section className="border-b border-border pb-6">
      <div className="flex items-center gap-3"><Fingerprint className="text-primary"/><h2 className="text-xl">{en ? uiCopy.u_74eec19dc5 : uiCopy.u_74eec19dc5}</h2></div>
      <p className="mt-3 text-sm text-muted-foreground">{en ? uiCopy.u_b0b789ded5 : uiCopy.u_b0b789ded5}</p>
      {!supported && <p className="mt-3 text-sm" role="status">{en ? uiCopy.u_41425d7c84 : uiCopy.u_41425d7c84}</p>}
      <div className="mt-4 flex flex-wrap gap-3"><Button variant="outline" disabled={!supported || busy} onClick={() => void act(async () => { const c = await register(); const { startRegistration } = await import("@simplewebauthn/browser"); const response = await startRegistration({ optionsJSON: c.options }); await finishRegister({ data: { challenge_id: c.challenge_id, response } }); }, en ? uiCopy.u_bd2bba6f0a : uiCopy.u_bd2bba6f0a)}><Fingerprint/>{en ? uiCopy.u_5cdfc8b82a : uiCopy.u_5cdfc8b82a}</Button><Button variant="outline" disabled={!supported || busy || !mine.data?.devices.some(d => d.origin === origin)} onClick={() => void act(async () => { const c = await verify(); const { startAuthentication } = await import("@simplewebauthn/browser"); const response = await startAuthentication({ optionsJSON: c.options }); await finishVerify({ data: { challenge_id: c.challenge_id, response } }); }, en ? uiCopy.u_3efbbd16a9 : uiCopy.u_3efbbd16a9)}><ShieldCheck/>{en ? uiCopy.u_177cef9ae7 : uiCopy.u_177cef9ae7}</Button></div>
      <ul className="mt-4 divide-y divide-border">{mine.data?.devices.map(d => <li key={d.credential_id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="break-all text-sm">{d.origin}</p><small className="text-muted-foreground">{new Date(d.created_at).toLocaleDateString(uiCopy.locale)}</small></div><Button variant="ghost" size="icon" disabled={busy} aria-label={en ? uiCopy.u_1b65df6459 : uiCopy.u_1b65df6459} onClick={() => { if (window.confirm(en ? uiCopy.u_6f7d654a9a : uiCopy.u_6f7d654a9a)) void act(() => remove({ data: d.credential_id }), en ? uiCopy.u_56c1c4511f : uiCopy.u_56c1c4511f); }}><Trash2/></Button></li>)}</ul>
    </section>}
    </>}
    {mine.isError && <p role="alert" className="text-sm text-destructive">{mine.error.message}</p>}
    {section === "activity" && <>
    {!!mine.data?.events.length && <details open className="border-b border-border pb-6"><summary className="cursor-pointer text-primary">{en ? uiCopy.u_ef55478d63 : uiCopy.u_ef55478d63}</summary><ul className="mt-3 divide-y divide-border">{mine.data.events.map((event, index) => <li key={`${event.created_at}-${index}`} className="py-2 text-sm"><p>{event.action === "logout_all" ? (en ? uiCopy.u_4fcb93eef0 : uiCopy.u_4fcb93eef0) : event.action === "device_registered" ? (en ? uiCopy.u_a4fe925ecd : uiCopy.u_a4fe925ecd) : event.action === "device_verified" ? (en ? uiCopy.u_fc00858153 : uiCopy.u_fc00858153) : event.action === "device_removed" ? (en ? uiCopy.u_17d678e77d : uiCopy.u_17d678e77d) : event.action === "setup_changed" ? (en ? uiCopy.u_a752bb7fbc : uiCopy.u_a752bb7fbc) : (en ? uiCopy.u_6284fff84b : uiCopy.u_6284fff84b)}</p><small className="text-muted-foreground">{new Date(event.created_at).toLocaleString(uiCopy.locale)}</small></li>)}</ul></details>}
    </>}
    {section === "sessions" && <>
    {user && <section><Button variant="outline" disabled={busy} onClick={() => void act(async () => { await logoutEvent(); await endAccountSession({ cancelQueries: () => client.cancelQueries(), clear: () => client.clear(), signOut: scope => supabase.auth.signOut({ scope }), navigate: () => navigate({ to: "/auth", replace: true }) }); }, en ? uiCopy.u_945013bc4b : uiCopy.u_945013bc4b)}><LogOut/>{en ? uiCopy.u_1d36f41dba : uiCopy.u_1d36f41dba}</Button><p className="mt-3 text-xs text-muted-foreground">{en ? uiCopy.u_a5acc10ae7 : uiCopy.u_a5acc10ae7}</p></section>}
    </>}
  </div>;
}
