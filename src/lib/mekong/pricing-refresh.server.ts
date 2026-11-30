import { buildFiatSnapshot, buildPiSnapshot } from "./pricing";

// Invoke only after an active-account or managed-cron authorization check.
export async function refreshSharedRates() {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const claim = await db.rpc("claim_rate_refresh");
  if (claim.error) throw new Error("Rates unavailable");
  if (!claim.data) return false;
  try {
    await Promise.all((["fiat", "pi"] as const).map(async kind => {
      try {
        const response = await fetch(kind === "fiat"
          ? "https://api.frankfurter.dev/v2/rates?base=USD"
          : "https://api.coingecko.com/api/v3/simple/price?ids=pi-network&vs_currencies=usd&include_last_updated_at=true",
          { signal: AbortSignal.timeout(4000), redirect: "manual" });
        if (response.status === 429) {
          const retry = response.headers.get("Retry-After");
          const seconds = retry && /^\d+$/.test(retry) ? Number(retry) : retry ? (Date.parse(retry) - Date.now()) / 1000 : 300;
          await db.from("exchange_rate_cache").update({ retry_after: new Date(Date.now() + Math.min(86400, Math.max(300, Number.isFinite(seconds) ? seconds : 300)) * 1000).toISOString() }).eq("id", "global");
        }
        if (!response.ok) throw new Error(`${kind === "fiat" ? "Fiat" : "Pi"} provider unavailable (${response.status})`);
        const body: unknown = await response.json();
        const update = kind === "fiat" ? { ...buildFiatSnapshot(body), fiat_error: "" } : { ...buildPiSnapshot(body), pi_error: "" };
        const saved = await db.from("exchange_rate_cache").update(update).eq("id", "global");
        if (saved.error) throw new Error("Rate storage unavailable");
      } catch (error) {
        // Never replace a last-good snapshot on provider failure.
        const message = error instanceof Error ? error.message : "Rates unavailable";
        await db.from("exchange_rate_cache").update(kind === "fiat" ? { fiat_error: message } : { pi_error: message }).eq("id", "global");
      }
    }));
  } finally {
    await db.from("exchange_rate_cache").update({ lease_until: null }).eq("id", "global");
  }
  return true;
}