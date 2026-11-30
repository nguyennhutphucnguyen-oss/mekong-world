import { z } from "zod";
import countryToCurrency from "country-to-currency";
import { FIAT_CODES } from "./place-validation";
export const fiatResponseSchema = z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>Number.isFinite(Date.parse(s))), base: z.literal("USD"), quote: z.string().min(1).max(20), rate: z.number().finite().positive() })).min(1);
export const piResponseSchema = z.object({ "pi-network": z.object({ usd: z.number().finite().positive(), last_updated_at: z.number().positive() }) });
export function parseRates(value: unknown): Record<string,number> {
  const r=z.record(z.string(),z.number().finite().positive()).safeParse(value); return r.success?r.data:{};
}
export function convertPrice(amount:number, from:string, to:string, rates:Record<string,number>, piUsd:number|null) {
  if (!Number.isFinite(amount) || amount < 0) return null;
  if(from===to) return amount;
  const source=rates[from]; const target=to==="PI"?piUsd:rates[to];
  if(!source || !target || !Number.isFinite(source) || !Number.isFinite(target) || source<=0 || target<=0) return null;
  return to==="PI" ? amount/source/target : amount/source*target;
}
export function rateIsStale(at:string|null, kind:"fiat"|"pi", now=Date.now()) {
  return !at || !Number.isFinite(Date.parse(at)) || now-Date.parse(at)>(kind==="pi"?300000:3*86400000) || Date.parse(at)>now+300000;
}
// Country lookup is not an exchange rate; unknown countries never imply a quote.
export function customerCurrency(country: string, locales: readonly string[] = []) {
  const entries: Readonly<Record<string, string>> = countryToCurrency;
  const normalized = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f\s_-]/g, "").toLowerCase();
  let region = country.trim().toUpperCase();
  if (!entries[region]) {
    const names = [new Intl.DisplayNames(["en"], { type: "region" }), new Intl.DisplayNames(["vi"], { type: "region" })];
    region = Object.keys(entries).find(code => names.some(n => normalized(n.of(code) ?? "") === normalized(country))) ?? "";
    if (["vietnam", "viet nam"].includes(country.trim().toLowerCase())) region = "VN";
  }
  for (const locale of locales) {
    if (entries[region]) break;
    try { region = new Intl.Locale(locale).region ?? ""; } catch { /* Unknown locale requires an explicit choice. */ }
  }
  const currency = entries[region];
  return currency && FIAT_CODES.includes(currency) ? currency : null;
}
export function buildFiatSnapshot(value: unknown, now = Date.now()) {
  const rows = fiatResponseSchema.parse(value).filter(row => FIAT_CODES.includes(row.quote));
  if (!rows.length || rows.some(row => Date.parse(row.date) > now + 300000)) throw new Error("Invalid fiat source timestamp");
  const rates: Record<string, number> = {};
  const dates: Record<string, string> = {};
  for (const row of rows) { rates[row.quote] = row.rate; dates[row.quote] = `${row.date}T00:00:00Z`; }
  const oldest = rows.map(row => row.date).sort()[0];
  if (!oldest) throw new Error("Missing rate date");
  // USD/USD is the base identity, not a fabricated conversion quote.
  rates["USD"] = 1; dates["USD"] = `${oldest}T00:00:00Z`;
  return { fiat: rates, fiat_dates: dates, fiat_at: `${oldest}T00:00:00Z` };
}
export function buildPiSnapshot(value: unknown, now = Date.now()) {
  const quote = piResponseSchema.parse(value)["pi-network"];
  const timestamp = quote.last_updated_at * 1000;
  if (timestamp > now + 300000 || !Number.isFinite(new Date(timestamp).getTime())) throw new Error("Invalid Pi source timestamp");
  return { pi_usd: quote.usd, pi_at: new Date(timestamp).toISOString() };
}
export function conversionStatus(from: string, to: string, dates: Record<string, unknown>, fiatAt: string | null, piAt: string | null, now = Date.now()) {
  const at = (code: string) => typeof dates[code] === "string" ? dates[code] : fiatAt;
  return {
    fiatStale: from !== to && (rateIsStale(at(from), "fiat", now) || rateIsStale(at(to), "fiat", now)),
    piStale: rateIsStale(at(from), "fiat", now) || rateIsStale(piAt, "pi", now),
    sourceAt: at(from), targetAt: at(to),
  };
}
