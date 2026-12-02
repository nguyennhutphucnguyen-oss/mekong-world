import { conversionStatus, convertPrice, customerCurrency, parseRates } from "./pricing";
import { FIAT_CODES } from "./place-validation";

export type RateSnapshot = { fiat?: unknown; fiat_dates?: unknown; fiat_at?: string | null; pi_usd?: number | null; pi_at?: string | null; pi_status?: string | null; checked_at?: string | null } | null | undefined;
export const PI_MAX_AGE_MS = 30 * 60_000;
const ZERO_DECIMALS = new Set(["VND", "JPY", "KRW", "IDR", "CLP", "ISK", "HUF", "PYG", "UGX", "XAF", "XOF", "LAK", "KHR", "MMK"]);

/** Locale fiat amount; no decimals for zero-decimal currencies or amounts of 1,000+. */
export function formatFiat(amount: number, currency: string, locale: string) {
  const digits = ZERO_DECIMALS.has(currency) || amount >= 1000 ? 0 : 2;
  try { return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: digits }).format(amount); }
  catch { return `${new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(amount)} ${currency}`; }
}
/** Pi with at most 2 decimals, none at 100 π or more. */
export function formatPi(value: number, locale: string) {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: value >= 100 ? 0 : 2 }).format(value)} π`;
}
/**
 * "<display-currency amount> · ≈ <x> π". Falls back to the original currency when no fiat rate exists,
 * and hides π (piMissing) when the Pi quote is absent or stale, so a wrong π is never shown.
 */
export function moneyParts(amount: number, currency: string, display: string, snapshot: RateSnapshot, locale: string, now = Date.now()) {
  const rates = parseRates(snapshot?.fiat), piUsd = snapshot?.pi_usd ?? null;
  const dates = snapshot?.fiat_dates && typeof snapshot.fiat_dates === "object" && !Array.isArray(snapshot.fiat_dates) ? snapshot.fiat_dates as Record<string, unknown> : {};
  const converted = convertPrice(amount, currency, display, rates, piUsd);
  const fiat = converted === null ? formatFiat(amount, currency, locale) : formatFiat(converted, display, locale);
  const piValue = convertPrice(amount, currency, "PI", rates, piUsd);
  // The shared Pi quote refreshes every 5 minutes; older than 30 minutes is hidden (owner decision).
  const { fiatStale } = conversionStatus(currency, "USD", dates, snapshot?.fiat_at ?? null, snapshot?.pi_at ?? null, now);
  const piAt = snapshot?.pi_at ? Date.parse(snapshot.pi_at) : NaN;
  const piStale = fiatStale || !Number.isFinite(piAt) || now - piAt > PI_MAX_AGE_MS || piAt > now + 300000;
  const pi = piValue === null || piStale ? null : formatPi(piValue, locale);
  const piReason: "not_configured" | "updating" | null = pi ? null : snapshot?.pi_status === "not_configured" ? "not_configured" : "updating";
  return { fiat, pi, piMissing: pi === null, piReason, original: formatFiat(amount, currency, locale), converted: converted !== null && currency !== display, updatedAt: snapshot?.pi_at ?? snapshot?.checked_at ?? null };
}
export function moneyText(amount: number, currency: string, display: string, snapshot: RateSnapshot, locale: string, now = Date.now()) {
  const p = moneyParts(amount, currency, display, snapshot, locale, now);
  return p.pi ? `${p.fiat} · ≈ ${p.pi}` : p.fiat;
}
/** Explicit choice wins; a chosen profile country supplies the default before location fallbacks. */
export function pickDisplayCurrency(o: { saved?: string | null; profileCountry?: string | null; gpsCountry?: string | null; ipCountry?: string | null }) {
  if (o.saved && FIAT_CODES.includes(o.saved)) return o.saved;
  for (const c of [o.profileCountry, o.gpsCountry, o.ipCountry]) { const v = c ? customerCurrency(c) : null; if (v) return v; }
  return "USD";
}
