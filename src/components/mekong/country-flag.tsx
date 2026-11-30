import { countryName } from "@/lib/mekong/countries";
const flags = import.meta.glob<string>("/node_modules/flag-icons/flags/4x3/*.svg", { eager: true, query: "?url", import: "default" });
export function CountryFlag({ code, language = "en" }: { code: string; language?: string }) {
  const source = flags[`/node_modules/flag-icons/flags/4x3/${code.toLowerCase()}.svg`];
  return source ? <img src={source} alt={countryName(code, language)} className="inline-block w-8 aspect-[4/3] shrink-0 object-contain" loading="lazy"/> : <span>{countryName(code, language)}</span>;
}