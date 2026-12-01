import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MapPin, Camera, Compass, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { lookupGlobalLocation } from "@/lib/mekong/global-places.functions";
import { findWeatherLocation } from "@/lib/mekong/safety.functions";
import { nearbyReferencesQuery } from "@/lib/mekong/knowledge.queries";
import { detectArrival, type ArrivalMemory } from "@/lib/mekong/knowledge";
import { countryName } from "@/lib/mekong/countries";
import { useDiscoveryLocation } from "./discovery-location";
import { useMekong } from "./context";
import { NearbyCheckIns } from "./explorer";
const STORE = "mekong-arrival-v1";
const read = (): ArrivalMemory | null => { try { const v = JSON.parse(localStorage.getItem(STORE) ?? "null"); return v && typeof v.key === "string" ? v : null; } catch { return null; } };
const write = (v: ArrivalMemory) => { try { localStorage.setItem(STORE, JSON.stringify(v)); } catch { /* storage unavailable: no arrival memory */ } };

/** Geocoder display names are full addresses; keep the settlement (last non-numeric part before the country). */
function cityFromAddress(name: string, country: string) {
  const parts = name.split(",").map(x => x.trim()).filter(x => x && !/^\d[\d -]*$/.test(x) && x.toLowerCase() !== countryName(country, "en").toLowerCase() && x !== countryName(country, "vi"));
  return parts.at(-1) ?? "";
}
/** Arrival welcome from consented, foreground GPS only. No background tracking; memory stays on this device. */
export type ArrivalNotice = { place: string | null; open: () => void; later: () => void };
/** With children, an arrival becomes a notification (bell/banner) instead of opening the welcome dialog by itself. */
export function SmartArrival({ children }: { children?: (s: ArrivalNotice) => ReactNode } = {}) {
  const { language, user, preferredLanguage } = useMekong(), en = language === "en";
  const gps = useDiscoveryLocation();
  const lookup = useServerFn(lookupGlobalLocation), find = useServerFn(findWeatherLocation);
  const area = useQuery({ queryKey: ["arrival-area", gps.position, language, !!user], queryFn: async () => {
    if (!gps.position) return null;
    if (user) return lookup({ data: { ...gps.position, consent: true, language } });
    const r = await find({ data: { q: `${gps.position.latitude.toFixed(4)}, ${gps.position.longitude.toFixed(4)}`, language } });
    const p = r.rows[0]; return p?.country_code ? { country: p.country_code, city: cityFromAddress(p.name, p.country_code), locality: "", region: "" } : null;
  }, enabled: !!gps.position, staleTime: 604800000, retry: false });
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(false), [arrived, setArrived] = useState(false);
  const refs = useQuery({ ...nearbyReferencesQuery(open ? gps.position : null, preferredLanguage) });
  useEffect(() => {
    const a = area.data, p = gps.position; if (!a || !p || !a.country) return;
    const area3 = { country: a.country, city: a.city ?? "", locality: a.locality ?? "" };
    const prev = read(), { arrived, key } = detectArrival(prev, area3, p, Date.now());
    if (arrived) { if (children) setArrived(true); else setOpen(true); }
    if (!prev || arrived || prev.key !== key) write({ key, lat: Math.round(p.latitude * 10) / 10, lon: Math.round(p.longitude * 10) / 10, dismissed: prev?.dismissed ?? {} });
  }, [area.data, gps.position]);
  function later() { const prev = read(); if (prev) write({ ...prev, dismissed: { ...prev.dismissed, [prev.key]: Date.now() } }); setOpen(false); setArrived(false); }
  const a = area.data; if (!a) return children ? <>{children({ place: null, open: () => {}, later: () => {} })}</> : null;
  const place = [a.locality, a.city].filter(Boolean).join(", ") || countryName(a.country, language);
  const destination = { mode: "destination" as const, country: a.country, ...(a.city ? { city: a.city } : {}), ...(a.locality ? { locality: a.locality } : {}) };
  const order = ["heritage", "attraction", "museum", "nature", "restaurant", "cafe", "hotel"];
  const top = order.flatMap(k => (refs.data?.rows ?? []).filter(r => r.kind === k).slice(0, 2)).slice(0, 8);
  return <>{children?.({ place: arrived ? place : null, open: () => setOpen(true), later })}<Dialog open={open} onOpenChange={v => { if (!v) later(); }}><DialogContent className="reward-dialog">
    <DialogHeader><DialogTitle><MapPin className="inline text-primary" size={18} /> {en ? `Welcome to ${place}` : `Chào mừng đến ${place}`}</DialogTitle><DialogDescription>{en ? "Detected from the location you shared while the app is open. Nothing is shared publicly." : "Xác định từ vị trí bạn chia sẻ khi đang mở ứng dụng. Không công khai."}</DialogDescription></DialogHeader>
    <div className="flex flex-wrap gap-2">{user ? <Button onClick={() => setChecking(v => !v)} aria-expanded={checking}><Camera />{en ? "Check In" : "Check-in"}</Button> : <Button asChild><Link to="/auth" onClick={() => setOpen(false)}><Camera />{en ? "Check In" : "Check-in"}</Link></Button>}<Button asChild variant="outline"><Link to="/" search={destination} onClick={later}><Compass />{en ? "Explore" : "Khám phá"}</Link></Button><Button variant="ghost" onClick={later}>{en ? "Later" : "Để sau"}</Button></div>
    {checking && gps.position && <NearbyCheckIns en={en} position={gps.position} />}
    <h3 className="mt-3 font-semibold">{en ? "Worth a look nearby" : "Đáng ghé gần đây"}</h3>
    {refs.isFetching ? <p aria-busy="true" className="muted-note">{en ? "Loading…" : "Đang tải…"}</p> : top.length ? <ul className="arrival-list">{top.map(r => <li key={r.id}><a href={r.source_url} target="_blank" rel="noopener noreferrer">{r.name}</a> <small>{r.kind}{r.distance_km !== null ? ` · ${r.distance_km} km` : ""} · {en ? "reference, no rating" : "tham khảo, chưa đánh giá"}</small></li>)}</ul> : <p className="muted-note">{en ? "No sourced places found nearby yet." : "Chưa tìm thấy địa điểm có nguồn gần đây."}</p>}
    <Button asChild variant="link" className="px-0"><Link to="/explore" search={{ country: a.country, ...(a.city ? { city: a.city } : {}), sort: "reliable" }} onClick={later}>{en ? "Explore Deeper · categories, ratings, distance, prices, hours" : "Khám phá sâu · danh mục, đánh giá, khoảng cách, giá, giờ"}<ExternalLink /></Link></Button>
    <p className="muted-note text-xs">{en ? "Locality stamps are separate from place check-ins; this welcome alone never awards a stamp or check-in." : "Dấu địa phương tách biệt với check-in địa điểm; lời chào này không tự cấp dấu hay check-in."}</p>
  </DialogContent></Dialog></>;
}
