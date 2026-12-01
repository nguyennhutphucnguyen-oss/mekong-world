import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bell, MapPin, Plane, TriangleAlert, X, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { publicSafetyQuery } from "@/lib/mekong/safety.queries";
import { getMySafety } from "@/lib/mekong/safety.functions";
import { homeSafetyAlerts } from "@/lib/mekong/home-discovery";
import { getMyFlightQuotes } from "@/lib/mekong/flight-agents.functions";
import { useDiscoveryLocation } from "./discovery-location";
import { useMekong } from "./context";
import { SEVERE_WEATHER_KEY } from "./live-weather-chip";
import { SmartArrival, type ArrivalNotice } from "./smart-arrival";

type Item = { id: string; title: string; detail: string; important: boolean; href?: string; onOpen?: () => void; kind: "arrival" | "alert" | "quote"; link?: "/journey" };
const SEEN = "mekong.banners.seen.v1";
const readSeen = (): string[] => { try { const v = JSON.parse(localStorage.getItem(SEEN) ?? "[]"); return Array.isArray(v) ? v.filter(x => typeof x === "string").slice(-100) : []; } catch { return []; } };

/** Header bell: weather/safety alerts and Smart Arrival as in-app notifications; important ones show one dismissible banner, once. */
export function NotificationBell() {
  return <SmartArrival>{arrival => <Center arrival={arrival} />}</SmartArrival>;
}

