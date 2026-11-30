import { PI_SCOPES, PI_SDK_OPTIONS, PI_SDK_URL } from "./pi";

type PiSDK = {
  init: (options: typeof PI_SDK_OPTIONS) => void;
  authenticate: (scopes: string[], incomplete: () => void) => Promise<{ accessToken: string }>;
};
declare global { interface Window { Pi?: PiSDK } }
let loading: Promise<PiSDK> | null = null;
export function loadPiSDK(): Promise<PiSDK> {
  if (typeof window === "undefined") return Promise.reject(new Error("Open Pi authentication in your browser."));
  if (loading) return loading;
  loading = new Promise<PiSDK>((resolve, reject) => {
    const finish = () => {
      const sdk = window.Pi;
      if (!sdk || typeof sdk.init !== "function" || typeof sdk.authenticate !== "function") { reject(new Error("Official Pi SDK unavailable.")); return; }
      try { sdk.init(PI_SDK_OPTIONS); resolve(sdk); } catch { reject(new Error("Open the registered Testnet sandbox in Pi Browser.")); }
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
export async function authenticateOfficialPi() {
  const sdk = await loadPiSDK();
  // Payment scope is never requested; incomplete transactions are never approved here.
  const result = await sdk.authenticate([...PI_SCOPES], () => {});
  if (!result.accessToken) throw new Error("Pi did not return an identity authorization.");
  return result.accessToken;
}