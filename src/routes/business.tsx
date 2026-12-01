import { UI_COPY, translateUiValue } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { MERCHANT_COPY } from "@/lib/mekong/merchant-copy";
import { BusinessPiPayments } from "@/components/mekong/pi-payments";
import { useServerFn } from "@tanstack/react-start";
import { LineChart, Line, XAxis, ResponsiveContainer, Tooltip } from "recharts";
import { Building2, Eye, Navigation, Bookmark, Star, Pencil, Images, Utensils, Clock, MessageSquareText, Inbox, QrCode, BarChart3, LifeBuoy, ChevronRight, ChevronDown, BadgeCheck, Check, Plus, Share2, ShieldCheck, Coins, TrendingUp, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useMekong } from "@/components/mekong/context";
import { AgentQuoteInbox } from "@/components/mekong/flight-agents-ui";
import { ShareSheet } from "@/components/mekong/share-sheet";
import { getManagedBusinesses, getBusinessReviews, reviewBusiness } from "@/lib/mekong/business-hub.functions";
import { checklistPercent, periodChange, todoCounts, ownerCanEdit, nextUnfinished, type ChecklistKey } from "@/lib/mekong/business-hub";
import { getBusinessInsight } from "@/lib/mekong/journey.functions";
import { getAgentQuoteInbox } from "@/lib/mekong/flight-agents.functions";
import { FLIGHT_AGENT_CATEGORY } from "@/lib/mekong/flight-agents";
import { shortAgo } from "@/lib/mekong/notifications";
import { siteUrl } from "@/lib/mekong/site-url";
import { pageHead } from "@/lib/mekong/content";

export const Route = createFileRoute("/business")({
  head: () => pageHead("Merchant centre", "Manage your MEKONG WORLD business: profile, photos, catalog and prices, opening hours, reviews, quote requests, statistics and QR code."),
  validateSearch: (s: Record<string, unknown>): { id?: string } => typeof s["id"] === "string" && /^[0-9a-f-]{36}$/.test(s["id"]) ? { id: s["id"] } : {},
  component: BusinessHub,
});

type Biz = Awaited<ReturnType<typeof getManagedBusinesses>>["rows"][number];
const CHECK_LABELS: Record<ChecklistKey, [string, string]> = {
  basic: [UI_COPY.en.u_60af678ccb, UI_COPY.vi.u_60af678ccb], photos: [UI_COPY.en.u_de0024b8df, UI_COPY.vi.u_de0024b8df], map: [UI_COPY.en.u_ec895b4aae, UI_COPY.vi.u_ec895b4aae],
  hours: [UI_COPY.en.u_be5eb8d380, UI_COPY.vi.u_be5eb8d380], catalog: [UI_COPY.en.u_896efcd3af, UI_COPY.vi.u_896efcd3af], contact: [UI_COPY.en.u_3beda04a46, UI_COPY.vi.u_3beda04a46], pi: [UI_COPY.en.u_0b45c6fe36, UI_COPY.vi.u_0b45c6fe36],
};

