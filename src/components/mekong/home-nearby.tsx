import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Heart, MapPin, Navigation , BadgeCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getNearbyBusinesses } from "@/lib/mekong/nearby-businesses.functions";
import { shouldRefreshNearby } from "@/lib/mekong/nearby-businesses";
import { toggleFavorite } from "@/lib/mekong/data.functions";
import type { HomePosition } from "@/lib/mekong/home-discovery";
import { useMekong, usePrivateData } from "./context";

/** While Home is open and location was granted: follow the traveller, refreshing only after >500 m or 5 minutes. */
export function useLivePoint(enabled: boolean) {
  const [point, setPoint] = useState<HomePosition | null>(null), last = useRef<{ point: HomePosition; at: number } | null>(null);
  useEffect(() => {
    if (!enabled || typeof navigator === "undefined" || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition(p => {
      const next = { latitude: p.coords.latitude, longitude: p.coords.longitude }, now = Date.now();
      if (shouldRefreshNearby(last.current, next, now)) { last.current = { point: next, at: now }; setPoint(next); }
    }, () => {}, { enableHighAccuracy: false, maximumAge: 60000, timeout: 20000 });
    return () => navigator.geolocation.clearWatch(id);
  }, [enabled]);
  return point;
}

type Card = Awaited<ReturnType<typeof getNearbyBusinesses>>["places"][number];
export function HomeNearby({ point, approximate, onAllow, locating }: { point: HomePosition | null; approximate: boolean; onAllow: () => void; locating: boolean }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en", get = useServerFn(getNearbyBusinesses);
  const rounded = point ? { latitude: Math.round(point.latitude * 1000) / 1000, longitude: Math.round(point.longitude * 1000) / 1000 } : null;
  const q = useQuery({ queryKey: ["nearby-businesses", rounded?.latitude, rounded?.longitude], queryFn: () => get({ data: rounded! }), enabled: !!rounded, staleTime: 300000, retry: false });
  return <section className="home-nearby" aria-label={en ? uiCopy.u_41aab04283 : uiCopy.u_41aab04283}>
    <div className="home-section-heading"><div><p className="section-eyebrow">{en ? uiCopy.u_7c062f6d16 : uiCopy.u_7c062f6d16}</p><h2 className="home-display-title">{en ? uiCopy.u_41aab04283 : uiCopy.u_41aab04283}</h2></div><Button asChild variant="ghost" size="icon"><Link to="/explore" aria-label={en ? uiCopy.u_f6152036a4 : uiCopy.u_f6152036a4}><ArrowRight /></Link></Button></div>
    {!point ? <div className="home-permission"><p>{en ? uiCopy.u_04c134185c : uiCopy.u_04c134185c}</p><Button disabled={locating} onClick={onAllow}><Navigation />{locating ? (en ? uiCopy.u_909cd611ce : uiCopy.u_909cd611ce) : en ? uiCopy.u_7ca27aa2b7 : uiCopy.u_7ca27aa2b7}</Button></div>
      : q.isPending ? <div className="home-nearby-grid" aria-busy="true">{[0, 1].map(i => <div key={i} className="home-nearby-card is-loading" />)}</div>
      : !q.data?.places.length ? <p className="home-empty-message">{en ? uiCopy.u_d69d780e52 : uiCopy.u_d69d780e52}</p>
      : <div className="home-nearby-grid">{q.data.places.map(p => <NearbyCard key={p.id} place={p} approximate={approximate} />)}</div>}
  </section>;
}
function NearbyCard({ place, approximate }: { place: Card; approximate: boolean }) {
 const uiCopy = useUiCopy();

  const { language, user, preferredLanguage } = useMekong(), en = language === "en", privateData = usePrivateData(), client = useQueryClient(), toggle = useServerFn(toggleFavorite);
  const saved = privateData.data?.favorites.some(f => f.place_id === place.id) ?? false;
  const m = useMutation({ mutationFn: () => toggle({ data: { place_id: place.id, saved } }), onSuccess: () => client.invalidateQueries({ queryKey: ["private"] }), onError: e => toast.error(e.message) });
  const name = language === "vi" && place.name_vi ? place.name_vi : place.name;
  const category = place.category ? (language === "vi" ? place.category.name_vi : place.category.name) : "";
  const km = new Intl.NumberFormat(preferredLanguage === "vi" ? "vi-VN" : "en-US", { maximumFractionDigits: 1 }).format(place.distance_km);
  return <article className="home-nearby-card">
    <Link to="/places/$id" params={{ id: place.id }} className="home-nearby-photo">{place.cover_url ? <img src={place.cover_url} alt={name} loading="lazy" decoding="async" /> : <span className="grid h-full place-items-center text-sm text-muted-foreground">{en ? uiCopy.u_5ca4e1c4e1 : uiCopy.u_5ca4e1c4e1}</span>}</Link>
    {user && <button type="button" className="home-nearby-heart" aria-pressed={saved} aria-label={saved ? (en ? uiCopy.u_5e4cde70f4 : uiCopy.u_5e4cde70f4) : en ? uiCopy.u_c5f3689b18 : uiCopy.u_c5f3689b18} disabled={m.isPending} onClick={() => m.mutate()}><Heart size={18} fill={saved ? "currentColor" : "none"} /></button>}
    <div className="home-nearby-body"><h3><MapPin size={15} className="shrink-0 text-primary" /><span className="truncate">{name}</span>{place.verified_business && <span className="identity-inline" title={language === "en" ? uiCopy.u_fc8e01b13b : uiCopy.u_fc8e01b13b} aria-label={language === "en" ? uiCopy.u_fc8e01b13b : uiCopy.u_fc8e01b13b}><BadgeCheck size={15}/></span>}</h3>
      <p>{[place.city, category, `${approximate ? "~" : ""}${km} km`].filter(Boolean).join(" · ")}</p></div>
    <Link to="/places/$id" params={{ id: place.id }} className="home-nearby-go" aria-label={en ? formatUi(uiCopy.u_67b6843dac, [name]) : formatUi(uiCopy.u_67b6843dac, [name])}><ArrowRight size={16} /></Link>
  </article>;
}
