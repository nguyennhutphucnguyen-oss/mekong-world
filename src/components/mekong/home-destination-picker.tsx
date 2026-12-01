import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { CountryFlag } from "@/components/mekong/country-flag";
import { useState } from "react";
import { MapPin, Search, Navigation, X, ChevronDown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { COUNTRY_CODES, countryName, searchCountries } from "@/lib/mekong/countries";
import type { HomeSelection } from "@/lib/mekong/home-discovery";
import { globalExploreQuery } from "@/lib/mekong/global-places.queries";
import { useMekong } from "./context";

type Locality = { country_code: string; province: string; city: string; locality: string };
export function HomeDestinationPicker({ areaName, selection, locations, onSelect, onNearby, onForget, locating, hasGPS }: { areaName?: string; selection: HomeSelection; locations: Locality[]; onSelect: (area: HomeSelection) => void; onNearby: () => void; onForget: () => void; locating: boolean; hasGPS: boolean }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en";
  const [open, setOpen] = useState(false), [query, setQuery] = useState("");
  const [draft, setDraft] = useState<HomeSelection>(selection);
  const countries = query.trim() ? searchCountries(query, language) : COUNTRY_CODES;
  const geography = useQuery({ ...globalExploreQuery({ ...(draft.country ? { country: draft.country } : {}), ...(draft.city ? { city: draft.city } : {}) }), enabled: open && !!draft.country, retry: false });
  const available = geography.data?.locations ?? locations;
  const cities = [...new Set(available.filter(p => p.country_code === draft.country).map(p => p.city).filter(Boolean))];
  const localities = [...new Set(available.filter(p => p.country_code === draft.country && (!draft.city || p.city === draft.city)).map(p => p.locality).filter(Boolean))];
  const nearby = selection.mode !== "destination";
  return <><div className="home-location-toolbar">
    <Button variant="ghost" className="home-location-button" onClick={() => { setDraft(selection); setQuery(""); setOpen(true); }}><MapPin/><span className="home-area-text"><small>{nearby ? (en ? uiCopy.u_4631753bcc : uiCopy.u_4631753bcc) : (en ? uiCopy.u_8dc001232f : uiCopy.u_8dc001232f)}</small><strong>{(nearby ? areaName : [selection.locality, selection.city, selection.country ? countryName(selection.country, language) : ""].filter(Boolean).join(", ")) || (en ? uiCopy.u_d20a2faa65 : uiCopy.u_d20a2faa65)}</strong></span><ChevronDown size={16}/></Button>
    {!nearby && <Button variant="ghost" size="icon" aria-label={en?uiCopy.u_5b9f4af40b:uiCopy.u_5b9f4af40b} title={en?uiCopy.u_5b9f4af40b:uiCopy.u_5b9f4af40b} onClick={onNearby} disabled={locating}><Navigation/></Button>}
  </div><Dialog open={open} onOpenChange={setOpen}><DialogContent className="home-destination-dialog"><DialogHeader><DialogTitle>{en ? uiCopy.u_ec9f0fe70b : uiCopy.u_ec9f0fe70b}</DialogTitle><DialogDescription>{en ? uiCopy.u_fbc2b8ad30 : uiCopy.u_fbc2b8ad30}</DialogDescription></DialogHeader>
    <Button variant="secondary" className="justify-start" disabled={locating} onClick={() => { onNearby(); setOpen(false); }}><Navigation/>{locating ? (en ? uiCopy.u_909cd611ce : uiCopy.u_909cd611ce) : hasGPS ? (en ? uiCopy.u_3609d1387f : uiCopy.u_3609d1387f) : (en ? uiCopy.u_db66c02d46 : uiCopy.u_db66c02d46)}</Button>
    <p className="text-xs text-muted-foreground">{en ? uiCopy.u_8a39375366 : uiCopy.u_8a39375366}</p>
    {hasGPS && <Button variant="ghost" size="sm" className="justify-start text-muted-foreground" onClick={onForget}><X/>{en ? uiCopy.u_278fd8daa5 : uiCopy.u_278fd8daa5}</Button>}
    <form className="grid gap-4" onSubmit={e => { e.preventDefault(); if (draft.country) { onSelect({ ...draft, mode: "destination" }); setOpen(false); } }}>
      <label className="field">{en ? uiCopy.u_ff35bacf4c : uiCopy.u_ff35bacf4c}<div className="relative"><Search className="absolute left-3 top-3 text-muted-foreground" size={16}/><Input className="pl-9" aria-label={uiCopy.u_ff35bacf4c} placeholder={en ? uiCopy.u_a05f9e0358 : uiCopy.u_a05f9e0358} value={query} onChange={e => setQuery(e.target.value)} maxLength={120}/></div></label>
      <div className="max-h-48 overflow-y-auto border border-border rounded-md" role="listbox" aria-label={uiCopy.u_870ef27ee1}>{countries.map(c=><Button key={c} type="button" role="option" aria-selected={draft.country===c} variant={draft.country===c?"secondary":"ghost"} className="w-full justify-start" onClick={()=>setDraft({country:c,mode:"destination"})}><CountryFlag code={c} language={language}/> {countryName(c,language)}</Button>)}</div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><label className="field">{en ? uiCopy.u_aab1da697e : uiCopy.u_aab1da697e}<Input aria-label={uiCopy.u_a50d8117e4} list="home-city-options" maxLength={100} disabled={!draft.country} value={draft.city ?? ""} onChange={e => setDraft({ ...draft, city: e.target.value, locality: "", region: "" })}/><datalist id="home-city-options">{cities.map(c => <option key={c} value={c}/>)}</datalist></label><label className="field">{en ? uiCopy.u_98ee76fdad : uiCopy.u_98ee76fdad}<Input aria-label={uiCopy.u_a1cd5d428a} list="home-locality-options" maxLength={100} disabled={!draft.city} value={draft.locality ?? ""} onChange={e => setDraft({ ...draft, locality: e.target.value })}/><datalist id="home-locality-options">{localities.map(c => <option key={c} value={c}/>)}</datalist></label></div>
      <Button type="submit" disabled={!draft.country}>{en ? uiCopy.u_e816d8093c : uiCopy.u_e816d8093c}</Button>
    </form>
  </DialogContent></Dialog></>;
}