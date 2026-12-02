import { countryName } from "@/lib/mekong/countries";
import { countryFlagSource } from "@/lib/mekong/country-flag-assets";
import { Globe2 } from "lucide-react";
export function CountryFlag({ code, language = "en", size = "md" }: { code: string; language?: string; size?: "sm" | "md" | "lg" }) {
  const source = countryFlagSource(code);
  const className = `country-flag-image country-flag-${size}`;
  return source ? <img src={source} alt={countryName(code.toUpperCase(), language)} className={className} loading="lazy"/> : <Globe2 className={`${className} country-flag-globe`} aria-label={language === "vi" ? "Thế giới" : "World"} role="img"/>;
}