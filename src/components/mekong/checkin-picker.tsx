import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MapPin, Search, X, Loader2, Building2, Landmark, Utensils, BedDouble, Store, ArrowRightLeft } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { detectMomentLocation } from "@/lib/mekong/simple-moment.functions";
import { getNearbyBusinesses } from "@/lib/mekong/nearby-businesses.functions";
import { findFeedbackPlaces } from "@/lib/mekong/feedback.functions";
import { searchCheckinPlaces } from "@/lib/mekong/checkin.functions";
import { CHECKIN_COPY, popularCityRows, shortCheckinLabel, type CheckinKind, type CheckinRow } from "@/lib/mekong/checkin-search";
import { formatUi } from "@/lib/mekong/ui-copy";
import { countryName } from "@/lib/mekong/countries";
import { NO_CHECKIN, type Checkin } from "@/lib/mekong/checkin";
import { CountryFlag } from "./country-flag";
import { CountrySelect } from "./country-select";
import { useMekong } from "./context";
const PinMap = lazy(() => import("./business-pin-map"));
type Pt = { latitude: number; longitude: number };
const ASKED = "mekong-checkin-asked";

/** Auto-fill order: photo GPS → device location → empty. Manual picks anywhere in the world are always allowed. */
export function CheckinPicker({ value, onChange, auto, photoPoint = null }: { value: Checkin; onChange: (c: Checkin) => void; auto: boolean; photoPoint?: Pt | null }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en", lang = en ? "en" : "vi";
  const reverse = useServerFn(detectMomentLocation), nearbyFn = useServerFn(getNearbyBusinesses), findApp = useServerFn(findFeedbackPlaces), findOsm = useServerFn(searchCheckinPlaces), cc = CHECKIN_COPY[lang];
  const [open, setOpen] = useState(false), [ask, setAsk] = useState(false), [point, setPoint] = useState<Pt | null>(null), [busy, setBusy] = useState(false);
  const [q, setQ] = useState(""), [dq, setDq] = useState(""), level = value.level === "none" ? "local" : value.level;
  const ref = useRef(value); ref.current = value;
  const [origin, setOrigin] = useState<"photo" | "device" | null>(null), originRef = useRef(origin); originRef.current = origin;
  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 400); return () => clearTimeout(t); }, [q]);
  async function lookup(p: Pt, keepPlace = false, from: "photo" | "device" | null = null) {
    setBusy(true);
    try { const r = await reverse({ data: { ...p, consent: true, language: lang } }); if (r && !(from === "device" && originRef.current === "photo")) { if (from) setOrigin(from); onChange({ level: ref.current.level === "none" ? "local" : ref.current.level, name: keepPlace ? ref.current.name : (r.locality || r.city), city: r.city || r.region, country: r.country, placeId: keepPlace ? ref.current.placeId : null }); } }
    catch { /* lookup unavailable */ } finally { setBusy(false); }
  }
  function locate() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(pos => { const p = { latitude: pos.coords.latitude, longitude: pos.coords.longitude }; if (originRef.current === "photo") return; setPoint(p); void lookup(p, false, "device"); }, () => undefined, { timeout: 10000, maximumAge: 300000 });
  }
  useEffect(() => {
    if (!auto || typeof window === "undefined") return;
    if (localStorage.getItem(ASKED) === "yes") locate(); else if (!localStorage.getItem(ASKED)) setAsk(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);
  useEffect(() => { if (photoPoint) { setPoint(photoPoint); void lookup(photoPoint, false, "photo"); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoPoint?.latitude, photoPoint?.longitude]);
  const nearby = useQuery({ queryKey: ["checkin-nearby", point && Math.round(point.latitude * 100), point && Math.round(point.longitude * 100)], queryFn: () => nearbyFn({ data: point! }), enabled: open && !!point && !dq, staleTime: 300000, retry: false });
  const app = useQuery({ queryKey: ["checkin-app", dq], queryFn: () => findApp({ data: { name: dq, address: "" } }), enabled: open && dq.length >= 2, staleTime: 30000, retry: false });
  const [country, setCountry] = useState(value.country);
  useEffect(() => { if (value.country) setCountry(value.country); }, [value.country]);
  const osm = useQuery({ queryKey: ["checkin-search", country, dq, lang], queryFn: () => findOsm({ data: { q: dq, country, language: lang } }), enabled: open && dq.length >= 2 && !!country, staleTime: 300000, retry: false });
  const popular = popularCityRows(country);
  const pickRow = (r: CheckinRow) => { setPoint({ latitude: r.latitude, longitude: r.longitude }); setCountry(r.country); pick({ name: r.name, city: r.region, country: r.country, placeId: r.placeId ?? null }); };
  const KindIcon = ({ kind }: { kind: CheckinKind }) => { const I = kind === "city" || kind === "region" ? Building2 : kind === "landmark" ? Landmark : kind === "food" ? Utensils : kind === "lodging" ? BedDouble : kind === "app" ? MapPin : Store; return <I size={14} />; };
  const pick = (c: Omit<Checkin, "level">) => { setOrigin(null); onChange({ ...c, level }); setOpen(false); };
  const label = value.level === "none" || !value.country ? (en ? uiCopy.u_32ca19e61e : uiCopy.u_32ca19e61e)
    : value.level === "country" ? countryName(value.country, language) : shortCheckinLabel(value.name || value.city, value.name ? value.city : "", countryName(value.country, language));
  return <>
    <button type="button" className="checkin-chip" onClick={() => setOpen(true)} aria-label={en ? uiCopy.u_940e047c5a : uiCopy.u_940e047c5a}>
      {busy ? <Loader2 size={16} className="animate-spin" /> : <MapPin size={16} />}<span className="min-w-0 truncate"><strong>{uiCopy.u_a263bd3759}</strong> {label}</span>
      {value.country && <CountryFlag code={value.country} language={language} />}
    </button>
    {origin && value.level !== "none" && <p className="text-xs text-muted-foreground">{origin === "photo" ? (en ? uiCopy.u_1683ea1dcc : uiCopy.u_1683ea1dcc) : (en ? uiCopy.u_a701ab25dc : uiCopy.u_a701ab25dc)}</p>}
    {ask && <div className="checkin-ask" role="dialog" aria-label={en ? uiCopy.u_c20117e278 : uiCopy.u_c20117e278}>
      <p>{en ? uiCopy.u_2e7b516b51 : uiCopy.u_2e7b516b51}</p>
      <div className="flex gap-2"><Button type="button" size="sm" onClick={() => { localStorage.setItem(ASKED, "yes"); setAsk(false); locate(); }}>{en ? uiCopy.u_66b3fd3db3 : uiCopy.u_66b3fd3db3}</Button><Button type="button" size="sm" variant="ghost" onClick={() => { localStorage.setItem(ASKED, "no"); setAsk(false); }}>{en ? uiCopy.u_fe71eacd2b : uiCopy.u_fe71eacd2b}</Button></div>
    </div>}
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto">
        <SheetHeader><SheetTitle>{uiCopy.u_48431e7fc6}</SheetTitle><SheetDescription>{en ? uiCopy.u_5e3c03fa46 : uiCopy.u_5e3c03fa46}</SheetDescription></SheetHeader>
        <div className="mt-3 grid gap-3">
          <div className="checkin-levels" role="radiogroup" aria-label={en ? uiCopy.u_2422730a66 : uiCopy.u_2422730a66}>
            {([["local", en ? uiCopy.u_0fdc1db3bc : uiCopy.u_0fdc1db3bc], ["country", en ? uiCopy.u_222f001f96 : uiCopy.u_222f001f96]] as const).map(([id, l]) => <button key={id} type="button" role="radio" aria-checked={value.level === id} onClick={() => onChange({ ...value, level: id })}>{l}</button>)}
          </div>
          <label className="field">{cc.country}<CountrySelect value={country} detectDefault={!country} onChange={code => { setOrigin(null); setCountry(code); setQ(""); const first = popularCityRows(code)[0]; if (first) setPoint({ latitude: first.latitude, longitude: first.longitude }); onChange(value.level === "country" ? { level: "country", name: "", city: "", country: code, placeId: null } : { ...value, country: code, name: "", city: "", placeId: null }); }} language={language} label={en ? uiCopy.u_2a459ea2d5 : uiCopy.u_2a459ea2d5} placeholder={en ? uiCopy.u_3488cac67b : uiCopy.u_3488cac67b}/></label>
          {value.level !== "country" && country && <>
          <label className="checkin-search"><Search size={16} /><Input aria-label={cc.search} placeholder={cc.search} value={q} onChange={e => setQ(e.target.value)} maxLength={120} /></label>
          <ul className="checkin-results">
            {!dq && point && (nearby.data?.places ?? []).length > 0 && <li className="checkin-note">{cc.near}</li>}
            {!dq && (nearby.data?.places ?? []).slice(0, 4).map(p => <li key={p.id}><button type="button" onClick={() => pick({ name: en ? p.name : (p.name_vi || p.name), city: p.city, country, placeId: p.id })}><MapPin size={14} /><span><strong>{en ? p.name : (p.name_vi || p.name)}</strong><small>{p.city} · {p.distance_km}{uiCopy.u_08ec69f5be}</small></span></button></li>)}
            {!dq && popular.length > 0 && <li className="checkin-note">{cc.popular}</li>}
            {!dq && popular.map(r => <li key={r.name}><button type="button" onClick={() => pickRow(r)}><Building2 size={14} /><span><strong>{r.name}</strong><small>{[r.region !== r.name ? r.region : "", countryName(r.country, language)].filter(Boolean).join(" · ")}</small></span></button></li>)}
            {dq && (app.data ?? []).filter(p => !p.is_demo && p.is_published && p.country_code === country).slice(0, 4).map(p => <li key={p.id}><button type="button" onClick={() => pick({ name: p.name, city: p.locality || p.city, country: p.country_code, placeId: p.id })}><MapPin size={14} /><span><strong>{p.name}</strong><small>{p.city} · {cc.inApp}</small></span></button></li>)}
            {dq && (osm.data?.rows ?? []).map(r => <li key={`${r.name}|${r.region}|${r.latitude}`}><button type="button" onClick={() => pickRow(r)}><KindIcon kind={r.kind} /><span><strong>{r.name}</strong><small className="truncate">{[r.region !== r.name ? r.region : "", countryName(r.country, language)].filter(Boolean).join(" · ")}</small></span></button></li>)}
            {dq && osm.data?.hint && <li><button type="button" className="checkin-hint" onClick={() => pickRow(osm.data!.hint!)}><ArrowRightLeft size={14} /><span><strong>{formatUi(cc.didYouMean, [`${osm.data.hint.name}, ${countryName(osm.data.hint.country, language)}`])}</strong><small>{cc.switchCountry} →</small></span></button></li>}
            {dq && osm.data && !osm.data.rows.length && !osm.data.hint && !osm.isFetching && <li className="checkin-note">{osm.data.unavailable ? cc.error : cc.noResults}</li>}
            {dq && (app.isFetching || osm.isFetching) && <li className="checkin-note">{cc.searching}</li>}
            {osm.isError && <li className="checkin-note">{cc.error}</li>}
          </ul>
          <small className="text-xs text-muted-foreground">{cc.osm}</small></>}
          {point && <Suspense fallback={null}><div className="checkin-map"><PinMap point={point} onChange={p => { if (Math.abs(p.latitude - point.latitude) + Math.abs(p.longitude - point.longitude) > 1e-6) { setPoint(p); void lookup(p); } }} /></div></Suspense>}
          <Button type="button" variant="ghost" className="justify-start" onClick={() => { setOrigin(null); onChange(NO_CHECKIN); setOpen(false); }}><X />{en ? uiCopy.u_9b28220544 : uiCopy.u_9b28220544}</Button>
        </div>
      </SheetContent>
    </Sheet>
  </>;
}