function BusinessHub() {
 const uiCopy = useUiCopy();

  const { user, ready, language } = useMekong(), en = language === "en";
  const get = useServerFn(getManagedBusinesses);
  const q = useQuery({ queryKey: ["private", "managed-businesses", user?.id], queryFn: () => get(), enabled: !!user, retry: false });
  const search = Route.useSearch(), [pick, setPick] = useState<string | null>(search.id ?? null), [switcher, setSwitcher] = useState(false), [share, setShare] = useState(false);
  const title = en ? uiCopy.u_c50d25de42 : uiCopy.u_c50d25de42;
  if (!ready) return <p className="page-width py-12">{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p>;
  if (!user) return <div className="page-width py-12"><h1 className="section-title">{title}</h1><Button asChild className="mt-5"><Link to="/auth">{en ? uiCopy.u_1d5caf099f : uiCopy.u_1d5caf099f}</Link></Button></div>;
  const rows = q.data?.rows ?? [], biz = rows.find(r => r.id === pick) ?? rows[0];
  if (q.isPending) return <p className="page-width py-12" aria-busy="true">{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p>;
  if (q.isError) return <p className="page-width py-12" role="alert">{en ? uiCopy.u_f6cbb5e6fb : uiCopy.u_f6cbb5e6fb}</p>;
  if (!biz) return <div className="page-width py-6"><h1 className="section-title mb-4">{title}</h1><section className="biz-empty"><Building2 size={36} className="text-primary" /><p>{en ? uiCopy.u_606654a8f9 : uiCopy.u_606654a8f9}</p><Button asChild><Link to="/connect">{en ? uiCopy.u_255c4aa833 : uiCopy.u_255c4aa833}</Link></Button></section></div>;
  const canEdit = ownerCanEdit(biz.status, biz.mine, biz.contributor), pct = checklistPercent(biz.checklist), mc = MERCHANT_COPY[language];
  const cat = en ? biz.categoryName : biz.categoryNameVi || biz.categoryName;
  const hint = biz.isTest ? mc.testHint : biz.status === "verified" ? mc.verifiedHint : biz.status === "pending" ? mc.pendingHint : mc.rejectedHint;
  return <div className="mc-page">
    <h1 className="sr-only">{title}</h1>
    {q.data?.founder && <OwnerBar biz={biz} />}
    <section className="mc-cover" style={biz.coverUrl ? { backgroundImage: `url(${biz.coverUrl})` } : undefined} />
    <div className="page-width">
      <section className="mc-head">
        <div className="mc-logo">{biz.coverUrl ? <img src={biz.coverUrl} alt="" /> : <Building2 size={28} />}</div>
        <button type="button" className="mc-name" onClick={() => setSwitcher(true)} aria-haspopup="dialog" aria-label={`${biz.name} — ${en ? uiCopy.u_504e91ab01 : uiCopy.u_504e91ab01}`}>
          <span>{biz.name}</span><ChevronDown size={18} className="shrink-0" />
        </button>
        <p className="mc-sub">{[biz.city, cat].filter(Boolean).join(" · ")}</p>
        <div className="mc-meta"><StatusChip status={biz.status} en={en} />{biz.isTest && <span className="biz-chip test">{mc.testBadge}</span>}
          {biz.ratingCount > 0 && biz.rating !== null && <span className="mc-rating"><Star size={14} className="fill-current" />{biz.rating.toFixed(1)} <small>({biz.ratingCount})</small></span>}</div>
        <p className="mc-note">{biz.status === "rejected" && biz.reason ? biz.reason : hint}</p>
        {biz.status === "rejected" && canEdit && <Link to="/connect" search={{ edit: biz.id }} className="mc-link">{en ? uiCopy.u_8e4a662865 : uiCopy.u_8e4a662865}<ChevronRight size={16} /></Link>}
        <div className="mc-actions">
          {biz.published ? <Button asChild variant="outline" className="h-11"><Link to="/places/$id" params={{ id: biz.id }}>{en ? uiCopy.u_378ac5949a : uiCopy.u_378ac5949a}</Link></Button>
            : <Button variant="outline" className="h-11" disabled>{biz.isTest ? mc.testPreview : en ? uiCopy.u_1dd0ed36cb : uiCopy.u_1dd0ed36cb}</Button>}
          <Button variant="outline" className="h-11" onClick={() => setShare(true)} disabled={!biz.published}><Share2 />{en ? uiCopy.u_1cb9508032 : uiCopy.u_1cb9508032}</Button>
        </div>
      </section>

      {pct < 100 && <Checklist biz={biz} en={en} pct={pct} canEdit={canEdit} />}
      <Dashboard key={biz.id} biz={biz} en={en} canEdit={canEdit} />
      {(biz.mine || q.data?.founder) && <BusinessPiPayments placeId={biz.id} isTest={biz.isTest} />}
    </div>

    <Sheet open={switcher} onOpenChange={setSwitcher}><SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
      <SheetHeader><SheetTitle>{en ? uiCopy.u_41d22746e0 : uiCopy.u_41d22746e0}</SheetTitle><SheetDescription>{en ? uiCopy.u_c3f6ac10ff : uiCopy.u_c3f6ac10ff}</SheetDescription></SheetHeader>
      <ul className="mc-switch">{rows.map(r => <li key={r.id}><button type="button" aria-current={r.id === biz.id || undefined} onClick={() => { setPick(r.id); setSwitcher(false); }}>
        <span className="mc-thumb">{r.coverUrl ? <img src={r.coverUrl} alt="" /> : <Building2 size={18} />}</span>
        <span className="min-w-0"><strong className="block truncate">{r.name}</strong><small className="block truncate">{r.city}</small></span><StatusChip status={r.status} en={en} /></button></li>)}
        <li><Link to="/connect" className="mc-switch-new"><Plus size={18} />{en ? uiCopy.u_290e65f0b7 : uiCopy.u_290e65f0b7}</Link></li></ul>
    </SheetContent></Sheet>
    {biz.published && <ShareSheet open={share} onOpenChange={setShare} url={siteUrl(`/places/${biz.id}`)} title={biz.name} en={en} />}
  </div>;
}

function StatusChip({ status, en }: { status: "verified" | "pending" | "rejected"; en: boolean }) {
 const uiCopy = useUiCopy();

  const label = status === "verified" ? (en ? uiCopy.u_d9c9c5b721 : uiCopy.u_d9c9c5b721) : status === "pending" ? (en ? uiCopy.u_3352b356a4 : uiCopy.u_3352b356a4) : (en ? uiCopy.u_c5051bf796 : uiCopy.u_c5051bf796);
  return <span className={`biz-chip ${status}`}>{status === "verified" && <BadgeCheck size={14} />}{label}</span>;
}

function Checklist({ biz, en, pct, canEdit }: { biz: Biz; en: boolean; pct: number; canEdit: boolean }) {
  const uiCopy = useUiCopy(), mc = MERCHANT_COPY[en ? "en" : "vi"], [all, setAll] = useState(false);
  const done = biz.checklist.filter(c => c.done).length, shown = all ? biz.checklist : nextUnfinished(biz.checklist);
  return <section className="biz-card mt-4" aria-labelledby="mc-check">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <div className="min-w-0"><h2 id="mc-check" className="text-base font-semibold">{mc.profileDone} {done}/{biz.checklist.length}</h2>
        <div className="mc-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></div></div>
      <span className="mc-ring" style={{ "--pct": `${pct * 3.6}deg` } as React.CSSProperties} role="img" aria-label={`${pct}%`}><span>{pct}%</span></span>
    </div>
    <ul className="mc-checks">{shown.map(c => { const body = <><span className={`mc-tick${c.done ? " done" : ""}`}>{c.done && <Check size={14} />}</span><span className="min-w-0 flex-1">{translateUiValue(CHECK_LABELS[c.key][en ? 0 : 1], uiCopy.locale)}</span><ChevronRight size={16} className="shrink-0 text-muted-foreground" /></>;
      return <li key={c.key}>{canEdit ? <Link to="/connect" search={{ edit: biz.id, view: c.view }}>{body}</Link> : <span>{body}</span>}</li>; })}</ul>
    <button type="button" className="mc-link mt-2" onClick={() => setAll(a => !a)} aria-expanded={all}>{all ? mc.collapse : mc.seeAll}</button>
  </section>;
}

/** Owner-only review bar; merchants never see approve/reject. The server rechecks the owner role. */
function OwnerBar({ biz }: { biz: Biz }) {
  const { language, user } = useMekong(), mc = MERCHANT_COPY[language], uiCopy = useUiCopy(), client = useQueryClient(), review = useServerFn(reviewBusiness);
  const [sheet, setSheet] = useState<null | "approve" | "reject">(null), [reason, setReason] = useState("");
  const key = ["private", "managed-businesses", user?.id];
  const m = useMutation({
    mutationFn: (approve: boolean) => review({ data: { place_id: biz.id, approve, reason: approve ? "" : reason.trim() } }),
    onSuccess: r => {
      client.setQueryData(key, (old: Awaited<ReturnType<typeof getManagedBusinesses>> | undefined) => old && { ...old, rows: old.rows.map(x => x.id === biz.id ? { ...x, status: r.status, reason: r.status === "rejected" ? reason.trim() : "" } : x) });
      toast.success(r.status === "verified" ? mc.approved : mc.rejected); setSheet(null); setReason("");
      void client.invalidateQueries({ queryKey: key }); void client.invalidateQueries({ queryKey: ["private", "approval-queue"] });
    },
    onError: e => toast.error(`${mc.failed}: ${e instanceof Error ? e.message : String(e)}`),
  });
  const missing = biz.checklist.filter(c => !c.done);
  return <div className="mc-ownerbar" role="region" aria-label={mc.adminMode}>
    <ShieldCheck size={16} /><span className="min-w-0 flex-1 truncate">{mc.adminMode}</span>
    {biz.status !== "verified" && <Button size="sm" className="h-9" onClick={() => setSheet("approve")}>{mc.approve}</Button>}
    {biz.status !== "rejected" && <Button size="sm" variant="outline" className="h-9" onClick={() => setSheet("reject")}>{mc.reject}</Button>}
    <Sheet open={sheet !== null} onOpenChange={o => !o && setSheet(null)}><SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
      <SheetHeader><SheetTitle>{sheet === "approve" ? mc.approveTitle : mc.rejectTitle}</SheetTitle><SheetDescription>{biz.name}</SheetDescription></SheetHeader>
      {sheet === "approve" ? <div className="grid gap-3 p-4">
        {missing.length ? <><p className="text-sm font-semibold">{mc.unfinished}</p><ul className="mc-checks">{missing.map(c => <li key={c.key}><span><span className="mc-tick" /><span className="min-w-0 flex-1">{translateUiValue(CHECK_LABELS[c.key][language === "en" ? 0 : 1], uiCopy.locale)}</span></span></li>)}</ul></> : <p className="text-sm">{mc.allDone}</p>}
        <Button className="h-12" disabled={m.isPending} onClick={() => m.mutate(true)}>{missing.length ? mc.stillApprove : mc.approve}</Button>
        <Button variant="outline" className="h-12" onClick={() => setSheet(null)}>{mc.cancel}</Button>
      </div> : <form className="grid gap-3 p-4" onSubmit={e => { e.preventDefault(); if (reason.trim().length >= 5) m.mutate(false); }}>
        <label className="form-label" htmlFor="reject-reason">{mc.reasonLabel}</label>
        <Textarea id="reject-reason" value={reason} onChange={e => setReason(e.target.value)} rows={4} maxLength={500} required minLength={5} aria-describedby="reject-hint" />
        <small id="reject-hint" className="text-muted-foreground">{mc.reasonHint}</small>
        <Button type="submit" variant="destructive" className="h-12" disabled={m.isPending || reason.trim().length < 5}>{mc.reject}</Button>
      </form>}
    </SheetContent></Sheet>
  </div>;
}

function Dashboard({ biz, en, canEdit }: { biz: Biz; en: boolean; canEdit: boolean }) {
 const uiCopy = useUiCopy();

  const { user } = useMekong(), [days, setDays] = useState<1 | 7 | 30>(7), [panel, setPanel] = useState<null | "quotes" | "reviews">(null);
  const insight = useServerFn(getBusinessInsight), inbox = useServerFn(getAgentQuoteInbox), reviewsFn = useServerFn(getBusinessReviews);
  const agent = biz.category === FLIGHT_AGENT_CATEGORY, verified = biz.status === "verified";
  const cur = useQuery({ queryKey: ["private", "business-insight", user?.id, biz.id, days], queryFn: () => insight({ data: { place_id: biz.id, days } }), enabled: verified, retry: false });
  const dbl = useQuery({ queryKey: ["private", "business-insight", user?.id, biz.id, days * 2], queryFn: () => insight({ data: { place_id: biz.id, days: (days * 2) as 2 | 14 | 60 } }), enabled: verified, retry: false });
  const box = useQuery({ queryKey: ["private", "agent-inbox", biz.id], queryFn: () => inbox({ data: { place_id: biz.id } }), enabled: agent, retry: false });
  const rev = useQuery({ queryKey: ["private", "business-reviews", biz.id], queryFn: () => reviewsFn({ data: { place_id: biz.id } }), retry: false });
  const quotes = (box.data ?? []) as { id: string; status: string; created_at: string; origin: string; destination: string }[];
  const reviews = rev.data ?? [];
  const todo = todoCounts({ reviews, quotes, mediaState: biz.mediaState, photoCount: biz.photoCount, checklist: biz.checklist });
  const since = Date.now() - days * 86400000, sincePrev = Date.now() - days * 2 * 86400000;
  const qNow = quotes.filter(x => Date.parse(x.created_at) >= since).length, qPrev = quotes.filter(x => { const t = Date.parse(x.created_at); return t >= sincePrev && t < since; }).length;
  const s = cur.data, prev = (k: "views" | "directions") => dbl.data && s && dbl.data[k] != null && s[k] != null ? dbl.data[k]! - s[k]! : null;
  const fmt = (v: number | null | undefined) => v === null ? "<5" : v ?? "—";
  const kpis = [
    { l: en ? uiCopy.u_684cc1669b : uiCopy.u_684cc1669b, v: fmt(s?.views), c: periodChange(s?.views, prev("views")), i: Eye },
    { l: en ? uiCopy.u_64ad6978c6 : uiCopy.u_64ad6978c6, v: fmt(s?.directions), c: periodChange(s?.directions, prev("directions")), i: Navigation },
    { l: en ? uiCopy.u_9f439fc455 : uiCopy.u_9f439fc455, v: fmt(s?.saves), c: null, i: Bookmark },
    ...(agent ? [{ l: en ? uiCopy.u_d8c7e58b99 : uiCopy.u_d8c7e58b99, v: qNow, c: periodChange(qNow, qPrev), i: Inbox }] : []),
    { l: en ? uiCopy.u_497c0bce01 : uiCopy.u_497c0bce01, v: s?.rating != null ? s.rating.toFixed(1) : biz.rating != null ? biz.rating.toFixed(1) : "—", c: null, i: Star },
  ];
  const edit = (view: string) => canEdit ? { to: "/connect" as const, search: { edit: biz.id, view } } : { to: "/admin" as const };
  const tiles: { label: string; icon: typeof Pencil; link?: object; onClick?: () => void; count?: number; soon?: boolean }[] = [
    { label: en ? "information" : uiCopy.u_6465033443, icon: Pencil, link: edit("details") },
    { label: en ? uiCopy.u_c1a863a853 : uiCopy.u_c1a863a853, icon: Images, link: edit("details") },
    { label: en ? uiCopy.u_40526ba964 : uiCopy.u_40526ba964, icon: Utensils, link: edit("catalog") },
    { label: en ? uiCopy.u_be5eb8d380 : uiCopy.u_be5eb8d380, icon: Clock, link: edit("details") },
    { label: en ? uiCopy.u_03a0941528 : uiCopy.u_03a0941528, icon: MessageSquareText, onClick: () => setPanel("reviews"), count: todo.unreplied },
    ...(agent ? [{ label: en ? uiCopy.u_d8c7e58b99 : uiCopy.u_d8c7e58b99, icon: Inbox, onClick: () => setPanel(p => p === "quotes" ? null : "quotes"), count: todo.quotes }] : []),
    ...(verified ? [{ label: en ? uiCopy.u_e9aea42332 : uiCopy.u_e9aea42332, icon: QrCode, link: { to: "/insights/$id", params: { id: biz.id } } }, { label: en ? uiCopy.u_adf1a7730b : uiCopy.u_adf1a7730b, icon: BarChart3, link: { to: "/insights/$id", params: { id: biz.id } } }] : []),
    { label: en ? uiCopy.u_521c4f8d31 : uiCopy.u_521c4f8d31, icon: Coins, soon: true },
    { label: en ? uiCopy.u_ed2a55ae3b : uiCopy.u_ed2a55ae3b, icon: LifeBuoy, link: { to: "/policies" } },
  ];
  const todos = [
    { k: "reviews", l: en ? uiCopy.u_b715ceac34 : uiCopy.u_b715ceac34, n: todo.unreplied, go: () => setPanel("reviews") },
    ...(agent ? [{ k: "quotes", l: en ? uiCopy.u_5c79dbd824 : uiCopy.u_5c79dbd824, n: todo.quotes, go: () => setPanel("quotes") }] : []),
    { k: "photos", l: en ? uiCopy.u_d7769a971b : uiCopy.u_d7769a971b, n: todo.photos, link: edit("details") },
    { k: "info", l: en ? uiCopy.u_a38cbbebff : uiCopy.u_a38cbbebff, n: todo.info, link: edit("details") },
  ];
  const shown = panel === "reviews" ? reviews : reviews.slice(0, 3);
  return <>
    <section className="mt-5" aria-labelledby="mc-todo"><h2 id="mc-todo" className="mc-h2">{en ? uiCopy.u_33183420a2 : uiCopy.u_33183420a2}</h2>
      <div className="mc-todo">{todos.map(t => { const body = <><strong>{t.n}</strong><span>{t.l}</span></>, cls = `mc-todo-item${t.n ? "" : " zero"}`;
        return "go" in t ? <button key={t.k} type="button" className={cls} onClick={t.go}>{body}</button> : <Link key={t.k} className={cls} {...("link" in t ? t.link : {}) as Parameters<typeof Link>[0]}>{body}</Link>; })}</div>
    </section>

    <nav className="mt-5" aria-labelledby="mc-tools"><h2 id="mc-tools" className="mc-h2">{en ? uiCopy.u_6029ffefa4 : uiCopy.u_6029ffefa4}</h2>
      <div className="mc-tools">{tiles.map(t => { const body = <><span className="mc-tool-ic"><t.icon size={22} />{t.count ? <em className="biz-count">{t.count > 99 ? "99+" : t.count}</em> : null}</span><span>{t.label}</span>{t.soon && <small className="mc-soon">{en ? uiCopy.u_f8244c132f : uiCopy.u_f8244c132f}</small>}</>;
        if (t.soon) return <span key={t.label} className="mc-tool disabled" aria-disabled="true">{body}</span>;
        return t.onClick ? <button key={t.label} type="button" className="mc-tool" onClick={t.onClick}>{body}</button> : <Link key={t.label} className="mc-tool" {...(t.link as Parameters<typeof Link>[0])}>{body}</Link>; })}</div>
    </nav>
    {verified && <section className="mt-5" aria-label={en ? uiCopy.u_adf1a7730b : uiCopy.u_adf1a7730b}>
      <div className="mb-3 flex gap-2" role="tablist">{([1, 7, 30] as const).map(d => <button key={d} type="button" role="tab" aria-selected={days === d} className={`notif-tab${days === d ? " active" : ""}`} onClick={() => setDays(d)}>{d === 1 ? (en ? uiCopy.u_0048b6a408 : uiCopy.u_0048b6a408) : `${d} ${en ? uiCopy.u_8ccdd04078 : uiCopy.u_8ccdd04078}`}</button>)}</div>
      <div className="mc-kpis">{kpis.map(k => <article key={k.l}><k.i size={18} className="text-primary" /><strong>{cur.isPending ? "…" : k.v}</strong><span>{k.l}</span>
        {k.c !== null && <em className={k.c >= 0 ? "up" : "down"}>{k.c >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}{k.c >= 0 ? "▲" : "▼"} {Math.abs(k.c)}%</em>}</article>)}</div>
      {days > 1 && (s?.trend.length ?? 0) > 1 && <div className="biz-card mt-3 h-40"><ResponsiveContainer width="100%" height="100%"><LineChart data={s!.trend}><XAxis dataKey="day" tickFormatter={(d: string) => d.slice(8)} fontSize={11} /><Tooltip /><Line type="monotone" dataKey="views" stroke="var(--primary)" strokeWidth={2} dot={false} name={en ? uiCopy.u_06209dea62 : uiCopy.u_06209dea62} /></LineChart></ResponsiveContainer></div>}
    </section>}

    {panel === "quotes" && agent && <section className="biz-card mt-4"><AgentQuoteInbox placeId={biz.id} /></section>}

    <section className="mt-5" aria-labelledby="mc-rev"><h2 id="mc-rev" className="mc-h2">{panel === "reviews" ? (en ? uiCopy.u_30333d8358 : uiCopy.u_30333d8358) : (en ? uiCopy.u_e76a3a3595 : uiCopy.u_e76a3a3595)}</h2>
      {rev.isPending ? <p className="muted-note">…</p> : !reviews.length ? <p className="muted-note">{en ? uiCopy.u_0c5f75dd96 : uiCopy.u_0c5f75dd96}</p>
        : <ul className="mc-list">{shown.map(r => <li key={r.id} className="biz-card"><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><strong className="truncate">{r.author}</strong><small className="text-muted-foreground">{shortAgo(r.created_at, en)}</small></div>
          {r.rating ? <p className="mc-stars" aria-label={`${r.rating}/5`}>{"★".repeat(r.rating)}<span>{"★".repeat(5 - r.rating)}</span></p> : null}
          {r.body && <p className="line-clamp-3 text-sm">{r.body}</p>}
          <div className="mt-2 flex items-center justify-between gap-2">{r.replied ? <span className="text-sm text-primary">{en ? uiCopy.u_5d0a34461a : uiCopy.u_5d0a34461a}</span> : <span className="text-sm text-muted-foreground">{en ? uiCopy.u_c9b2016f20 : uiCopy.u_c9b2016f20}</span>}
            {biz.published && <Button asChild size="sm" variant="outline" className="h-11"><Link to="/places/$id" params={{ id: biz.id }}>{en ? uiCopy.u_51839e076b : uiCopy.u_51839e076b}</Link></Button>}</div></li>)}</ul>}
    </section>

    {agent && quotes.length > 0 && <section className="mt-5 mb-8" aria-labelledby="mc-act"><h2 id="mc-act" className="mc-h2">{en ? uiCopy.u_2d55d12ae7 : uiCopy.u_2d55d12ae7}</h2>
      <ul className="mc-list">{quotes.slice(0, 5).map(x => <li key={x.id} className="biz-card grid grid-cols-[minmax(0,1fr)_auto] gap-2 text-sm"><span className="truncate">{en ? uiCopy.u_d8c7e58b99 : uiCopy.u_d8c7e58b99}: {x.origin} → {x.destination}</span><small className="text-muted-foreground">{shortAgo(x.created_at, en)}</small></li>)}</ul>
    </section>}
  </>;
}
