import { MemberIdentity } from "./identity-badge";
import { toast } from "sonner";
import { notificationWords } from "@/lib/mekong/notification-target";
import { resolveNotificationTarget } from "@/lib/mekong/notification-target.functions";
import { toggleFollow } from "@/lib/mekong/data.functions";
import { RankEmblem } from "./rank-emblem";
import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
import { SEVERE_WEATHER_KEY, useWeatherAlerts } from "./weather-alerts";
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
 const uiCopy = useUiCopy();

  const { user, language } = useMekong(), en = language === "en", gps = useDiscoveryLocation(), mine = useServerFn(getMySafety);
  useWeatherAlerts(gps.position, language);
  const safety = useQuery(publicSafetyQuery);
  const privateSafety = useQuery({ queryKey: ["private", "my-safety", user?.id], queryFn: () => mine(), enabled: !!user, staleTime: 60000, refetchInterval: 300000, refetchIntervalInBackground: false, retry: false });
  const quotesFn = useServerFn(getMyFlightQuotes);
  const quotes = useQuery({ queryKey: ["private", "flight-quotes", user?.id], queryFn: () => quotesFn(), enabled: !!user, refetchInterval: 120000, retry: false });
  const [severe, setSevere] = useState<{ id: string; title: string; detail: string; at: number } | null>(null);
  useEffect(() => { const read = () => { try { const v = JSON.parse(localStorage.getItem(SEVERE_WEATHER_KEY) ?? "null"); setSevere(v && typeof v.id === "string" && Date.now() - v.at < 6 * 3600000 ? v : null); } catch { setSevere(null); } }; read(); window.addEventListener(SEVERE_WEATHER_KEY, read); return () => window.removeEventListener(SEVERE_WEATHER_KEY, read); }, []);
  const alerts = homeSafetyAlerts(safety.data?.rows ?? [], gps.position, privateSafety.data?.rows ?? []);
  const items: Item[] = [
    ...(arrival.place ? [{ id: `arrival:${arrival.place}`, kind: "arrival" as const, title: en ? formatUi(uiCopy.u_035dd6430f, [arrival.place]) : formatUi(uiCopy.u_035dd6430f, [arrival.place]), detail: en ? uiCopy.u_277d4ed74d : uiCopy.u_277d4ed74d, important: true, onOpen: arrival.open }] : []),
    ...(quotes.data ?? []).filter(r => r.status === "quoted").map(r => ({ id: `quote:${r.id}:${r.updated_at}`, kind: "quote" as const, title: en ? formatUi(uiCopy.u_6e31cf3721, [r.places?.name ?? "an agent"]) : formatUi(uiCopy.u_6e31cf3721, [r.places?.name ?? uiCopy.u_66f484733a]), detail: en ? uiCopy.u_9ebae6840c : uiCopy.u_9ebae6840c, important: false, link: "/journey" as const })),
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
      <PopoverTrigger asChild><Button variant="ghost" size="icon" className="header-icon relative" aria-label={en ? formatUi(uiCopy.u_dfa345515e, [total ? ` (${total} new)` : ""]) : formatUi(uiCopy.u_dfa345515e, [total ? formatUi(uiCopy.u_6f4b91f82d, [total]) : ""])}>
        <Bell />{total > 0 && <span className="notification-dot" aria-hidden="true">{badgeCount(total)}</span>}
      </Button></PopoverTrigger>
      <PopoverContent align="end" className="w-[min(92vw,22rem)] p-0">
        <p className="border-b px-4 py-3 font-semibold">{en ? uiCopy.u_5d6af377c2 : uiCopy.u_5d6af377c2}</p>
        <div className="max-h-[70dvh] overflow-y-auto">
          {items.length > 0 && <ul className="divide-y border-b">{items.map(i => <li key={i.id}><NotificationRow item={i} en={en} onOpen={() => openItem(i)} /></li>)}</ul>}
          {user ? <SocialList en={en} userId={user.id} onClose={() => setOpen(false)} hasSystem={items.length > 0} />
            : !items.length && <p className="px-4 py-6 text-sm text-muted-foreground">{en ? uiCopy.u_5d431581e3 : uiCopy.u_5d431581e3}</p>}
        </div>
      </PopoverContent>
    </Popover>
    {banner && <div role="status" className="notification-banner">
      {banner.kind === "arrival" ? <MapPin size={18} className="shrink-0 text-primary" /> : <TriangleAlert size={18} className="shrink-0 text-destructive" />}
      <button type="button" className="min-w-0 flex-1 truncate text-left font-semibold" onClick={() => { if (banner.onOpen) openItem(banner); else { markSeen([banner.id]); setOpen(true); } }}>{banner.title}</button>
      <Button variant="ghost" size="icon" aria-label={en ? uiCopy.u_d2b73ab2ad : uiCopy.u_d2b73ab2ad} onClick={() => { markSeen([banner.id]); if (banner.kind === "arrival") arrival.later(); }}><X /></Button>
    </div>}
  </>;
}

