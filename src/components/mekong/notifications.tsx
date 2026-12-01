import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { supabase } from "@/integrations/supabase/client";
import { countUnreadNotifications, listNotifications, markNotificationsRead } from "@/lib/mekong/notifications.functions";
import { badgeCount, notificationText, shortAgo } from "@/lib/mekong/notifications";
import { Avatar } from "./avatar";
import { IdentityCorner, useIdentity } from "./identity-badge";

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
  const social = useSocialUnread(!!user, user?.id);
  const total = unread.length + (social ?? 0);
  const banner = seen ? unread.find(i => i.important) : undefined;
  const openItem = (i: Item) => { markSeen([i.id]); setOpen(false); i.onOpen?.(); };
  return <>
    <Popover open={open} onOpenChange={v => { setOpen(v); if (v) markSeen(items.filter(i => !i.important).map(i => i.id)); }}>
      <PopoverTrigger asChild><Button variant="ghost" size="icon" className="header-icon relative" aria-label={en ? `Notifications${total ? ` (${total} new)` : ""}` : `Thông báo${total ? ` (${total} mới)` : ""}`}>
        <Bell />{total > 0 && <span className="notification-dot" aria-hidden="true">{badgeCount(total)}</span>}
      </Button></PopoverTrigger>
      <PopoverContent align="end" className="w-[min(92vw,22rem)] p-0">
        <p className="border-b px-4 py-3 font-semibold">{en ? "Notifications" : "Thông báo"}</p>
        <div className="max-h-[70dvh] overflow-y-auto">
          {items.length > 0 && <ul className="divide-y border-b">{items.map(i => <li key={i.id}><NotificationRow item={i} en={en} onOpen={() => openItem(i)} /></li>)}</ul>}
          {user ? <SocialList en={en} userId={user.id} onClose={() => setOpen(false)} hasSystem={items.length > 0} />
            : !items.length && <p className="px-4 py-6 text-sm text-muted-foreground">{en ? "No notifications right now." : "Chưa có thông báo nào."}</p>}
        </div>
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

type SocialPage = Awaited<ReturnType<typeof listNotifications>>;
type SocialRow = SocialPage["rows"][number];

