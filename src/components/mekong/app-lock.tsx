import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Fingerprint, Lock, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useMekong } from "./context";
import { PinKeypad } from "./pin-keypad";
import { PiSignInButton } from "./pi-signin";
import { LOCK_COPY } from "@/lib/mekong/app-lock-copy";
import { APP_LOCK_REQUIRED, pinProblem } from "@/lib/mekong/app-lock";
import { getAppLock, saveAppLock, setAppLockPin, unlockWithPin, unlockWithDevice, resetAppLockAfterPi, lockAppNow, touchAppUnlock } from "@/lib/mekong/app-lock.functions";
import { beginDeviceRegistration, finishDeviceRegistration, beginDeviceVerification, removeMyDevice } from "@/lib/mekong/device-security.functions";
import { getMyPiSecurity } from "@/lib/mekong/pi.functions";

const KEY = ["private", "app-lock"];
const fmt = (s: string, ...v: (string | number)[]) => v.reduce<string>((t, x, i) => t.replace(`{${i}}`, String(x)), s);
function useCopy() { const { language } = useMekong(); return LOCK_COPY[language === "en" ? "en" : "vi"]; }
function useWebAuthn() { const [ok, setOk] = useState(false); useEffect(() => { void (async () => { try { setOk(window.isSecureContext && !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { setOk(false); } })(); }, []); return ok; }
export function useAppLock() { const { user, ready } = useMekong(); const get = useServerFn(getAppLock); return useQuery({ queryKey: [...KEY, user?.id], queryFn: () => get(), enabled: ready && !!user, retry: false, staleTime: 30_000 }); }

/** PIN entry + confirm with trivial-PIN rejection. */
function PinSetup({ length, onDone }: { length: 4 | 6; onDone: () => void }) {
  const c = useCopy(), save = useServerFn(setAppLockPin);
  const [first, setFirst] = useState(""), [second, setSecond] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { if (first.length === length && !second) { const p = pinProblem(first); if (p) { setErr(c.trivial); setFirst(""); } else setErr(""); } }, [first, length, second, c]);
  useEffect(() => { if (second.length !== length) return; if (second !== first) { setErr(c.mismatch); setFirst(""); setSecond(""); return; }
    setBusy(true); save({ data: { pin: first } }).then(() => { toast.success(c.saved); onDone(); }).catch(e => { setErr(e instanceof Error && e.message === APP_LOCK_REQUIRED ? c.verifyFirst : e instanceof Error ? e.message : ""); setFirst(""); setSecond(""); }).finally(() => setBusy(false)); }, [second]); // eslint-disable-line react-hooks/exhaustive-deps
  const confirming = first.length === length;
  return <div className="grid justify-items-center gap-3 py-2"><p className="font-medium">{confirming ? c.confirmPin : c.enterPin}</p>
    {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
    <PinKeypad length={length} value={confirming ? second : first} onChange={confirming ? setSecond : setFirst} disabled={busy} /></div>;
}

/** Settings page "Khoá ứng dụng". */
export function AppLockPanel() {
  const c = useCopy(), client = useQueryClient(), q = useAppLock(), webauthn = useWebAuthn(), { user } = useMekong();
  const save = useServerFn(saveAppLock), reg = useServerFn(beginDeviceRegistration), finReg = useServerFn(finishDeviceRegistration), rm = useServerFn(removeMyDevice), sec = useServerFn(getMyPiSecurity);
  const devices = useQuery({ queryKey: ["private", "pi-security", user?.id], queryFn: () => sec(), enabled: !!user, retry: false });
  const [pinMode, setPinMode] = useState<4 | 6 | null>(null), [verify, setVerify] = useState(false);
  const s = q.data; if (!s) return <p className="text-sm text-muted-foreground">{q.isError ? q.error.message : "…"}</p>;
  const refresh = () => client.invalidateQueries({ queryKey: KEY });
  async function update(patch: Partial<typeof s>) {
    const next = { enabled: s!.enabled, method: s!.method, auto_lock_minutes: s!.auto_lock_minutes, require_payments: s!.require_payments, require_delete: s!.require_delete, require_business: s!.require_business, require_admin: s!.require_admin, ...patch };
    if (next.method === "biometric" && !webauthn) next.method = "pin";
    try { await save({ data: next }); await refresh(); toast.success(c.saved); }
    catch (e) { if (e instanceof Error && e.message === APP_LOCK_REQUIRED) setVerify(true); else toast.error(e instanceof Error ? e.message : ""); }
  }
  async function addDevice() { try { const r = await reg(); const { startRegistration } = await import("@simplewebauthn/browser"); const response = await startRegistration({ optionsJSON: r.options }); await finReg({ data: { challenge_id: r.challenge_id, response } }); await devices.refetch(); toast.success(c.saved); } catch (e) { toast.error(e instanceof Error ? e.message : ""); } }
  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => <div><span className="min-w-0 text-sm">{label}</span><div className="shrink-0">{children}</div></div>;
  const Sel = <T extends string | number>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) => <select className="rounded-lg border border-border bg-background px-2 py-1.5 text-sm" value={String(value)} onChange={e => onChange(options.find(o => String(o[0]) === e.target.value)![0])}>{options.map(([v, l]) => <option key={String(v)} value={String(v)}>{l}</option>)}</select>;
  return <div className="grid gap-5">
    <div className="flex items-center gap-3"><Lock className="text-primary" /><h2 className="text-xl">{c.title}</h2></div>
    <div className="lock-rows">
      <Row label={c.toggle}><Switch checked={s.enabled} disabled={!s.has_pin && !s.enabled} onCheckedChange={v => void update({ enabled: v })} aria-label={c.toggle} /></Row>
      <Row label={c.method}><Sel value={s.method === "biometric" && webauthn ? "biometric" : `pin${s.pin_length ?? 6}`} options={[...(webauthn ? [["biometric", c.bio] as [string, string]] : []), ["pin4", c.pin4], ["pin6", c.pin6]]} onChange={v => { if (v === "biometric") void update({ method: "biometric" }); else { if (s.method !== "pin") void update({ method: "pin" }); if (Number(v.slice(3)) !== s.pin_length) setPinMode(Number(v.slice(3)) as 4 | 6); } }} /></Row>
      <Row label={c.auto}><Sel value={s.auto_lock_minutes} options={[[0, c.now], [1, c.m1], [5, c.m5], [15, c.m15]]} onChange={v => void update({ auto_lock_minutes: v })} /></Row>
    </div>
    {!webauthn && <p className="text-sm text-muted-foreground">{c.unsupported}</p>}
    <div><p className="mb-2 text-sm font-semibold">{c.requireFor}</p><div className="lock-rows">
      <Row label={c.payments}><Switch checked={s.require_payments} onCheckedChange={v => void update({ require_payments: v })} aria-label={c.payments} /></Row>
      <Row label={c.del}><Switch checked={s.require_delete} onCheckedChange={v => void update({ require_delete: v })} aria-label={c.del} /></Row>
      <Row label={c.business}><Switch checked={s.require_business} onCheckedChange={v => void update({ require_business: v })} aria-label={c.business} /></Row>
      <Row label={c.admin}><Switch checked={s.require_admin} onCheckedChange={v => void update({ require_admin: v })} aria-label={c.admin} /></Row>
    </div></div>
    <p className="text-sm text-muted-foreground">{c.helper}</p>
    <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setPinMode((s.pin_length as 4 | 6) ?? 6)}>{s.has_pin ? c.changePin : c.setPin}</Button></div>
    {!s.has_pin && <p className="text-sm" role="status">{c.backupPin}</p>}
    {pinMode && <div className="rounded-2xl border border-border p-4"><PinSetup length={pinMode} onDone={() => { setPinMode(null); void refresh(); }} /><Button variant="ghost" className="mt-2 w-full" onClick={() => setPinMode(null)}>{c.cancel}</Button></div>}
    {webauthn && <section><p className="mb-2 text-sm font-semibold">{c.devices}</p>
      <ul className="lock-rows">{devices.data?.devices.length ? devices.data.devices.map(d => <li key={d.credential_id}><span className="min-w-0"><span className="block truncate text-sm">{d.origin.replace(/^https?:\/\//, "")}</span><small className="text-muted-foreground">{new Date(d.created_at).toLocaleDateString()}</small></span>
        <Button variant="ghost" size="icon" aria-label={c.del1} onClick={() => void rm({ data: d.credential_id }).then(() => devices.refetch()).catch(e => toast.error(e instanceof Error ? e.message : ""))}><Trash2 size={16} /></Button></li>) : <li><span className="text-sm text-muted-foreground">{c.noDevices}</span><span /></li>}</ul>
      <Button variant="outline" className="mt-2" onClick={() => void addDevice()}><Fingerprint />{c.addDevice}</Button></section>}
    {verify && <UnlockScreen mode="verify" onDone={() => { setVerify(false); void refresh(); }} onCancel={() => setVerify(false)} />}
  </div>;
}

/** Full-screen unlock: biometric auto-starts, keypad fallback, Pi re-auth for forgotten PIN. */
export function UnlockScreen({ mode = "lock", onDone, onCancel }: { mode?: "lock" | "verify"; onDone: () => void; onCancel?: () => void }) {
  const c = useCopy(), q = useAppLock(), webauthn = useWebAuthn();
  const pinFn = useServerFn(unlockWithPin), begin = useServerFn(beginDeviceVerification), dev = useServerFn(unlockWithDevice), reset = useServerFn(resetAppLockAfterPi);
  const [pin, setPin] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [forgot, setForgot] = useState(false), tried = useRef(false);
  const s = q.data, length = (s?.pin_length as 4 | 6) ?? 6, piNeeded = s?.state === "pi_reauth" || msg === c.piNeeded;
  async function bio() { try { const ch = await begin(); const { startAuthentication } = await import("@simplewebauthn/browser"); const response = await startAuthentication({ optionsJSON: ch.options }); await dev({ data: { challenge_id: ch.challenge_id, response } }); onDone(); } catch { /* keypad fallback */ } }
  useEffect(() => { if (s && s.method === "biometric" && webauthn && !tried.current && s.state === "ok") { tried.current = true; void bio(); } }, [s, webauthn]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (pin.length !== length) return; setBusy(true);
    pinFn({ data: { pin } }).then(r => { if (r.ok) return onDone(); setPin("");
      setMsg(r.state === "pi_reauth" ? c.piNeeded : r.state === "locked" ? fmt(c.locked, new Date(r.locked_until!).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })) : fmt(c.wrong, "remaining" in r ? r.remaining ?? 0 : 0)); })
      .catch(e => { setPin(""); setMsg(e instanceof Error ? e.message : ""); }).finally(() => setBusy(false)); }, [pin]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="app-lock-screen" role="dialog" aria-modal="true" aria-label={c.unlockTitle}>
    <div className="app-lock-card">
      <img src="/favicon.ico" alt="" className="h-10 w-10" />
      <div className="app-lock-avatar grid place-items-center"><Lock /></div>
      <h1 className="text-xl font-semibold">{mode === "verify" ? c.verifyFirst : c.unlockTitle}</h1>
      {msg && <p role="alert" className="text-sm text-destructive">{msg}</p>}
      {piNeeded || forgot ? <div className="grid w-full gap-3"><p className="text-sm">{c.piNeeded}</p><PiSignInButton />
        <Button variant="outline" onClick={() => void reset().then(onDone).catch(e => setMsg(e instanceof Error ? e.message : ""))}>{c.resetPin}</Button></div>
        : <>{s?.has_pin && <PinKeypad length={length} value={pin} onChange={setPin} disabled={busy || s?.state === "locked"} />}
          {s?.method === "biometric" && webauthn && <Button variant="outline" onClick={() => void bio()}><Fingerprint />{c.useBio}</Button>}
          <button type="button" className="text-sm text-primary underline" onClick={() => setForgot(true)}>{c.forgot}</button></>}
      {onCancel && <Button variant="ghost" onClick={onCancel}>{c.cancel}</Button>}
    </div>
  </div>;
}

