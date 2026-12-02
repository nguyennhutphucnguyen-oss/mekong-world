import codes from "i18n-iso-countries/codes.json";
import en from "i18n-iso-countries/langs/en.json";
import vi from "i18n-iso-countries/langs/vi.json";
// Import the maintained data directly: no CommonJS JSON loader in browser/Worker bundles.
const localized: Record<string, Record<string, string | string[]>> = { en: en.countries, vi: vi.countries };
// XK is a user-assigned code, not an ISO 3166-1 entry.
export const COUNTRY_CODES = codes.flatMap(row => row[0] && row[0] !== "XK" ? [row[0]] : []).sort();
function names(code: string, language: string): string[] { const value = localized[language]?.[code] ?? localized["en"]?.[code]; return typeof value === "string" ? [value] : value ?? [code]; }
export function countryName(code: string, language = "en") {
  if (code === "MY" && language === "vi") return "Malaysia";
  if (localized[language]) return names(code, language)[0] ?? code;
  try { return new Intl.DisplayNames([language], {type:"region"}).of(code) ?? names(code,"en")[0] ?? code; }
  catch { return names(code,"en")[0] ?? code; }
}
/** Legacy test helper only. UI must render the shared SVG-backed CountryFlag component. */
export function countryFlag(code: string) { return COUNTRY_CODES.includes(code) ? String.fromCodePoint(...Array.from(code, c => 127397 + c.charCodeAt(0))) : ""; }
const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/\s+/g, " ").trim();
export function countryFromProfile(value: string) {
  const upper = value.trim().toUpperCase();
  if (!upper) return null;
  if (COUNTRY_CODES.includes(upper)) return upper;
  const iso = codes.find(row => row[1] === upper || row[2] === upper)?.[0];
  if (iso && COUNTRY_CODES.includes(iso)) return iso;
  const matches = COUNTRY_CODES.filter(c => [...names(c, "en"), ...names(c, "vi")].some(n => normalize(n) === normalize(value)));
  return matches.length === 1 ? matches[0] ?? null : null;
}
export function searchCountries(search: string, language: string) {
  const q = normalize(search);
  const rank = (c: string) => Math.min(...[c, ...names(c, language), ...names(c, "en"), ...names(c, "vi")].map(n => { const v = normalize(n); return v === q ? 0 : v.startsWith(q) ? 1 : v.includes(q) ? 2 : 9; }));
  return COUNTRY_CODES.map(c => [c, rank(c)] as const).filter(([, r]) => r < 9).sort((a, b) => a[1] - b[1] || countryName(a[0], language).localeCompare(countryName(b[0], language), language)).map(([c]) => c);
}