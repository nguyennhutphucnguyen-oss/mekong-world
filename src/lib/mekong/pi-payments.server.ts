import { PI_API_BASE, piPaymentSchema } from "./pi-payments";
/** Server-only Pi Platform API calls with the server key in the Authorization header. */
export async function piApi(path: string, key: string, method: "GET" | "POST" = "GET", body?: unknown, fetcher: typeof fetch = fetch) {
  const response = await fetcher(`${PI_API_BASE}${path}`, { method, headers: { Authorization: `Key ${key}`, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), redirect: "manual", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`Pi payment service unavailable (${response.status})`);
  return piPaymentSchema.parse(await response.json());
}
export const getPiPayment = (id: string, key: string, f?: typeof fetch) => piApi(`/payments/${encodeURIComponent(id)}`, key, "GET", undefined, f);
export const approvePiPaymentApi = (id: string, key: string, f?: typeof fetch) => piApi(`/payments/${encodeURIComponent(id)}/approve`, key, "POST", {}, f);
export const completePiPaymentApi = (id: string, txid: string, key: string, f?: typeof fetch) => piApi(`/payments/${encodeURIComponent(id)}/complete`, key, "POST", { txid }, f);
export const cancelPiPaymentApi = (id: string, key: string, f?: typeof fetch) => piApi(`/payments/${encodeURIComponent(id)}/cancel`, key, "POST", {}, f);
