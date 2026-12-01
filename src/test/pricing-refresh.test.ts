import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildCmcPiPrice, decidePiPrice, lockPiQuote } from "@/lib/mekong/pricing";
import { refreshPiPrice } from "@/lib/mekong/pricing-refresh.server";
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));

/** Minimal chainable stand-in for the service client that records writes. */
function fakeDb(cache: { pi_usd: number | null; pi_source: string; pi_api_calls: number }, lastSample: { price_usd: number; status: string } | null = null) {
  const writes: { table: string; op: string; value: Record<string, unknown> }[] = [];
  const chain = (table: string) => {
    const c: Record<string, unknown> = {};
    const self = () => c;
    Object.assign(c, {
      select: self, order: self, limit: self, eq: (..._a: unknown[]) => c,
      single: async () => ({ data: cache, error: null }), maybeSingle: async () => ({ data: lastSample, error: null }),
      update: (value: Record<string, unknown>) => { writes.push({ table, op: "update", value }); return { eq: async () => ({ error: null }) }; },
      insert: async (value: Record<string, unknown>) => { writes.push({ table, op: "insert", value }); return { error: null }; },
    });
    return c;
  };
  return { db: { from: chain } as never, writes };
}
const cmc = (price: number, at = "2026-12-01T12:00:00.000Z") => Response.json({ data: [{ id: 35697, quote: [{ symbol: "USD", price, last_updated: at }] }] });
const NOW = Date.parse("2026-12-01T12:01:00Z");

describe("CoinMarketCap Pi price feed", () => {
  beforeEach(() => vi.restoreAllMocks());
  it("without the secret stores not_configured and makes no request", async () => {
    const { db, writes } = fakeDb({ pi_usd: 0.05, pi_source: "coingecko", pi_api_calls: 0 }); const f = vi.fn();
    expect(await refreshPiPrice(db, undefined, f, NOW)).toBe("not_configured");
    expect(f).not.toHaveBeenCalled();
    expect(writes[0]?.value).toMatchObject({ pi_status: "not_configured" });
  });
  it("calls the v3 endpoint with the server-side key header and accepts the first price", async () => {
    const { db, writes } = fakeDb({ pi_usd: null, pi_source: "", pi_api_calls: 3 }); const f = vi.fn(async () => cmc(0.21));
    expect(await refreshPiPrice(db, "k", f as never, NOW)).toBe("accepted");
    expect(f).toHaveBeenCalledWith(expect.stringContaining("pro-api.coinmarketcap.com/v3/cryptocurrency/quotes/latest?id=35697"), expect.objectContaining({ headers: expect.objectContaining({ "X-CMC_PRO_API_KEY": "k" }) }));
    expect(writes.find(w => w.value["pi_status"] === "ok")?.value).toMatchObject({ pi_usd: 0.21, pi_source: "coinmarketcap" });
  });
  it("holds a jump over 25% and keeps the last accepted price", async () => {
    const { db, writes } = fakeDb({ pi_usd: 0.2, pi_source: "coinmarketcap", pi_api_calls: 0 });
    expect(await refreshPiPrice(db, "k", (async () => cmc(0.3)) as never, NOW)).toBe("held");
    expect(writes.some(w => w.value["pi_usd"] === 0.3 && w.table === "exchange_rate_cache")).toBe(false);
  });
  it("accepts the jump when the next fetch confirms it", () => {
    expect(decidePiPrice(0.2, 0.3, 0.31)).toBe("accepted");
    expect(decidePiPrice(0.2, null, 0.24)).toBe("accepted");
    expect(decidePiPrice(0.2, null, 0.26)).toBe("held");
  });
  it("keeps the last-good price on provider errors", async () => {
    const { db, writes } = fakeDb({ pi_usd: 0.2, pi_source: "coinmarketcap", pi_api_calls: 0 });
    expect(await refreshPiPrice(db, "k", (async () => new Response("", { status: 500 })) as never, NOW)).toBe("error");
    expect(writes.some(w => w.table === "exchange_rate_cache" && "pi_usd" in w.value)).toBe(false);
  });
  it("rejects responses for other coins or future timestamps", () => {
    expect(() => buildCmcPiPrice({ data: [{ id: 1, quote: [{ symbol: "USD", price: 1, last_updated: "2026-12-01T00:00:00Z" }] }] })).toThrow();
    expect(() => buildCmcPiPrice({ data: [{ id: 35697, quote: [{ symbol: "USD", price: 1, last_updated: "2030-01-01T00:00:00Z" }] }] }, NOW)).toThrow();
  });
  it("locks checkout quotes for ten minutes and refuses stale or unconfigured feeds", () => {
    const q = lockPiQuote(52000, "VND", { VND: 26000, USD: 1 }, 0.2, "2026-12-01T11:50:00Z", "ok", NOW);
    expect(q?.amountPi).toBeCloseTo(10, 5);
    expect(Date.parse(q!.expiresAt) - NOW).toBe(600000);
    expect(lockPiQuote(52000, "VND", { VND: 26000 }, 0.2, "2026-12-01T11:20:00Z", "ok", NOW)).toBeNull();
    expect(lockPiQuote(52000, "VND", { VND: 26000 }, 0.2, "2026-12-01T11:59:00Z", "not_configured", NOW)).toBeNull();
  });
});
