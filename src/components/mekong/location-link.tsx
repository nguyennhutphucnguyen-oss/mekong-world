import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { countryName } from "@/lib/mekong/countries";
import { CountryFlag } from "./country-flag";
import { useMekong } from "./context";

/** Opens the destination view for a post's declared location; never touches the viewer's GPS. */
export function LocationLink({ country, province, locality, compact = false }: { country?: string | null | undefined; province?: string | null | undefined; locality?: string | null | undefined; compact?: boolean }) {
  const { language } = useMekong();
  const names = country ? [countryName(country, "en"), countryName(country, language)].map(n => n.toLowerCase()) : [];
  const clean = (v?: string | null) => { const t = v?.trim(); return t && !names.includes(t.toLowerCase()) ? t : undefined; };
  const city = clean(province), place = clean(locality);
  const label = [place, city, !compact && country ? countryName(country, language) : ""].filter(Boolean).join(", ");
  if (!label && !country) return null;
  const content = <>{country ? <CountryFlag code={country} language={language} size="sm"/> : <MapPin size={13}/>}<span>{label || (country ? countryName(country, language) : "")}</span></>;
  return country
    ? <Link className="location-link" to="/" search={{ mode: "destination", country, ...(city ? { city } : {}), ...(place ? { locality: place } : {}) }}>{content}</Link>
    : <Link className="location-link" to="/explore" search={{ q: label }}>{content}</Link>;
}
