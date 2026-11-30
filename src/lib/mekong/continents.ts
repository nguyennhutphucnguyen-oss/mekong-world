import geography from "world-countries/countries.json";
import { COUNTRY_CODES, countryName } from "./countries";
export const CONTINENTS = ["Asia", "Africa", "Europe", "North America", "South America", "Oceania", "Antarctica"] as const;
export type Continent = typeof CONTINENTS[number];
export const CONTINENT_NAMES: Record<Continent, string> = { Asia: "Châu Á", Africa: "Châu Phi", Europe: "Châu Âu", "North America": "Bắc Mỹ", "South America": "Nam Mỹ", Oceania: "Châu Đại Dương", Antarctica: "Châu Nam Cực" };
// mledoze/world-countries v5.1.0, ODbL. Single directory assignment for transcontinental entries.
export function continentOf(code: string): Continent | null {
  if (!COUNTRY_CODES.includes(code)) return null;
  const entry = geography.find(c => c.cca2 === code);
  if (!entry) return null;
  if (entry.region === "Americas") return entry.subregion === "South America" ? "South America" : "North America";
  if (entry.region === "Antarctic") return "Antarctica";
  return CONTINENTS.find(c => c === entry.region) ?? null;
}
export type CountryPhotoCount = { country_code: string; photo_count: number | string };
export function sortedCountries(codes: string[], rows: CountryPhotoCount[], language: string) {
  const counts = new Map(rows.map(r => [r.country_code, Number(r.photo_count)]));
  return [...codes].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || countryName(a, language).localeCompare(countryName(b, language), language));
}
export function topPhotoCountries(rows: CountryPhotoCount[], language: string) { return sortedCountries(rows.filter(r => COUNTRY_CODES.includes(r.country_code) && Number(r.photo_count) > 0).map(r => r.country_code), rows, language).slice(0, 5); }
const CONTINENT_REGION_CODES: Record<Continent, string> = { Asia:"142", Africa:"002", Europe:"150", "North America":"003", "South America":"005", Oceania:"009", Antarctica:"AQ" };
export function continentName(continent: Continent, language: string) {
  if (language === "vi") return CONTINENT_NAMES[continent];
  if (language === "en") return continent;
  try { return new Intl.DisplayNames([language], { type:"region" }).of(CONTINENT_REGION_CODES[continent]) ?? continent; }
  catch { return continent; }
}
