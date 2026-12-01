import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { COUNTRY_CODES, countryName, countryFromProfile, searchCountries } from "@/lib/mekong/countries";
import {fillEmptyProfileCountry} from "@/lib/mekong/profile-country";
import { lookupGlobalLocation } from "@/lib/mekong/global-places.functions";
import { CountryFlag } from "./country-flag";
import { useMekong } from "./context";
import { useDiscoveryLocation } from "./discovery-location";

/** Shares Home's ISO catalog and accent-insensitive search; never prompts for GPS or changes browsing GPS. */
export function CountrySelect({ value, onChange, language = "en", label, placeholder, required = false, name, detectDefault = false }: { value: string; onChange: (code: string) => void; language?: string; label: string; placeholder?: string; required?: boolean; name?: string; detectDefault?: boolean }) {
 const uiCopy = useUiCopy();

  const [open, setOpen] = useState(false), [search, setSearch] = useState("");
  const { user } = useMekong(), { position } = useDiscoveryLocation(), lookup = useServerFn(lookupGlobalLocation);
  const en = language === "en", code = countryFromProfile(value) ?? "";
  const detected = useQuery({ queryKey: ["private", "picker-country", user?.id, position?.latitude, position?.longitude], enabled: !!user && (open || detectDefault), staleTime: 300000, retry: false,
    queryFn: async () => {
      let point = position;
      if (!point) {
        const permission = await navigator.permissions?.query({ name: "geolocation" }).catch(() => null);
        if (permission?.state !== "granted") return null;
        point = await new Promise<{latitude:number;longitude:number} | null>(resolve => navigator.geolocation.getCurrentPosition(p => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }), () => resolve(null), { timeout: 8000, maximumAge: 60000 }));
      }
      if (!point) return null;
      return (await lookup({ data: { ...point, consent: true, language: en ? "en" : "vi" } }))?.country ?? null;
    } });
  useEffect(() => { const code=fillEmptyProfileCountry(value,detected.data);if(detectDefault&&!value.trim()&&code)onChange(code); }, [detectDefault, value, detected.data, onChange]);
  const all = search.trim() ? searchCountries(search, language) : [...COUNTRY_CODES].sort((a,b) => countryName(a,language).localeCompare(countryName(b,language),language));
  const select = (c: string) => { onChange(c); setOpen(false); setSearch(""); };
  const row = (c: string, pinned = false) => <Button key={c} variant="ghost" type="button" className="w-full justify-start min-h-12 h-auto" onClick={() => select(c)} aria-pressed={code === c}><CountryFlag code={c} language={language}/><span className="min-w-0 whitespace-normal text-left">{countryName(c,language)}</span>{pinned && <MapPin className="ml-auto text-primary"/>}</Button>;
  return <>
    {name && <input type="hidden" name={name} value={code}/>}
    <Button type="button" variant="outline" aria-label={label} aria-haspopup="dialog" aria-expanded={open} aria-required={required} className="w-full justify-start min-h-10 h-auto" onClick={() => setOpen(true)}>{code && <CountryFlag code={code} language={language}/>}<span className="min-w-0 truncate">{code ? countryName(code,language) : placeholder ?? (en ? uiCopy.u_3488cac67b : uiCopy.u_3488cac67b)}</span><ChevronDown className="ml-auto"/></Button>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="h-[80dvh] flex flex-col"><SheetHeader><SheetTitle>{label}</SheetTitle></SheetHeader><Input aria-label={en ? uiCopy.u_ff35bacf4c : uiCopy.u_ff35bacf4c} placeholder={en ? uiCopy.u_ff35bacf4c : uiCopy.u_ff35bacf4c} value={search} maxLength={60} onChange={e => setSearch(e.target.value)} autoFocus/>
      <div className="overflow-y-auto flex-1 mt-3" role="group" aria-label={en ? uiCopy.u_7ec98dffd3 : uiCopy.u_7ec98dffd3}>
        {!search && detected.data && <div className="border-b border-border mb-2">{row(detected.data,true)}</div>}
        {placeholder && !required && <Button type="button" variant="ghost" className="w-full justify-start" onClick={() => select("")}>{placeholder}</Button>}
        {all.filter(c => !!search || c !== detected.data).map(c => row(c))}
        {!all.length && <p className="text-muted-foreground p-3">{en ? uiCopy.u_ebad8af1a3 : uiCopy.u_ebad8af1a3}</p>}
      </div></SheetContent></Sheet>
  </>;
}
export function CountryField({ defaultValue = "", name = "country", language, label, required = false, onChange }: { defaultValue?: string; name?: string; language: string; label: string; required?: boolean; onChange?:(code:string)=>void }) {
  const [value, setValue] = useState(countryFromProfile(defaultValue) ?? "");
  const [edited,setEdited]=useState(false);
  useEffect(()=>{if(!edited)setValue(countryFromProfile(defaultValue)??"");},[defaultValue,edited]);
  return <CountrySelect value={value} onChange={code=>{setValue(code);setEdited(true);onChange?.(code);}} name={name} language={language} label={label} required={required}/>;
}
