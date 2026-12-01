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
  const { language } = useMekong(), en = language === "en", get = useServerFn(getNearbyBusinesses);
  const rounded = point ? { latitude: Math.round(point.latitude * 1000) / 1000, longitude: Math.round(point.longitude * 1000) / 1000 } : null;
  const q = useQuery({ queryKey: ["nearby-businesses", rounded?.latitude, rounded?.longitude], queryFn: () => get({ data: rounded! }), enabled: !!rounded, staleTime: 300000, retry: false });
  return <section className="home-nearby" aria-label={en ? "Good places, close by" : "Chốn hay, ngay gần bạn"}>
    <div className="home-section-heading"><div><p className="section-eyebrow">{en ? "A LITTLE CLOSER" : "GẦN BẠN HƠN"}</p><h2 className="home-display-title">{en ? "Good places, close by" : "Chốn hay, ngay gần bạn"}</h2></div><Button asChild variant="ghost" size="icon"><Link to="/explore" aria-label={en ? "Explore all" : "Khám phá tất cả"}><ArrowRight /></Link></Button></div>
    {!point ? <div className="home-permission"><p>{en ? "Allow location to find good places near you. Used only while the app is open; your position is never saved." : "Cho phép vị trí để tìm chốn hay gần bạn. Chỉ dùng khi đang mở app, không lưu vị trí của bạn."}</p><Button disabled={locating} onClick={onAllow}><Navigation />{locating ? (en ? "Locating…" : "Đang định vị…") : en ? "Allow location" : "Cho phép vị trí"}</Button></div>
      : q.isPending ? <div className="home-nearby-grid" aria-busy="true">{[0, 1].map(i => <div key={i} className="home-nearby-card is-loading" />)}</div>
      : !q.data?.places.length ? <p className="home-empty-message">{en ? "No registered places within 50 km yet." : "Chưa có địa điểm đăng ký trong vòng 50 km."}</p>
      : <div className="home-nearby-grid">{q.data.places.map(p => <NearbyCard key={p.id} place={p} approximate={approximate} />)}</div>}
  </section>;
}
function NearbyCard({ place, approximate }: { place: Card; approximate: boolean }) {
  const { language, user, preferredLanguage } = useMekong(), en = language === "en", privateData = usePrivateData(), client = useQueryClient(), toggle = useServerFn(toggleFavorite);
  const saved = privateData.data?.favorites.some(f => f.place_id === place.id) ?? false;
  const m = useMutation({ mutationFn: () => toggle({ data: { place_id: place.id, saved } }), onSuccess: () => client.invalidateQueries({ queryKey: ["private"] }), onError: e => toast.error(e.message) });
  const name = language === "vi" && place.name_vi ? place.name_vi : place.name;
  const category = place.category ? (language === "vi" ? place.category.name_vi : place.category.name) : "";
  const km = new Intl.NumberFormat(preferredLanguage === "vi" ? "vi-VN" : "en-US", { maximumFractionDigits: 1 }).format(place.distance_km);
  return <article className="home-nearby-card">
    <Link to="/places/$id" params={{ id: place.id }} className="home-nearby-photo">{place.cover_url ? <img src={place.cover_url} alt={name} loading="lazy" decoding="async" /> : <span className="grid h-full place-items-center text-sm text-muted-foreground">{en ? "No photo yet" : "Chưa có ảnh"}</span>}</Link>
    {user && <button type="button" className="home-nearby-heart" aria-pressed={saved} aria-label={saved ? (en ? "Remove from favorites" : "Bỏ yêu thích") : en ? "Add to favorites" : "Thêm yêu thích"} disabled={m.isPending} onClick={() => m.mutate()}><Heart size={18} fill={saved ? "currentColor" : "none"} /></button>}
    <div className="home-nearby-body"><h3><MapPin size={15} className="shrink-0 text-primary" /><span className="truncate">{name}</span>{place.verified_business && <span className="identity-inline" title={language === "en" ? "Verified business" : "Doanh nghiệp đã xác minh"} aria-label={language === "en" ? "Verified business" : "Doanh nghiệp đã xác minh"}><BadgeCheck size={15}/></span>}</h3>
      <p>{[place.city, category, `${approximate ? "~" : ""}${km} km`].filter(Boolean).join(" · ")}</p></div>
    <Link to="/places/$id" params={{ id: place.id }} className="home-nearby-go" aria-label={en ? `Open ${name}` : `Mở ${name}`}><ArrowRight size={16} /></Link>
  </article>;
}
