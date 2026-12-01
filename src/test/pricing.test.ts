import { describe, expect, it } from "vitest";
import { buildFiatSnapshot, buildPiSnapshot, conversionStatus, convertPrice, customerCurrency, rateIsStale } from "@/lib/mekong/pricing";

const now = Date.parse("2026-11-30T01:37:00Z");
describe("Approved free global pricing", () => {
  it("preserves original prices and computes local fiat and Pi from the same real-source inputs", () => {
    const original = { amount: 25000, currency: "VND" };
    const rates = buildFiatSnapshot([{ base: "USD", quote: "VND", rate: 25000, date: "2026-11-30" }, { base: "USD", quote: "CAD", rate: 1.4, date: "2026-11-30" }], now).fiat;
    const pi = buildPiSnapshot({ "pi-network": { usd: 0.5, last_updated_at: now / 1000 } }, now);
    expect(convertPrice(original.amount, original.currency, "CAD", rates, pi.pi_usd)).toBe(1.4);
    expect(convertPrice(original.amount, original.currency, "PI", rates, pi.pi_usd)).toBe(2);
    expect(original).toEqual({ amount: 25000, currency: "VND" });
  });
  it("infers local fiat from profile country before browser region", () => {
    expect(customerCurrency("Vietnam", ["en-US"])).toBe("VND");
    expect(customerCurrency("Canada", ["vi-VN"])).toBe("CAD");
    expect(customerCurrency("Việt Nam")).toBe("VND");
    expect(customerCurrency("", ["en-AU"])).toBe("AUD");
    expect(customerCurrency("Unknown", ["en"])).toBeNull();
  });
  it("never fills unsupported fiat or missing Pi with fabricated rates", () => {
    expect(convertPrice(10, "EUR", "CAD", { EUR: 0.9 }, null)).toBeNull();
    expect(convertPrice(10, "USD", "PI", { USD: 1 }, null)).toBeNull();
    expect(() => buildFiatSnapshot([{ base: "USD", quote: "FAKE", rate: 10, date: "2026-11-30" }], now)).toThrow();
  });
  it("retains source timestamps rather than making daily fiat quotes appear live", () => {
    const snapshot = buildFiatSnapshot([{ base: "USD", quote: "CAD", rate: 1.4, date: "2026-11-27" }], now);
    expect(snapshot.fiat_dates["CAD"]).toBe("2026-11-27T00:00:00Z");
    expect(snapshot.fiat_dates["USD"]).toBe("2026-11-27T00:00:00Z");
    expect(rateIsStale(snapshot.fiat_at, "fiat", now)).toBe(true);
  });
  it("rejects invalid or future Pi market timestamps", () => {
    expect(() => buildPiSnapshot({ "pi-network": { usd: 0.5, last_updated_at: (now + 600000) / 1000 } }, now)).toThrow();
    expect(() => buildPiSnapshot({ "pi-network": { usd: 0, last_updated_at: now / 1000 } }, now)).toThrow();
  });
  it("warns when either the fiat leg or Pi quote is stale, including Pi conversions from USD", () => {
    const dates = { USD: "2026-11-30T00:00:00Z", VND: "2026-11-20T00:00:00Z", CAD: "2026-11-30T00:00:00Z" };
    expect(conversionStatus("VND", "CAD", dates, null, new Date(now).toISOString(), now)).toMatchObject({ fiatStale: true, piStale: true });
    expect(conversionStatus("USD", "USD", dates, null, new Date(now - 31 * 60000).toISOString(), now)).toMatchObject({ fiatStale: false, piStale: true });
  });
});