function NotificationRow({ item, en, onOpen }: { item: Item; en: boolean; onOpen: () => void }) {
 const uiCopy = useUiCopy();

  const body = <><span className="mt-0.5 shrink-0">{item.kind === "quote" ? <Plane size={18} className="text-primary" /> : item.kind === "arrival" ? <MapPin size={18} className="text-primary" /> : <TriangleAlert size={18} className={item.important ? "text-destructive" : "text-primary"} />}</span>
    <span className="min-w-0 flex-1"><strong className="block text-sm">{item.title}</strong><small className="block text-xs text-muted-foreground">{item.detail}</small></span>
    {item.href && <ExternalLink size={14} className="mt-1 shrink-0 text-muted-foreground" aria-label={en ? uiCopy.u_ce3e3f7147 : uiCopy.u_ce3e3f7147} />}</>;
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
 const uiCopy = useUiCopy();

  const [tab, setTab] = useState<"all" | "unread">("all");
  const target = useServerFn(resolveNotificationTarget), follow = useServerFn(toggleFollow), copy = notificationWords[en ? "en" : "vi"];
  const list = useServerFn(listNotifications), mark = useServerFn(markNotificationsRead), qc = useQueryClient(), navigate = useNavigate();
  const q = useInfiniteQuery({
    queryKey: ["private", "notifications", userId, tab], initialPageParam: undefined as string | undefined, retry: false,
    queryFn: ({ pageParam }) => list({ data: { unread: tab === "unread", ...(pageParam ? { before: pageParam } : {}) } }),
    getNextPageParam: (last: SocialPage) => last.more ? last.rows[last.rows.length - 1]?.updated_at : undefined,
  });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["private", "notifications", userId] }); void qc.invalidateQueries({ queryKey: ["private", "notifications-unread", userId] }); };
  const markRead = useMutation({ mutationFn: (ids?: string[]) => mark({ data: ids ? { ids } : {} }), onSuccess: refresh, onError:()=>toast.error(copy.readError) });
  const sentinel = useRef<HTMLLIElement>(null);
  useEffect(() => { const el = sentinel.current; if (!el) return; const io = new IntersectionObserver(e => { if (e[0]?.isIntersecting && q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); }); io.observe(el); return () => io.disconnect(); }, [q.hasNextPage, q.isFetchingNextPage, q.data]);
  const pages = q.data?.pages ?? [], rows = pages.flatMap(p => p.rows), actors = Object.assign({}, ...pages.map(p => p.actors)) as SocialPage["actors"];
  async function open(n:SocialRow,actorId?:string) {
    try {
      const actor=actorId ?? (n.type==="follow"?n.actor_ids[0]:undefined);
      const destination=await target({data:{id:n.id,...(actor?{actorId:actor}:{})}});
      if(!n.read_at)await markRead.mutateAsync([n.id]);
      if(destination.kind==="unavailable"){toast.error(copy.unavailable);return;}
      onClose();
      if(destination.kind==="profile")void navigate({to:"/u/$handle",params:{handle:destination.handle}});
      else if(destination.kind==="post")void navigate({to:"/community",search:{moment:destination.postId,...(destination.commentId?{comment:destination.commentId}:{})}});
      else if(destination.kind==="ownPost")void navigate({to:"/profile",search:{moment:destination.postId,...(destination.commentId?{comment:destination.commentId}:{})}});
      else if(destination.kind==="journey")void navigate({to:"/journey",search:{view:"quotes"}});
      else if(destination.kind==="business")void navigate({to:"/business"});
      else if(destination.kind==="place")void navigate({to:"/places/$id",params:{id:destination.placeId}});
    }catch{toast.error(copy.unavailable);}
  }
  async function followBack(n:SocialRow,actorId:string){
    try{const destination=await target({data:{id:n.id,actorId}});if(destination.kind!=="profile"){toast.error(copy.unavailable);return;}await follow({data:{user_id:actorId,following:false}});await markRead.mutateAsync([n.id]);refresh();void qc.invalidateQueries({queryKey:["private"]});}catch{toast.error(copy.unavailable);}
  }
  return <div>
    <div className="flex items-center gap-1 border-b px-3 py-2" role="tablist">
      {(["all", "unread"] as const).map(t => <button key={t} type="button" role="tab" aria-selected={tab === t} className={`notif-tab${tab === t ? " active" : ""}`} onClick={() => setTab(t)}>{t === "all" ? (en ? uiCopy.u_f7a578dcbd : uiCopy.u_f7a578dcbd) : (en ? uiCopy.u_a900732f94 : uiCopy.u_a900732f94)}</button>)}
      <Button variant="ghost" size="sm" className="ml-auto text-xs text-primary whitespace-normal h-auto min-h-10" onClick={() => markRead.mutate(undefined)} disabled={markRead.isPending}>{copy.markAll}</Button>
    </div>
    {q.isPending ? <p className="px-4 py-6 text-sm text-muted-foreground" aria-busy="true">{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p>
      : q.isError ? <p className="px-4 py-6 text-sm text-muted-foreground">{en ? uiCopy.u_b9bbe0f08c : uiCopy.u_b9bbe0f08c}</p>
      : !rows.length ? (hasSystem && tab === "all" ? null : <div className="grid justify-items-center gap-2 px-4 py-8 text-center"><Bell size={28} className="text-muted-foreground" /><p className="text-sm text-muted-foreground">{tab === "unread" ? (en ? uiCopy.u_b849f4e700 : uiCopy.u_b849f4e700) : (en ? uiCopy.u_7246b07a41 : uiCopy.u_7246b07a41)}</p></div>)
      : <ul className="divide-y">{rows.map(n => <li key={n.id}><SocialRowView n={n} actors={actors} en={en} onOpen={() => void open(n)} onActor={id=>void open(n,id)} onFollow={id=>followBack(n,id)} /></li>)}<li ref={sentinel} aria-hidden="true" className="h-2" /></ul>}
    {q.isFetchingNextPage && <p className="px-4 py-2 text-xs text-muted-foreground">{en ? uiCopy.u_055fda9410 : uiCopy.u_055fda9410}</p>}
  </div>;
}

