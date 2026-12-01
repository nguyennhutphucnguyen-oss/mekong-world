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
    <Button variant="ghost" className="home-location-button" onClick={() => { setDraft(selection); setQuery(""); setOpen(true); }}><MapPin/><span className="home-area-text"><small>{nearby ? (en ? "Current area" : "Khu vực hiện tại") : (en ? "Destination" : "Điểm đến")}</small><strong>{(nearby ? areaName : [selection.locality, selection.city, selection.country ? countryName(selection.country, language) : ""].filter(Boolean).join(", ")) || (en ? "Choose an area" : "Chọn khu vực")}</strong></span><ChevronDown size={16}/></Button>
    {!nearby && <Button variant="ghost" size="icon" aria-label={en?"Return to current area":"Trở về khu vực hiện tại"} title={en?"Return to current area":"Trở về khu vực hiện tại"} onClick={onNearby} disabled={locating}><Navigation/></Button>}
  </div><Dialog open={open} onOpenChange={setOpen}><DialogContent className="home-destination-dialog"><DialogHeader><DialogTitle>{en ? "Where would you like to go?" : "Bạn muốn chill ở đâu?"}</DialogTitle><DialogDescription>{en ? "Choose a destination, or use your current location once." : "Chọn điểm đến hoặc dùng vị trí hiện tại một lần."}</DialogDescription></DialogHeader>
    <Button variant="secondary" className="justify-start" disabled={locating} onClick={() => { onNearby(); setOpen(false); }}><Navigation/>{locating ? (en ? "Locating…" : "Đang định vị…") : hasGPS ? (en ? "Return to Near me" : "Trở về Gần tôi") : (en ? "Use my location once" : "Dùng vị trí một lần")}</Button>
    <p className="text-xs text-muted-foreground">{en ? "Only after your permission. Approximate location is sent to weather and location services; no continuous tracking." : "Chỉ khi bạn đồng ý. Vị trí xấp xỉ gửi đến nguồn thời tiết và vị trí; không theo dõi liên tục."}</p>
    {hasGPS && <Button variant="ghost" size="sm" className="justify-start text-muted-foreground" onClick={onForget}><X/>{en ? "Forget my current location" : "Quên vị trí hiện tại"}</Button>}
    <form className="grid gap-4" onSubmit={e => { e.preventDefault(); if (draft.country) { onSelect({ ...draft, mode: "destination" }); setOpen(false); } }}>
      <label className="field">{en ? "Find a country" : "Tìm quốc gia"}<div className="relative"><Search className="absolute left-3 top-3 text-muted-foreground" size={16}/><Input className="pl-9" aria-label="Find a country" placeholder={en ? "Country or territory" : "Quốc gia hoặc lãnh thổ"} value={query} onChange={e => setQuery(e.target.value)} maxLength={120}/></div></label>
      <div className="max-h-48 overflow-y-auto border border-border rounded-md" role="listbox" aria-label="Home destination country">{countries.map(c=><Button key={c} type="button" role="option" aria-selected={draft.country===c} variant={draft.country===c?"secondary":"ghost"} className="w-full justify-start" onClick={()=>setDraft({country:c,mode:"destination"})}><CountryFlag code={c} language={language}/> {countryName(c,language)}</Button>)}</div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><label className="field">{en ? "City (optional)" : "Thành phố (tùy chọn)"}<Input aria-label="Home destination city" list="home-city-options" maxLength={100} disabled={!draft.country} value={draft.city ?? ""} onChange={e => setDraft({ ...draft, city: e.target.value, locality: "", region: "" })}/><datalist id="home-city-options">{cities.map(c => <option key={c} value={c}/>)}</datalist></label><label className="field">{en ? "Locality (optional)" : "Địa phương (tùy chọn)"}<Input aria-label="Home destination locality" list="home-locality-options" maxLength={100} disabled={!draft.city} value={draft.locality ?? ""} onChange={e => setDraft({ ...draft, locality: e.target.value })}/><datalist id="home-locality-options">{localities.map(c => <option key={c} value={c}/>)}</datalist></label></div>
      <Button type="submit" disabled={!draft.country}>{en ? "Explore destination" : "Khám phá điểm đến"}</Button>
    </form>
  </DialogContent></Dialog></>;
}