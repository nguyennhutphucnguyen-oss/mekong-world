import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COUNTRY_CODES, countryName } from "@/lib/mekong/countries";
import { CountryFlag } from "./country-flag";

/** One SVG-based selector; the native form value and empty selection are preserved. */
export function CountrySelect({ value, onChange, language = "en", label, placeholder, required = false }: { value: string; onChange: (code: string) => void; language?: string; label: string; placeholder?: string; required?: boolean }) {
  return <Select value={value} onValueChange={code => onChange(code === "none" ? "" : code)} required={required}>
    <SelectTrigger aria-label={label} className="h-auto min-h-10 whitespace-normal"><SelectValue placeholder={placeholder}/></SelectTrigger>
    <SelectContent>{placeholder && <SelectItem value="none">{placeholder}</SelectItem>}{COUNTRY_CODES.map(code => <SelectItem value={code} key={code} textValue={countryName(code, language)}><span className="flex items-center gap-2 whitespace-normal"><CountryFlag code={code} language={language}/><span>{countryName(code, language)}</span></span></SelectItem>)}</SelectContent>
  </Select>;
}