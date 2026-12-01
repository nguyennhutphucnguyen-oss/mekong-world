import { PI_SCOPES, PI_SDK_OPTIONS, PI_SDK_URL } from "./pi";

type PiSDK = {
  init: (options: typeof PI_SDK_OPTIONS & { sandbox: boolean }) => void;
  authenticate: (scopes: string[], incomplete: (payment: unknown) => void) => Promise<{ accessToken: string }>;
  createPayment?: (data: { amount: number; memo: string; metadata: Record<string, string> }, callbacks: PiPaymentCallbacks) => void;
};
export type PiPaymentCallbacks = {
  onReadyForServerApproval: (paymentId: string) => void;
  onReadyForServerCompletion: (paymentId: string, txid: string) => void;
  onCancel: (paymentId: string) => void;
  onError: (error: Error, payment?: unknown) => void;
};
declare global { interface Window { Pi?: PiSDK } }
let loading: Promise<PiSDK> | null = null;
export function piSandboxMode(referrer: string, ancestors: readonly string[], search: string) {
  const sandboxOrigin = (value: string) => {
    try { return new URL(value).hostname === "sandbox.minepi.com"; } catch { return false; }
  };
  return new URLSearchParams(search).get("pi_sandbox") === "1" || sandboxOrigin(referrer) || ancestors.some(sandboxOrigin);
}
export function isPiEnvironment() {
  const piHost = (value: string) => {
    try {
      const host = new URL(value).hostname;
      return host === "app-cdn.minepi.com" || host === "pinet.com" || host.endsWith(".pinet.com");
    } catch { return false; }
  };
  const ancestors = Array.from(window.location.ancestorOrigins ?? []);
  return piSandboxMode(document.referrer, Array.from(window.location.ancestorOrigins ?? []), window.location.search)
    || /PiBrowser|Pi Browser/i.test(navigator.userAgent) || piHost(document.referrer) || ancestors.some(piHost);
}
export function loadPiSDK(): Promise<PiSDK> {
  if (typeof window === "undefined") return Promise.reject(new Error("Open Pi authentication in your browser."));
  if (loading) return loading;
  loading = new Promise<PiSDK>((resolve, reject) => {
    const finish = () => {
      const sdk = window.Pi;
      if (!sdk || typeof sdk.init !== "function" || typeof sdk.authenticate !== "function") { reject(new Error("Official Pi SDK unavailable.")); return; }
      try { sdk.init({ ...PI_SDK_OPTIONS, sandbox: piSandboxMode(document.referrer, Array.from(window.location.ancestorOrigins ?? []), window.location.search) }); resolve(sdk); } catch { reject(new Error("Open official Pi authentication in Pi Browser or Pi Sandbox.")); }
    };
    if (window.Pi) { finish(); return; }
    const script = document.createElement("script");
    script.src = PI_SDK_URL; script.async = true; script.referrerPolicy = "no-referrer";
    const timeout = window.setTimeout(() => { script.remove(); reject(new Error("Official Pi SDK did not load. Please retry.")); }, 15000);
    script.onload = () => { window.clearTimeout(timeout); finish(); };
    script.onerror = () => { window.clearTimeout(timeout); script.remove(); reject(new Error("Official Pi SDK unavailable. Please retry in Pi Browser.")); };
    document.head.appendChild(script);
  }).catch(error => { loading = null; throw error; });
  return loading;
}
export async function authenticateOfficialPi(onIncompletePaymentFound: (payment: unknown) => void = () => {}) {
  const sdk = await loadPiSDK();
  // Scope consent is not payment activation; no payment is approved or completed here.
  const result = await sdk.authenticate([...PI_SCOPES], onIncompletePaymentFound);
  if (!result.accessToken) throw new Error("Pi did not return an identity authorization.");
  return result.accessToken;
}
/** Starts the official Pi SDK payment; the amount comes from our server-created order. */
export async function startPiPayment(order: { order_id: string; amount: number; memo: string }, callbacks: PiPaymentCallbacks, onIncomplete: (payment: unknown) => void) {
  const sdk = await loadPiSDK();
  await sdk.authenticate([...PI_SCOPES], onIncomplete);
  if (typeof sdk.createPayment !== "function") throw new Error("Pi payments unavailable in this browser.");
  sdk.createPayment({ amount: order.amount, memo: order.memo, metadata: { order_id: order.order_id } }, callbacks);
}
