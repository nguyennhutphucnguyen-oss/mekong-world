import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Building2, Eye, Navigation, Bookmark, Star, Pencil, Images, Utensils, Clock, MessageSquareText, Inbox, QrCode, ArrowUpRight, ChevronRight, BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { AgentQuoteInbox } from "@/components/mekong/flight-agents-ui";
import { getManagedBusinesses } from "@/lib/mekong/business-hub.functions";
import { getBusinessInsight } from "@/lib/mekong/journey.functions";
import { getAgentQuoteInbox } from "@/lib/mekong/flight-agents.functions";
import { FLIGHT_AGENT_CATEGORY } from "@/lib/mekong/flight-agents";
import { pageHead } from "@/lib/mekong/content";

export const Route = createFileRoute("/business")({
  head: () => pageHead("Business management", "Manage your verified MEKONG WORLD business: information, photos, catalog and prices, opening hours, reviews, quote requests and QR code."),
  component: BusinessHub,
});

function BusinessHub() {
  const { user, ready, language } = useMekong(), en = language === "en";
  const get = useServerFn(getManagedBusinesses);
  const q = useQuery({ queryKey: ["private", "managed-businesses", user?.id], queryFn: () => get(), enabled: !!user, retry: false });
  const [pick, setPick] = useState<string | null>(null);
  if (!ready) return <p className="page-width py-12">{en ? "Loading…" : "Đang tải…"}</p>;
  if (!user) return <div className="page-width py-12"><h1 className="section-title">{en ? "Business management" : "Quản lý doanh nghiệp"}</h1><Button asChild className="mt-5"><Link to="/auth">{en ? "Sign in" : "Đăng nhập"}</Link></Button></div>;
  const rows = q.data?.rows ?? [], biz = rows.find(r => r.id === pick) ?? rows[0];
  return <div className="page-width biz-hub py-6">
    <header className="mb-4"><p className="section-eyebrow">MEKONG CONNECT</p><h1 className="section-title">{en ? "Business management" : "Quản lý doanh nghiệp"}</h1></header>
    {q.isPending ? <p aria-busy="true">{en ? "Loading…" : "Đang tải…"}</p> : q.isError ? <p role="alert">{en ? "Your businesses could not be loaded." : "Chưa tải được doanh nghiệp của bạn."}</p>
      : !biz ? <section className="biz-empty"><Building2 size={36} className="text-primary" /><p>{en ? "You don't manage a business yet." : "Bạn chưa quản lý doanh nghiệp nào."}</p><Button asChild><Link to="/connect">{en ? "Register a business" : "Đăng ký doanh nghiệp"}</Link></Button></section>
      : <>
        {rows.length > 1 && <label className="mb-3 block"><span className="sr-only">{en ? "Choose business" : "Chọn doanh nghiệp"}</span><select className="field-select h-11 w-full" value={biz.id} onChange={e => setPick(e.target.value)}>{rows.map(r => <option key={r.id} value={r.id}>{r.name}{r.city ? ` · ${r.city}` : ""}</option>)}</select></label>}
        <section className="biz-card">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><h2 className="truncate text-lg font-semibold">{biz.name}</h2><StatusChip status={biz.status} en={en} /></div>
          {biz.city && <p className="text-sm text-muted-foreground">{biz.city}</p>}
          {biz.status === "rejected" && biz.reason && <p className="mt-2 text-sm text-destructive">{biz.reason}</p>}
        </section>
        {biz.status === "verified" ? <Manage biz={biz} en={en} /> : <p className="muted-note mt-4">{en ? "Management tools open after the founder approves this business." : "Công cụ quản lý sẽ mở sau khi doanh nghiệp được duyệt."}</p>}
      </>}
  </div>;
}

function StatusChip({ status, en }: { status: "verified" | "pending" | "rejected"; en: boolean }) {
  const label = status === "verified" ? (en ? "Verified" : "Đã xác minh") : status === "pending" ? (en ? "Pending review" : "Chờ duyệt") : (en ? "Rejected" : "Bị từ chối");
  return <span className={`biz-chip ${status}`}>{status === "verified" && <BadgeCheck size={14} />}{label}</span>;
}

