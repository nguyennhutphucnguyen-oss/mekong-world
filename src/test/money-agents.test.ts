import { describe, expect, it } from "vitest";
import { formatPi, moneyParts, moneyText, pickDisplayCurrency } from "@/lib/mekong/money";
import { agentServes, matchAgents, WORLDWIDE } from "@/lib/mekong/flight-agents";

const now = Date.parse("2026-12-01T07:00:00Z");
const snap = { fiat: { USD: 1, VND: 25000, JPY: 150 }, fiat_dates: { USD: "2026-12-01T00:00:00Z", VND: "2026-12-01T00:00:00Z", JPY: "2026-12-01T00:00:00Z" }, fiat_at: "2026-12-01T00:00:00Z", pi_usd: 0.5, pi_at: "2026-12-01T06:58:00Z" };
const plain = (s: string) => s.replace(/\s/g, " ");

describe("Money formatting", () => {
  it("shows VND in the display currency with π", () => {
    expect(plain(moneyText(25_000_000, "VND", "VND", snap, "vi-VN", now))).toBe("25.000.000 ₫ · ≈ 2.000 π");
  });
  it("converts USD to VND and keeps 2 π decimals below 100", () => {
    const p = moneyParts(10, "USD", "VND", snap, "vi-VN", now);
    expect(plain(p.fiat)).toBe("250.000 ₫"); expect(p.pi).toBe("20 π"); expect(formatPi(12.345, "en-US")).toBe("12.35 π");
  });
  it("formats JPY without decimals", () => {
    expect(moneyParts(1500, "JPY", "JPY", snap, "en-US", now).fiat).toBe("¥1,500");
  });
  it("hides π when the Pi rate is missing or stale", () => {
    expect(moneyParts(10, "USD", "USD", { ...snap, pi_usd: null }, "en-US", now).piMissing).toBe(true);
    expect(moneyParts(10, "USD", "USD", { ...snap, pi_at: "2026-12-01T05:00:00Z" }, "en-US", now).pi).toBeNull();
  });
});
describe("Display currency detection", () => {
  it("uses saved choice, then GPS country, then IP country, else USD", () => {
    expect(pickDisplayCurrency({ saved: "EUR", gpsCountry: "VN", ipCountry: "JP" })).toBe("EUR");
    expect(pickDisplayCurrency({ gpsCountry: "VN", ipCountry: "JP" })).toBe("VND");
    expect(pickDisplayCurrency({ ipCountry: "JP" })).toBe("JPY");
    expect(pickDisplayCurrency({ ipCountry: "XX" })).toBe("USD");
  });
});
describe("Flight agent matching", () => {
  const base = { rating: 4, rating_count: 10, updated_at: "2026-11-01T00:00:00Z" };
  const a = { ...base, place_id: "a", departure_countries: ["VN"], destinations: ["CZ"], accepts_pi: true };
  const w = { ...base, place_id: "w", departure_countries: ["VN"], destinations: [WORLDWIDE], accepts_pi: true, rating: 5 };
  const noPi = { ...base, place_id: "n", departure_countries: ["VN"], destinations: [WORLDWIDE], accepts_pi: false };
  const other = { ...base, place_id: "o", departure_countries: ["TH"], destinations: [WORLDWIDE], accepts_pi: true };
  it("requires origin, destination or worldwide, and accepts Pi", () => {
    expect(agentServes(a, "VN", "CZ")).toBe(true); expect(agentServes(a, "VN", "FR")).toBe(false);
    expect(agentServes(w, "VN", "FR")).toBe(true); expect(agentServes(noPi, "VN", "FR")).toBe(false); expect(agentServes(other, "VN", "FR")).toBe(false);
  });
  it("ranks by rating and returns at most five", () => {
    expect(matchAgents([a, w, noPi, other], "VN", "CZ").map(x => x.place_id)).toEqual(["w", "a"]);
    expect(matchAgents(Array.from({ length: 8 }, (_, i) => ({ ...w, place_id: String(i) })), "VN", "CZ")).toHaveLength(5);
  });
});