/** Root gate: locks after inactivity, and prompts verification when a sensitive server action requires it. */
export function AppLockGate({ children }: { children: React.ReactNode }) {
  const q = useAppLock(), client = useQueryClient(), lock = useServerFn(lockAppNow), touch = useServerFn(touchAppUnlock);
  const [verify, setVerify] = useState(false), hiddenAt = useRef<number | null>(null);
  const s = q.data, locked = !!s?.enabled && !s.unlocked;
  const refresh = () => client.invalidateQueries({ queryKey: KEY });
  useEffect(() => client.getMutationCache().subscribe(e => { const err = e.mutation?.state.error; if (e.type === "updated" && err instanceof Error && err.message.includes(APP_LOCK_REQUIRED)) setVerify(true); }), [client]);
  useEffect(() => { const h = (ev: PromiseRejectionEvent) => { if (ev.reason instanceof Error && ev.reason.message.includes(APP_LOCK_REQUIRED)) setVerify(true); }; window.addEventListener("unhandledrejection", h); return () => window.removeEventListener("unhandledrejection", h); }, []);
  useEffect(() => { if (!s?.enabled) return;
    const vis = () => { if (document.hidden) { hiddenAt.current = Date.now(); if (s.auto_lock_minutes === 0) void lock().then(refresh); } else if (hiddenAt.current && Date.now() - hiddenAt.current >= s.auto_lock_minutes * 60_000) void lock().then(refresh); else void refresh(); };
    document.addEventListener("visibilitychange", vis);
    const t = window.setInterval(() => { if (!document.hidden && !locked) void touch(); }, 45_000);
    return () => { document.removeEventListener("visibilitychange", vis); window.clearInterval(t); }; }, [s?.enabled, s?.auto_lock_minutes, locked]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{children}{locked ? <UnlockScreen onDone={() => void refresh()} /> : verify ? <UnlockScreen mode="verify" onDone={() => { setVerify(false); void refresh(); }} onCancel={() => setVerify(false)} /> : null}</>;
}