type Biz = Awaited<ReturnType<typeof getManagedBusinesses>>["rows"][number];
function Manage({ biz, en }: { biz: Biz; en: boolean }) {
  const { user } = useMekong(), [days, setDays] = useState<7 | 30>(7), [quotes, setQuotes] = useState(false);
  const insight = useServerFn(getBusinessInsight), inbox = useServerFn(getAgentQuoteInbox), agent = biz.category === FLIGHT_AGENT_CATEGORY;
  const stats = useQuery({ queryKey: ["private", "business-insight", user?.id, biz.id, days], queryFn: () => insight({ data: { place_id: biz.id, days } }), retry: false });
  const box = useQuery({ queryKey: ["private", "agent-inbox", biz.id], queryFn: () => inbox({ data: { place_id: biz.id } }), enabled: agent, retry: false });
  const unread = (box.data as { status: string }[] | undefined)?.filter(r => r.status === "requested").length ?? 0;
  const s = stats.data, val = (v: number | null | undefined) => v === null ? (en ? "<5" : "<5") : v ?? "—";
  const edit = (view: string) => biz.mine ? { to: "/connect" as const, search: { edit: biz.id, view } as never } : { to: "/admin" as const };
  const tiles = [
    { label: en ? "Edit information" : "Sửa thông tin", icon: Pencil, link: edit("details") },
    { label: en ? "Photos & cover" : "Ảnh & ảnh bìa", icon: Images, link: edit("details") },
    { label: en ? "Products/services & prices (fiat · π)" : "Sản phẩm/dịch vụ & giá (fiat · π)", icon: Utensils, link: edit("catalog") },
    { label: en ? "Opening hours" : "Giờ mở cửa", icon: Clock, link: edit("details") },
    { label: en ? "Reviews & replies" : "Đánh giá & phản hồi", icon: MessageSquareText, link: { to: "/places/$id" as const, params: { id: biz.id } } },
    ...(agent ? [{ label: en ? "Quote requests" : "Yêu cầu báo giá", icon: Inbox, onClick: () => setQuotes(v => !v), count: unread }] : []),
    { label: en ? "Business QR code" : "Mã QR doanh nghiệp", icon: QrCode, link: { to: "/insights/$id" as const, params: { id: biz.id } } },
    { label: en ? "View public page" : "Xem trang công khai", icon: ArrowUpRight, link: { to: "/places/$id" as const, params: { id: biz.id } } },
  ];
  return <>
    <section className="mt-4">
      <div className="mb-2 flex items-center gap-2" role="tablist">{([7, 30] as const).map(d => <button key={d} type="button" role="tab" aria-selected={days === d} className={`notif-tab${days === d ? " active" : ""}`} onClick={() => setDays(d)}>{d} {en ? "days" : "ngày"}</button>)}</div>
      <div className="biz-stats">{[{ l: en ? "Views" : "Lượt xem", v: val(s?.views), i: Eye }, { l: en ? "Directions" : "Chỉ đường", v: val(s?.directions), i: Navigation }, { l: en ? "Saves" : "Lưu", v: val(s?.saves), i: Bookmark }, { l: en ? "Avg rating" : "Đánh giá TB", v: s ? (s.rating === null ? "—" : s.rating.toFixed(1)) : "—", i: Star }].map(x => <article key={x.l}><x.i size={18} className="text-primary" /><strong>{stats.isPending ? "…" : x.v}</strong><span>{x.l}</span></article>)}</div>
    </section>
    <nav className="biz-grid mt-4" aria-label={en ? "Business tools" : "Công cụ doanh nghiệp"}>
      {tiles.map(t => { const body = <><t.icon size={20} className="text-primary" /><span>{t.label}</span>{"count" in t && t.count ? <em className="biz-count">{t.count > 99 ? "99+" : t.count}</em> : <ChevronRight size={16} className="text-muted-foreground" />}</>;
        return "onClick" in t ? <button key={t.label} type="button" className="biz-tile" onClick={t.onClick} aria-expanded={quotes}>{body}</button> : <Link key={t.label} className="biz-tile" {...(t.link as Parameters<typeof Link>[0])}>{body}</Link>; })}
    </nav>
    {quotes && agent && <section className="biz-card mt-4"><AgentQuoteInbox placeId={biz.id} /></section>}
  </>;
}