function SocialRowView({n,actors,en,onOpen,onActor,onFollow}:{n:SocialRow;actors:SocialPage["actors"];en:boolean;onOpen:()=>void;onActor:(id:string)=>void;onFollow:(id:string)=>Promise<void>}) {
 const uiCopy=useUiCopy(),copy=notificationWords[en?"en":"vi"];
 const leadId=n.actor_ids[0],lead=leadId?actors[leadId]:undefined,second=n.actor_ids[1]?actors[n.actor_ids[1]]:undefined,identity=useIdentity(leadId);
 const [following,setFollowing]=useState(false);
 const action=lead?notificationText(n,null,en).replace(en?/^Someone /:/^Ai đó /,""):notificationText(n,null,en);
 return <div className={`notif-row${n.read_at?"":" unread"}`}>
   <span className="notif-avatars">{lead&&leadId?<Button variant="ghost" size="icon" className="notif-actor-avatar" aria-label={formatUi(copy.openProfile,[lead.username])} onClick={()=>onActor(leadId)}><Avatar url={lead.avatarUrl} name={lead.username} badge={<IdentityCorner identity={identity}/>}/>{identity&&identity.kind!=="business"&&<span className="notif-avatar-rank"><RankEmblem index={identity.level} size={14} en={en}/></span>}</Button>:<span className="notif-system"><Bell size={18}/></span>}{second&&<span className="notif-avatar-2"><Avatar url={second.avatarUrl} name={second.username}/></span>}</span>
   <div className="min-w-0 flex-1">{lead&&leadId&&<Button variant="ghost" className="notif-actor-name" onClick={()=>onActor(leadId)}><MemberIdentity name={lead.username} identity={identity}/><small className="truncate text-muted-foreground">@{lead.handle}</small></Button>}
     <Button variant="ghost" className="notif-main" aria-label={copy.openNotification} onClick={onOpen}><span className="min-w-0 flex-1 text-left"><span className="block text-sm leading-snug">{action}</span><small className="text-xs text-muted-foreground">{shortAgo(n.updated_at,en)}</small></span>{n.thumb&&<img src={n.thumb} alt="" width={44} height={44} loading="lazy" className="notif-thumb"/>}{!n.read_at&&<span className="notif-unread-dot" aria-label={uiCopy.u_a900732f94}/>}</Button>
     {n.type==="follow"&&lead&&leadId&&!lead.following&&<Button size="sm" variant="outline" className="mt-2" disabled={following} onClick={()=>{setFollowing(true);void onFollow(leadId).finally(()=>setFollowing(false));}}>{copy.followBack}</Button>}
   </div>
 </div>;
}
