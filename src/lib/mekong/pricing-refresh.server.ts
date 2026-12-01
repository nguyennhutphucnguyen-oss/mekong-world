import { buildFiatSnapshot, buildCmcPiPrice, decidePiPrice, PI_CMC_ID } from "./pricing";
type Db = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

/** Pi/USD from CoinMarketCap with the 25% outlier hold. No key: status not_configured and no price is ever shown. */
export async function refreshPiPrice(db: Db, apiKey: string | undefined, fetcher: typeof fetch = fetch, now = Date.now()) {
  if (!apiKey) { await db.from("exchange_rate_cache").update({ pi_status: "not_configured", pi_source: "coinmarketcap", pi_checked_at: new Date(now).toISOString() }).eq("id", "global"); return "not_configured" as const; }
  const cache = await db.from("exchange_rate_cache").select("pi_usd,pi_source,pi_api_calls").eq("id", "global").single();
  const lastAccepted = cache.data?.pi_source === "coinmarketcap" ? cache.data.pi_usd : null;
  const heldRow = await db.from("pi_price_samples").select("price_usd,status").order("fetched_at", { ascending: false }).limit(1).maybeSingle();
  const held = heldRow.data?.status === "held" ? Number(heldRow.data.price_usd) : null;
  try {
    const response = await fetcher(`https://pro-api.coinmarketcap.com/v3/cryptocurrency/quotes/latest?id=${PI_CMC_ID}&convert=USD`, { headers: { "X-CMC_PRO_API_KEY": apiKey, Accept: "application/json" }, signal: AbortSignal.timeout(5000), redirect: "manual" });
    await db.from("exchange_rate_cache").update({ pi_api_calls: (cache.data?.pi_api_calls ?? 0) + 1 }).eq("id", "global");
    if (!response.ok) throw new Error(`CoinMarketCap unavailable (${response.status})`);
    const { price, sourceAt } = buildCmcPiPrice(await response.json(), now);
    const decision = decidePiPrice(lastAccepted ?? null, held, price);
    await db.from("pi_price_samples").insert({ price_usd: price, status: decision, source_updated_at: sourceAt });
    if (decision === "accepted") await db.from("exchange_rate_cache").update({ pi_usd: price, pi_at: new Date(now).toISOString(), pi_status: "ok", pi_source: "coinmarketcap", pi_error: "", pi_checked_at: new Date(now).toISOString() }).eq("id", "global");
    else await db.from("exchange_rate_cache").update({ pi_status: "held", pi_checked_at: new Date(now).toISOString() }).eq("id", "global");
    return decision;
  } catch (error) {
    // Last accepted value stays; it hides itself after 30 minutes.
    const message = (error instanceof Error ? error.message : "Pi price unavailable").slice(0, 300);
    await db.from("pi_price_samples").insert({ price_usd: null, status: "error", error: message });
    await db.from("exchange_rate_cache").update({ pi_status: "error", pi_error: message, pi_checked_at: new Date(now).toISOString() }).eq("id", "global");
    return "error" as const;
  }
}

// Invoke only after an active-account or managed-cron authorization check.
export async function refreshSharedRates() {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const claim = await db.rpc("claim_rate_refresh");
  if (claim.error) throw new Error("Rates unavailable");
  if (!claim.data) return false;
  try {
    await Promise.all([
      (async () => {
        try {
          const response = await fetch("https://api.frankfurter.dev/v2/rates?base=USD", { signal: AbortSignal.timeout(4000), redirect: "manual" });
          if (response.status === 429) {
            const retry = response.headers.get("Retry-After");
            const seconds = retry && /^\d+$/.test(retry) ? Number(retry) : retry ? (Date.parse(retry) - Date.now()) / 1000 : 300;
            await db.from("exchange_rate_cache").update({ retry_after: new Date(Date.now() + Math.min(86400, Math.max(300, Number.isFinite(seconds) ? seconds : 300)) * 1000).toISOString() }).eq("id", "global");
          }
          if (!response.ok) throw new Error(`Fiat provider unavailable (${response.status})`);
          const saved = await db.from("exchange_rate_cache").update({ ...buildFiatSnapshot(await response.json()), fiat_error: "" }).eq("id", "global");
          if (saved.error) throw new Error("Rate storage unavailable");
        } catch (error) {
          // Never replace a last-good snapshot on provider failure.
          await db.from("exchange_rate_cache").update({ fiat_error: error instanceof Error ? error.message : "Rates unavailable" }).eq("id", "global");
        }
      })(),
      refreshPiPrice(db, process.env["COINMARKETCAP_API_KEY"]),
    ]);
  } finally {
    await db.from("exchange_rate_cache").update({ lease_until: null }).eq("id", "global");
  }
  return true;
}