function Center({ arrival }: { arrival: ArrivalNotice }) {
  const { user, language } = useMekong(), en = language === "en", gps = useDiscoveryLocation(), mine = useServerFn(getMySafety);
  const safety = useQuery(publicSafetyQuery);
  const privateSafety = useQuery({ queryKey: ["private", "my-safety", user?.id], queryFn: () => mine(), enabled: !!user, staleTime: 60000, refetchInterval: 300000, refetchIntervalInBackground: false, retry: false });
  const quotesFn = useServerFn(getMyFlightQuotes);
  const quotes = useQuery({ queryKey: ["private", "flight-quotes", user?.id], queryFn: () => quotesFn(), enabled: !!user, refetchInterval: 120000, retry: false });
  const [severe, setSevere] = useState<{ id: string; title: string; detail: string; at: number } | null>(null);
  useEffect(() => { const read = () => { try { const v = JSON.parse(localStorage.getItem(SEVERE_WEATHER_KEY) ?? "null"); setSevere(v && typeof v.id === "string" && Date.now() - v.at < 6 * 3600000 ? v : null); } catch { setSevere(null); } }; read(); window.addEventListener(SEVERE_WEATHER_KEY, read); return () => window.removeEventListener(SEVERE_WEATHER_KEY, read); }, []);
  const alerts = homeSafetyAlerts(safety.data?.rows ?? [], gps.position, privateSafety.data?.rows ?? []);
  const items: Item[] = [
    ...(arrival.place ? [{ id: `arrival:${arrival.place}`, kind: "arrival" as const, title: en ? `Welcome to ${arrival.place}` : `Chào mừng đến ${arrival.place}`, detail: en ? "Check in, explore nearby places or later." : "Check-in, khám phá gần đây hoặc để sau.", important: true, onOpen: arrival.open }] : []),
    ...(quotes.data ?? []).filter(r => r.status === "quoted").map(r => ({ id: `quote:${r.id}:${r.updated_at}`, kind: "quote" as const, title: en ? `New flight quote from ${r.places?.name ?? "an agent"}` : `Báo giá vé mới từ ${r.places?.name ?? "đại lý"}`, detail: en ? "Open My Trip to accept or decline." : "Mở Chuyến đi của tôi để chấp nhận hoặc từ chối.", important: false, link: "/journey" as const })),
    ...(severe ? [{ id: severe.id, kind: "alert" as const, title: severe.title, detail: severe.detail, important: true }] : []),
    ...alerts.map(a => ({ id: a.id, kind: "alert" as const, title: a.title, detail: `${a.area_label} · ${a.source_name}`, important: a.severity === "severe", href: a.source_url })),
  ];
  const [seen, setSeen] = useState<string[] | null>(null), [open, setOpen] = useState(false);
  useEffect(() => setSeen(readSeen()), []);
  const markSeen = (ids: string[]) => setSeen(prev => { const next = [...new Set([...(prev ?? []), ...ids])].slice(-100); try { localStorage.setItem(SEEN, JSON.stringify(next)); } catch { /* storage unavailable */ } return next; });
  const unread = seen ? items.filter(i => !seen.includes(i.id)) : [];
  const banner = seen ? unread.find(i => i.important) : undefined;
  const openItem = (i: Item) => { markSeen([i.id]); setOpen(false); i.onOpen?.(); };
  return <>
    <Popover open={open} onOpenChange={v => { setOpen(v); if (v) markSeen(items.filter(i => !i.important).map(i => i.id)); }}>
      <PopoverTrigger asChild><Button variant="ghost" size="icon" className="header-icon relative" aria-label={en ? `Notifications${unread.length ? ` (${unread.length} new)` : ""}` : `Thông báo${unread.length ? ` (${unread.length} mới)` : ""}`}>
        <Bell />{unread.length > 0 && <span className="notification-dot" aria-hidden="true">{unread.length > 9 ? "9+" : unread.length}</span>}
      </Button></PopoverTrigger>
      <PopoverContent align="end" className="w-[min(92vw,22rem)] p-0">
        <p className="border-b px-4 py-3 font-semibold">{en ? "Notifications" : "Thông báo"}</p>
        {items.length ? <ul className="max-h-[60dvh] divide-y overflow-y-auto">{items.map(i => <li key={i.id}><NotificationRow item={i} en={en} onOpen={() => openItem(i)} /></li>)}</ul>
          : <p className="px-4 py-6 text-sm text-muted-foreground">{en ? "No notifications right now." : "Chưa có thông báo nào."}</p>}
      </PopoverContent>
    </Popover>
    {banner && <div role="status" className="notification-banner">
      {banner.kind === "arrival" ? <MapPin size={18} className="shrink-0 text-primary" /> : <TriangleAlert size={18} className="shrink-0 text-destructive" />}
      <button type="button" className="min-w-0 flex-1 truncate text-left font-semibold" onClick={() => { if (banner.onOpen) openItem(banner); else { markSeen([banner.id]); setOpen(true); } }}>{banner.title}</button>
      <Button variant="ghost" size="icon" aria-label={en ? "Dismiss" : "Đóng"} onClick={() => { markSeen([banner.id]); if (banner.kind === "arrival") arrival.later(); }}><X /></Button>
    </div>}
  </>;
}

function NotificationRow({ item, en, onOpen }: { item: Item; en: boolean; onOpen: () => void }) {
  const body = <><span className="mt-0.5 shrink-0">{item.kind === "quote" ? <Plane size={18} className="text-primary" /> : item.kind === "arrival" ? <MapPin size={18} className="text-primary" /> : <TriangleAlert size={18} className={item.important ? "text-destructive" : "text-primary"} />}</span>
    <span className="min-w-0 flex-1"><strong className="block text-sm">{item.title}</strong><small className="block text-xs text-muted-foreground">{item.detail}</small></span>
    {item.href && <ExternalLink size={14} className="mt-1 shrink-0 text-muted-foreground" aria-label={en ? "Official source" : "Nguồn chính thức"} />}</>;
  const cls = "flex min-h-12 w-full gap-3 px-4 py-3 text-left";
  if (item.link) return <Link to={item.link} className={cls} onClick={onOpen}>{body}</Link>;
  return item.href ? <a href={item.href} target="_blank" rel="noopener noreferrer" className={cls} onClick={onOpen}>{body}</a> : <button type="button" className={cls} onClick={onOpen}>{body}</button>;
}
