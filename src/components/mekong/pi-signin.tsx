import { onboardingWords } from "@/lib/mekong/onboarding";
import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { signInWithPi, reportIncompletePiPayment } from "@/lib/mekong/pi.functions";
import { authenticateOfficialPi, isPiEnvironment, loadPiSDK } from "@/lib/mekong/pi-sdk";
import { siteOrigin } from "@/lib/mekong/site-url";
import { useMekong } from "./context";

export function PiMark() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M6 8h12M9 8v9m6-9v9M6 5h12M6 19h12"/></svg>;
}

// One shared first-load attempt across route prompts; logout cannot immediately sign back in.
let automaticAttempted = false;
let pending: Promise<string> | null = null;
const initialState = { busy: false, message: "", failed: false };
let state = initialState;
const listeners = new Set<() => void>();
function updateState(patch: Partial<typeof initialState>) {
  state = { ...state, ...patch };
  listeners.forEach(listener => listener());
}
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function PiSignInButton({ automatic = false, label }: { automatic?: boolean; label?: string }) {
 const uiCopy = useUiCopy();

  const { language, user, ready } = useMekong();
  const en = language === "en";
  const [piEnvironment,setPiEnvironment]=useState<boolean|null>(null);
  useEffect(()=>{setPiEnvironment(isPiEnvironment());},[]);
  const signIn = useServerFn(signInWithPi), incomplete = useServerFn(reportIncompletePiPayment);
  const { busy, message, failed } = useSyncExternalStore(subscribe, () => state, () => initialState);
  const setBusy = (busy: boolean) => updateState({ busy });
  const setMessage = (message: string) => updateState({ message });
  async function run() {
    setBusy(true); setMessage(""); updateState({failed:false});
    try {
      if (!pending) pending = (async () => {
        const token = await authenticateOfficialPi(payment => {
          if (payment && typeof payment === "object" && "identifier" in payment && typeof payment.identifier === "string")
            void incomplete({ data: { identifier: payment.identifier } }).catch(() => {});
        });
        const result = await signIn({ data: { access_token: token } });
        const saved = await supabase.auth.setSession({ access_token: result.access_token, refresh_token: result.refresh_token });
        if (saved.error) throw new Error(uiCopy.u_1c73e5e2bf);
        return result.username;
      })().finally(() => { pending = null; });
      const username = await pending;
      const status = en ? formatUi(uiCopy.u_8217daacf5, [username]) : formatUi(uiCopy.u_8217daacf5, [username]);
      setMessage(status); toast.success(status);
    } catch (error) {
      updateState({failed:true});
      setMessage(error instanceof Error && /cancel|denied|notallowed/i.test(error.message) ? onboardingWords[language].piCancelled : onboardingWords[language].piError);
    } finally { setBusy(false); }
  }
  useEffect(() => {
    if (!automatic || !ready || automaticAttempted) return;
    if (user) { automaticAttempted = true; return; }
    if (!isPiEnvironment()) return;
    automaticAttempted = true;
    void loadPiSDK().then(() => run()).catch(() => setMessage(en ? uiCopy.u_3df342604e : uiCopy.u_3df342604e));
  }, [automatic, ready, user]);
  useEffect(() => {
    if (ready && !user && !pending && /^(Signed in as|Đã đăng nhập với)/.test(state.message)) updateState({ message: "" });
  }, [ready, user?.id]);
  if (user) return user.user_metadata?.["pi_username"] ? <p role="status" className="text-sm text-primary">{en ? uiCopy.u_f5d58e1e1b : uiCopy.u_f5d58e1e1b} @{String(user.user_metadata?.["pi_username"])}</p> : /^(Signed in as|Đã đăng nhập với)/.test(message) ? <p role="status" className="text-sm text-primary">{message}</p> : null;
  if(piEnvironment===false)return <div className="grid gap-3"><p className="text-sm font-semibold">{en?uiCopy.u_812731eb61:uiCopy.u_812731eb61}</p><Button asChild className="w-full"><a href={`pi://${new URL(siteOrigin()).host}`}><PiMark/>{en?uiCopy.u_1285e0e0d6:uiCopy.u_1285e0e0d6}</a></Button></div>;
  return <div className="grid gap-3"><Button className="w-full" disabled={busy || !ready} onClick={() => void run()}><PiMark/>{busy ? (en ? uiCopy.u_cc82258d6f : uiCopy.u_cc82258d6f) : failed ? onboardingWords[language].retry : label ?? uiCopy.u_3042acbc4f}</Button>{message && <p role={failed?"alert":"status"} className="text-sm text-muted-foreground">{message}</p>}</div>;
}