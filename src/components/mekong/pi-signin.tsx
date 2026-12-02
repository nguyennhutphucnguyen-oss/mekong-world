import { onboardingWords } from "@/lib/mekong/onboarding";
import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { signInWithPi, reportIncompletePiPayment, beginPiLink, finishPiLink } from "@/lib/mekong/pi.functions";
import { authenticateOfficialPi, isPiEnvironment, loadPiSDK } from "@/lib/mekong/pi-sdk";
import { OpenInPiBrowser } from "./pi-browser-open";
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
export function PiSignInButton({ automatic = false, label, linkExisting = false, poster = false, ariaLabel }: { automatic?: boolean; label?: string; linkExisting?: boolean; poster?: boolean; ariaLabel?: string }) {
 const uiCopy = useUiCopy();

  const { language, user, ready } = useMekong();
  const en = language === "en";
  const [piEnvironment,setPiEnvironment]=useState<boolean|null>(null);
  useEffect(()=>{setPiEnvironment(isPiEnvironment());},[]);
  const signIn = useServerFn(signInWithPi), incomplete = useServerFn(reportIncompletePiPayment);
  const beginLink = useServerFn(beginPiLink), finishLink = useServerFn(finishPiLink);
  const { busy, message, failed } = useSyncExternalStore(subscribe, () => state, () => initialState);
  const setBusy = (busy: boolean) => updateState({ busy });
  const setMessage = (message: string) => updateState({ message });
  async function run() {
    setBusy(true); setMessage(""); updateState({failed:false});
    try {
      if (!pending) pending = (async () => {
        const challenge = linkExisting && user ? await beginLink() : null;
        const token = await authenticateOfficialPi(payment => {
          if (payment && typeof payment === "object" && "identifier" in payment && typeof payment.identifier === "string")
            void incomplete({ data: { identifier: payment.identifier } }).catch(() => {});
        });
        if (challenge) await finishLink({ data: { challenge_id: challenge.challenge_id, access_token: token, confirmed: true } });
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
  if (user && !linkExisting) return user.user_metadata?.["pi_username"] ? <p role="status" className="text-sm text-primary">{en ? uiCopy.u_f5d58e1e1b : uiCopy.u_f5d58e1e1b} @{String(user.user_metadata?.["pi_username"])}</p> : /^(Signed in as|Đã đăng nhập với)/.test(message) ? <p role="status" className="text-sm text-primary">{message}</p> : null;
  if(piEnvironment===false)return <div className="grid gap-3"><OpenInPiBrowser className={`w-full pi-primary${poster ? " pi-poster-hit" : ""}`} icon={poster ? undefined : <PiMark/>} label={label} ariaLabel={ariaLabel}/></div>;
  return <div className="grid gap-3"><Button className={`w-full pi-primary${poster ? " pi-poster-hit" : ""}`} aria-label={ariaLabel} disabled={busy || !ready} onClick={() => void run()}>{!poster && (busy ? <Loader2 className="animate-spin"/> : <PiMark/>)}<span className={poster ? "sr-only" : undefined}>{busy ? (en ? uiCopy.u_cc82258d6f : uiCopy.u_cc82258d6f) : failed ? onboardingWords[language].retry : label ?? uiCopy.u_3042acbc4f}</span></Button>{message && <p role={failed?"alert":"status"} className="text-sm text-muted-foreground">{message}</p>}</div>;
}