function useSocialUnread(enabled: boolean, userId: string | undefined) {
  const qc = useQueryClient(), count = useServerFn(countUnreadNotifications);
  const [visible, setVisible] = useState(true);
  useEffect(() => { const on = () => setVisible(document.visibilityState === "visible"); on(); document.addEventListener("visibilitychange", on); return () => document.removeEventListener("visibilitychange", on); }, []);
  const q = useQuery({ queryKey: ["private", "notifications-unread", userId], queryFn: () => count(), enabled, staleTime: 30000, refetchInterval: visible ? 60000 : false, refetchIntervalInBackground: false, retry: false });
  useEffect(() => {
    if (!userId) return;
    const ch = supabase.channel(`notifications-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, () => { void qc.invalidateQueries({ queryKey: ["private", "notifications-unread", userId] }); void qc.invalidateQueries({ queryKey: ["private", "notifications", userId] }); })
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [qc, userId]);
  return q.data;
}

function SocialList({ en, userId, onClose, hasSystem }: { en: boolean; userId: string; onClose: () => void; hasSystem: boolean }) {
  const [tab, setTab] = useState<"all" | "unread">("all");
  const list = useServerFn(listNotifications), mark = useServerFn(markNotificationsRead), qc = useQueryClient(), navigate = useNavigate();
  const q = useInfiniteQuery({
    queryKey: ["private", "notifications", userId, tab], initialPageParam: undefined as string | undefined, retry: false,
    queryFn: ({ pageParam }) => list({ data: { unread: tab === "unread", ...(pageParam ? { before: pageParam } : {}) } }),
    getNextPageParam: (last: SocialPage) => last.more ? last.rows[last.rows.length - 1]?.updated_at : undefined,
  });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["private", "notifications", userId] }); void qc.invalidateQueries({ queryKey: ["private", "notifications-unread", userId] }); };
  const markRead = useMutation({ mutationFn: (ids?: string[]) => mark({ data: ids ? { ids } : {} }), onSuccess: refresh });
  const sentinel = useRef<HTMLLIElement>(null);
  useEffect(() => { const el = sentinel.current; if (!el) return; const io = new IntersectionObserver(e => { if (e[0]?.isIntersecting && q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); }); io.observe(el); return () => io.disconnect(); }, [q.hasNextPage, q.isFetchingNextPage, q.data]);
  const pages = q.data?.pages ?? [], rows = pages.flatMap(p => p.rows), actors = Object.assign({}, ...pages.map(p => p.actors)) as SocialPage["actors"];
  const open = (n: SocialRow) => {
    if (!n.read_at) markRead.mutate([n.id]);
    onClose();
    const actor = n.actor_id ? actors[n.actor_id] : undefined;
    if (n.type === "quote_received") void navigate({ to: "/journey" });
    else if (n.type === "quote_accepted") void navigate({ to: "/business" });
    else if (n.post_id && n.post) {
      if (n.post.forum_country) void navigate({ to: "/world/$country", params: { country: n.post.forum_country }, search: { post: n.post_id } as never });
      else if (n.post.is_gallery) void navigate({ to: "/gallery", search: { photo: n.post_id } as never });
      else if (n.post.is_flow) void navigate({ to: "/flow", search: { post: n.post_id } as never });
      else void navigate({ to: "/community", search: { moment: n.post_id } as never });
    } else if (actor) void navigate({ to: "/u/$handle", params: { handle: actor.handle } });
  };
  return <div>
    <div className="flex items-center gap-1 border-b px-3 py-2" role="tablist">
      {(["all", "unread"] as const).map(t => <button key={t} type="button" role="tab" aria-selected={tab === t} className={`notif-tab${tab === t ? " active" : ""}`} onClick={() => setTab(t)}>{t === "all" ? (en ? "All" : "Tất cả") : (en ? "Unread" : "Chưa đọc")}</button>)}
      <button type="button" className="ml-auto text-xs font-semibold text-primary" onClick={() => markRead.mutate(undefined)} disabled={markRead.isPending}>{en ? "Mark all as read" : "Đánh dấu đã đọc tất cả"}</button>
    </div>
    {q.isPending ? <p className="px-4 py-6 text-sm text-muted-foreground" aria-busy="true">{en ? "Loading…" : "Đang tải…"}</p>
      : q.isError ? <p className="px-4 py-6 text-sm text-muted-foreground">{en ? "Notifications are unavailable right now." : "Chưa tải được thông báo."}</p>
      : !rows.length ? (hasSystem && tab === "all" ? null : <div className="grid justify-items-center gap-2 px-4 py-8 text-center"><Bell size={28} className="text-muted-foreground" /><p className="text-sm text-muted-foreground">{tab === "unread" ? (en ? "You're all caught up." : "Bạn đã xem hết thông báo.") : (en ? "No notifications yet. Reactions, comments and new followers will appear here." : "Chưa có thông báo nào. Cảm xúc, bình luận và người theo dõi mới sẽ hiện ở đây.")}</p></div>)
      : <ul className="divide-y">{rows.map(n => <li key={n.id}><SocialRowView n={n} actors={actors} en={en} onOpen={() => open(n)} /></li>)}<li ref={sentinel} aria-hidden="true" className="h-2" /></ul>}
    {q.isFetchingNextPage && <p className="px-4 py-2 text-xs text-muted-foreground">{en ? "Loading more…" : "Đang tải thêm…"}</p>}
  </div>;
}

function SocialRowView({ n, actors, en, onOpen }: { n: SocialRow; actors: SocialPage["actors"]; en: boolean; onOpen: () => void }) {
  const lead = n.actor_ids[0] ? actors[n.actor_ids[0]] : undefined, second = n.actor_ids[1] ? actors[n.actor_ids[1]] : undefined;
  const identity = useIdentity(n.actor_ids[0]);
  return <button type="button" className={`notif-row${n.read_at ? "" : " unread"}`} onClick={onOpen}>
    <span className="notif-avatars">
      {lead ? <Avatar url={lead.avatarUrl} name={lead.username} badge={<IdentityCorner identity={identity} />} />
        : <span className="notif-system"><Bell size={18} /></span>}
      {second && <span className="notif-avatar-2"><Avatar url={second.avatarUrl} name={second.username} /></span>}
    </span>
    <span className="min-w-0 flex-1 text-left"><span className="block text-sm leading-snug">{notificationText(n, lead?.handle ?? null, en)}</span><small className="text-xs text-muted-foreground">{shortAgo(n.updated_at, en)}</small></span>
    {n.thumb && <img src={n.thumb} alt="" width={44} height={44} loading="lazy" className="notif-thumb" />}
    {!n.read_at && <span className="notif-unread-dot" aria-label={en ? "Unread" : "Chưa đọc"} />}
  </button>;
}
