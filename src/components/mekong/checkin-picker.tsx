import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MapPin, Search, X, Loader2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { detectMomentLocation } from "@/lib/mekong/simple-moment.functions";
import { getNearbyBusinesses } from "@/lib/mekong/nearby-businesses.functions";
import { findFeedbackPlaces } from "@/lib/mekong/feedback.functions";
import { findWeatherLocation } from "@/lib/mekong/safety.functions";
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
  const reverse = useServerFn(detectMomentLocation), nearbyFn = useServerFn(getNearbyBusinesses), findApp = useServerFn(findFeedbackPlaces), findOsm = useServerFn(findWeatherLocation);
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
  const osm = useQuery({ queryKey: ["checkin-osm", dq, lang], queryFn: () => findOsm({ data: { q: dq, language: lang } }), enabled: open && dq.length >= 3, staleTime: 300000, retry: false });
  const pick = (c: Omit<Checkin, "level">) => { setOrigin(null); onChange({ ...c, level }); setOpen(false); };
  const label = value.level === "none" || !value.country ? (en ? uiCopy.u_32ca19e61e : uiCopy.u_32ca19e61e)
    : value.level === "country" ? countryName(value.country, language) : [value.name, value.city, countryName(value.country, language)].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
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
          {value.level === "country" && <label className="field">{en ? uiCopy.u_cf5fbc4680 : uiCopy.u_cf5fbc4680}<CountrySelect value={value.country} onChange={code => { setOrigin(null); onChange({ level: "country", name: "", city: "", country: code, placeId: null }); }} language={language} label={en ? uiCopy.u_2a459ea2d5 : uiCopy.u_2a459ea2d5} placeholder={en ? uiCopy.u_3488cac67b : uiCopy.u_3488cac67b}/></label>}
          <label className="checkin-search"><Search size={16} /><Input aria-label={en ? uiCopy.u_b9cc85579c : uiCopy.u_b9cc85579c} placeholder={en ? uiCopy.u_e3875030d2 : uiCopy.u_e3875030d2} value={q} onChange={e => setQ(e.target.value)} maxLength={120} /></label>
          <ul className="checkin-results">
            {!dq && (nearby.data?.places ?? []).slice(0, 6).map(p => <li key={p.id}><button type="button" onClick={() => pick({ name: en ? p.name : (p.name_vi || p.name), city: p.city, country: value.country, placeId: p.id })}><MapPin size={14} /><span><strong>{en ? p.name : (p.name_vi || p.name)}</strong><small>{p.city} · {p.distance_km}{uiCopy.u_08ec69f5be}</small></span></button></li>)}
            {dq && (app.data ?? []).filter(p => !p.is_demo && p.is_published).slice(0, 5).map(p => <li key={p.id}><button type="button" onClick={() => pick({ name: p.name, city: p.locality || p.city, country: p.country_code, placeId: p.id })}><MapPin size={14} /><span><strong>{p.name}</strong><small>{p.city}{uiCopy.u_0503986074}</small></span></button></li>)}
            {dq && (osm.data?.rows ?? []).filter(r => r.country_code).map(r => { const parts = r.name.split(",").map(s => s.trim()); return <li key={r.name}><button type="button" onClick={() => { setPoint({ latitude: r.latitude, longitude: r.longitude }); pick({ name: parts[0] ?? "", city: parts[1] ?? "", country: r.country_code!, placeId: null }); }}><MapPin size={14} /><span><strong>{parts[0]}</strong><small className="truncate">{parts.slice(1, 3).join(", ")}{uiCopy.u_0003b2e3a8}</small></span></button></li>; })}
            {dq && (app.isFetching || osm.isFetching) && <li className="checkin-note">{en ? uiCopy.u_d568a52f70 : uiCopy.u_d568a52f70}</li>}
          </ul>
          {point && <Suspense fallback={null}><div className="checkin-map"><PinMap point={point} onChange={p => { if (Math.abs(p.latitude - point.latitude) + Math.abs(p.longitude - point.longitude) > 1e-6) { setPoint(p); void lookup(p); } }} /></div></Suspense>}
          <Button type="button" variant="ghost" className="justify-start" onClick={() => { setOrigin(null); onChange(NO_CHECKIN); setOpen(false); }}><X />{en ? uiCopy.u_9b28220544 : uiCopy.u_9b28220544}</Button>
        </div>
      </SheetContent>
    </Sheet>
  </>;
}
