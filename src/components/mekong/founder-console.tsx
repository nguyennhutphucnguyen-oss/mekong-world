import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Users, UserPlus, MessageSquare, Heart, MessageCircle, MapPin, Sparkles, Inbox, Building2, ChevronRight, Search, AlertTriangle, Wallet, Coins, Percent, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMekong } from "./context";
import { RankEmblem, RANK_THEMES } from "./rank-emblem";
import { getFounderAnalytics, searchFounderUsers, getFounderUserDetail, setFounderAiBudget } from "@/lib/mekong/founder-console.functions";
import { kpiChange, returningRate, budgetState, type Pair } from "@/lib/mekong/founder-console";
import { countryName } from "@/lib/mekong/countries";
import type { AdminModuleId } from "./admin-modules";

export type ConsoleSection = "overview" | "users" | "content" | "business" | "travel" | "revenue" | "system";
type Go = (m: AdminModuleId) => void;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

function useAnalytics(section: Exclude<ConsoleSection, "revenue">, days: 1 | 7 | 30) {
  const { user } = useMekong(), fn = useServerFn(getFounderAnalytics);
  return useQuery({ queryKey: ["private", "founder-analytics", user?.id, section, days], queryFn: async () => JSON.parse((await fn({ data: { section, days } })).json) as Any, staleTime: 60_000, retry: false });
}
function Periods({ days, set, en }: { days: 1 | 7 | 30; set: (d: 1 | 7 | 30) => void; en: boolean }) {
  return <div className="fc-periods" role="tablist">{([1, 7, 30] as const).map(d => <button key={d} type="button" role="tab" aria-selected={days === d} className={`notif-tab${days === d ? " active" : ""}`} onClick={() => set(d)}>{d === 1 ? (en ? "Today" : "Hôm nay") : `${d} ${en ? "days" : "ngày"}`}</button>)}</div>;
}
function Kpi({ label, value, pair, icon: I }: { label: string; value: number | string; pair?: Pair; icon: typeof Users }) {
  const c = kpiChange(pair);
  return <article className="fc-kpi"><I size={18} className="text-primary" /><strong>{typeof value === "number" ? value.toLocaleString() : value}</strong><span>{label}</span>{c !== null && <em className={c >= 0 ? "up" : "down"}>{c >= 0 ? "▲" : "▼"} {Math.abs(c)}%</em>}</article>;
}
function State({ q, en }: { q: { isPending: boolean; isError: boolean; error: Error | null }; en: boolean }) {
  if (q.isPending) return <p aria-busy="true" className="muted-note">{en ? "Loading…" : "Đang tải…"}</p>;
  if (q.isError) return <p role="alert" className="text-destructive">{q.error?.message === "Founder permission required" ? (en ? "Founder permission required" : "Cần quyền nhà sáng lập") : (en ? "Analytics unavailable" : "Chưa tải được số liệu")}</p>;
  return null;
}
const Card = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="fc-card"><h2>{title}</h2>{children}</section>;
const day = (d: string) => d.slice(8, 10) + "/" + d.slice(5, 7);

export function FounderConsole({ section, go }: { section: ConsoleSection; go: Go }) {
  const { language } = useMekong(), en = language === "en", [days, setDays] = useState<1 | 7 | 30>(7);
  if (section === "revenue") return <Revenue en={en} />;
  return <div className="fc">
    {(section === "overview" || section === "users" || section === "content") && <Periods days={days} set={setDays} en={en} />}
    {section === "overview" && <Overview days={days} en={en} go={go} />}
    {section === "users" && <UsersPanel days={days} en={en} go={go} />}
    {section === "content" && <Content days={days} en={en} go={go} />}
    {section === "business" && <Business en={en} go={go} />}
    {section === "travel" && <Travel en={en} />}
    {section === "system" && <SystemPanel en={en} go={go} />}
  </div>;
}

function Overview({ days, en, go }: { days: 1 | 7 | 30; en: boolean; go: Go }) {
  const q = useAnalytics("overview", days), d = q.data;
  if (!d) return <State q={q} en={en} />;
  const k = (key: string) => d[key] as Pair;
  const kpis = [
    [en ? "Active users" : "Người dùng hoạt động", "active", Users], [en ? "New users" : "Người dùng mới", "new_users", UserPlus], [en ? "Posts" : "Bài đăng", "posts", MessageSquare],
    [en ? "Reactions" : "Cảm xúc", "reactions", Heart], [en ? "Comments" : "Bình luận", "comments", MessageCircle], ["Check-in", "checkins", MapPin],
    [en ? "Smart Journey designs" : "Lượt Smart Journey", "journeys", Sparkles], [en ? "Quote requests" : "Yêu cầu báo giá", "quotes", Inbox], [en ? "New businesses" : "Doanh nghiệp mới", "new_businesses", Building2],
  ] as const;
  const qs = d.queues as Any;
  const queues: [string, number, AdminModuleId][] = [
    [en ? "Businesses pending approval" : "Doanh nghiệp chờ duyệt", qs.businesses, "businesses"], [en ? "Posts/photos awaiting moderation" : "Bài/ảnh chờ kiểm duyệt", qs.moderation, "posts"],
    [en ? "Violation reports" : "Báo cáo vi phạm", qs.reports, "reports"], [en ? "Flagged check-ins" : "Check-in bị gắn cờ", qs.checkins, "security"], [en ? "Automated job errors" : "Lỗi tác vụ tự động", qs.jobs, "system"],
  ];
  return <>
    <div className="fc-kpis">{kpis.map(([l, key, I]) => <Kpi key={key} label={l} value={k(key)[0]} pair={k(key)} icon={I} />)}</div>
    <Card title={en ? "Daily active & new users (30 days)" : "Người dùng hoạt động & mới (30 ngày)"}>
      <div className="h-52"><ResponsiveContainer width="100%" height="100%"><LineChart data={d.series}><XAxis dataKey="day" tickFormatter={day} fontSize={11} minTickGap={16} /><YAxis allowDecimals={false} fontSize={11} width={28} /><Tooltip labelFormatter={(v) => day(String(v))} /><Legend wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="active" name={en ? "Active" : "Hoạt động"} stroke="var(--primary)" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="new" name={en ? "New" : "Mới"} stroke="var(--gold-ink)" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div>
    </Card>
    <Card title={en ? "Needs attention" : "Việc cần xử lý"}><ul className="fc-queue">{queues.map(([l, n, m]) => <li key={l}><button type="button" onClick={() => go(m)} className={n ? "" : "zero"}><span>{l}</span><strong>{n}</strong><ChevronRight size={16} /></button></li>)}</ul></Card>
  </>;
}

function UsersPanel({ days, en, go }: { days: 1 | 7 | 30; en: boolean; go: Go }) {
  const { language } = useMekong(), q = useAnalytics("users", days), d = q.data;
  const [term, setTerm] = useState(""), [open, setOpen] = useState<string | null>(null);
  const search = useServerFn(searchFounderUsers);
  const found = useQuery({ queryKey: ["private", "founder-user-search", term], queryFn: () => search({ data: { q: term } }), enabled: term.trim().length >= 2, retry: false });
  if (!d) return <State q={q} en={en} />;
  const f = d.funnel as number[], steps = [en ? "First Pi sign-in" : "Đăng nhập Pi lần đầu", en ? "First post" : "Đăng bài đầu tiên", en ? "Interacted" : "Tương tác", en ? "Returned after 7 days" : "Quay lại sau 7 ngày"];
  const rate = returningRate(d.active, d.returning), ranks = d.ranks as number[];
  return <>
    <Card title={en ? "Funnel (selected period)" : "Phễu (kỳ đã chọn)"}><ol className="fc-funnel">{steps.map((s, i) => <li key={s}><span>{s}</span><div><i style={{ width: `${f[0] ? Math.max(4, f[i]! / f[0] * 100) : 0}%` }} /></div><strong>{f[i]}</strong></li>)}</ol></Card>
    <div className="fc-kpis">
      <Kpi label={en ? "Returning rate" : "Tỷ lệ quay lại"} value={rate === null ? "—" : `${rate}%`} icon={Percent} />
      <Kpi label={en ? "New in period" : "Mới trong kỳ"} value={d.new_in_period} icon={UserPlus} />
      <Kpi label={en ? "Returning" : "Quay lại"} value={d.active - d.new_in_period} icon={Users} />
    </div>
    <Card title={en ? "Active users by country (top 10)" : "Người dùng theo quốc gia (top 10)"}>
      {(d.countries as Any[]).length ? <div className="h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={(d.countries as Any[]).map(c => ({ ...c, label: c.country.length === 2 ? countryName(c.country, language) : c.country }))} layout="vertical" margin={{ left: 8 }}><XAxis type="number" allowDecimals={false} fontSize={11} /><YAxis type="category" dataKey="label" width={96} fontSize={11} /><Tooltip /><Bar dataKey="n" fill="var(--primary)" radius={4} name={en ? "Users" : "Người dùng"} /></BarChart></ResponsiveContainer></div> : <p className="muted-note">{en ? "No activity yet." : "Chưa có hoạt động."}</p>}
    </Card>
    <Card title={en ? "By explorer rank" : "Theo cấp bậc thám hiểm"}><ul className="fc-ranks">{RANK_THEMES.map((r, i) => <li key={r.key}><RankEmblem index={i} size={28} en={en} /><span>{en ? r.en : r.vi}</span><strong>{ranks[i] ?? 0}</strong></li>)}</ul></Card>
    <Card title={en ? "Top contributors" : "Người đóng góp nhiều nhất"}>
      <div className="fc-table-wrap"><table className="fc-table"><thead><tr><th>{en ? "Member" : "Thành viên"}</th><th>{en ? "Posts" : "Bài"}</th><th>{en ? "Reactions" : "Cảm xúc"}</th><th>Check-in</th></tr></thead>
        <tbody>{(d.top as Any[]).map(t => <tr key={t.id}><td><button type="button" className="fc-link" onClick={() => setOpen(t.id)}>{t.username}</button></td><td>{t.posts}</td><td>{t.reactions}</td><td>{t.checkins}</td></tr>)}</tbody></table></div>
    </Card>
    <Card title={en ? "Find a member" : "Tìm thành viên"}>
      <label className="fc-search"><Search size={16} /><span className="sr-only">{en ? "Search members" : "Tìm thành viên"}</span><Input value={term} onChange={e => setTerm(e.target.value)} placeholder={en ? "Name or @handle" : "Tên hoặc @handle"} className="h-11" /></label>
      {found.data && <ul className="fc-results">{found.data.map(u => <li key={u.id}><button type="button" onClick={() => setOpen(u.id)}><strong>{u.username}</strong><small>@{u.handle}</small><ChevronRight size={16} /></button></li>)}{!found.data.length && <li className="muted-note">{en ? "No match." : "Không tìm thấy."}</li>}</ul>}
    </Card>
    {open && <UserDetail id={open} en={en} go={go} onClose={() => setOpen(null)} />}
  </>;
}

const KIND: Record<string, [string, string]> = { post: ["Post", "Bài đăng"], comment: ["Comment", "Bình luận"], reaction: ["Reaction", "Cảm xúc"], checkin: ["Check-in", "Check-in"], quote: ["Quote request", "Yêu cầu báo giá"], report: ["Report", "Báo cáo"] };
function UserDetail({ id, en, go, onClose }: { id: string; en: boolean; go: Go; onClose: () => void }) {
  const fn = useServerFn(getFounderUserDetail);
  // POST so each opening is recorded in the audit log.
  const q = useQuery({ queryKey: ["private", "founder-user-detail", id], queryFn: async () => JSON.parse((await fn({ data: { id } })).json) as Any, staleTime: 0, gcTime: 0, retry: false });
  const d = q.data;
  return <section className="fc-card fc-detail" aria-label={en ? "Member detail" : "Chi tiết thành viên"}>
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2"><h2 className="truncate">{d?.profile?.username ?? "…"}</h2><Button variant="ghost" className="h-11" onClick={onClose}>{en ? "Close" : "Đóng"}</Button></div>
    {!d ? <State q={q} en={en} /> : <>
      <p className="muted-note">@{d.profile?.handle} · {d.profile?.country || "—"} · {d.pi ? "Pi ✓" : (en ? "No Pi link" : "Chưa liên kết Pi")} · {d.suspended ? <strong className="text-destructive">{en ? "Suspended" : "Đã tạm khóa"}</strong> : (en ? "Active" : "Hoạt động")}</p>
      <div className="fc-mini">{Object.entries(d.counts as Record<string, number>).map(([k, v]) => <span key={k}><strong>{v}</strong>{({ posts: en ? "posts" : "bài", comments: en ? "comments" : "bình luận", reactions: en ? "reactions given" : "cảm xúc đã gửi", checkins: "check-in", journeys: en ? "journeys" : "hành trình", quotes: en ? "quotes" : "báo giá", reports: en ? "reports" : "báo cáo" } as Record<string, string>)[k]}</span>)}</div>
      <ol className="fc-timeline">{(d.timeline as Any[]).slice(0, 30).map((t, i) => <li key={i}><span>{KIND[t.kind]?.[en ? 0 : 1] ?? t.kind}</span><small>{t.note}</small><time>{new Date(t.at).toLocaleDateString(en ? "en-GB" : "vi-VN")}</time></li>)}</ol>
      <Button variant="outline" className="h-11 mt-3" onClick={() => go("users")}>{en ? "Suspend / restore in Members" : "Tạm khóa / khôi phục trong Thành viên"}</Button>
      <p className="muted-note mt-2">{en ? "Opening this detail is recorded in the audit log." : "Việc mở chi tiết này được ghi vào nhật ký quản trị."}</p>
    </>}
  </section>;
}

function Content({ days, en, go }: { days: 1 | 7 | 30; en: boolean; go: Go }) {
  const { language } = useMekong(), q = useAnalytics("content", days), d = q.data;
  if (!d) return <State q={q} en={en} />;
  const m = d.moderation as Any;
  return <>
    <div className="fc-kpis"><Kpi label={en ? "Approved" : "Đã duyệt"} value={m.approved} icon={MessageSquare} /><Kpi label={en ? "Rejected" : "Bị từ chối"} value={m.rejected} icon={AlertTriangle} /><Kpi label={en ? "Pending" : "Chờ duyệt"} value={m.pending} icon={Inbox} /></div>
    <p className="muted-note">{en ? "Median time to decision is not available: decision times are not recorded." : "Chưa có thời gian duyệt trung vị: hệ thống chưa lưu thời điểm quyết định."}</p>
    <Card title={en ? "Posts per day (30 days)" : "Bài đăng mỗi ngày (30 ngày)"}><div className="h-44"><ResponsiveContainer width="100%" height="100%"><BarChart data={d.per_day}><XAxis dataKey="day" tickFormatter={day} fontSize={11} minTickGap={16} /><YAxis allowDecimals={false} width={28} fontSize={11} /><Tooltip labelFormatter={(v) => day(String(v))} /><Bar dataKey="posts" fill="var(--primary)" radius={3} name={en ? "Posts" : "Bài"} /></BarChart></ResponsiveContainer></div></Card>
    <Card title={en ? "Reports" : "Báo cáo"}><button type="button" className="fc-row" onClick={() => go("reports")}><span>{en ? "Open reports" : "Báo cáo đang mở"}</span><strong>{d.reports}</strong><ChevronRight size={16} /></button></Card>
    <Card title={en ? "Top posts by reactions" : "Bài nổi bật theo cảm xúc"}><ol className="fc-list">{(d.top_posts as Any[]).map(p => <li key={p.id}><span className="truncate">{p.body || "—"} <small>· {p.username}</small></span><strong>{p.reactions}</strong></li>)}{!(d.top_posts as Any[]).length && <li className="muted-note">—</li>}</ol></Card>
    <Card title={en ? "Top check-in countries" : "Quốc gia check-in nhiều nhất"}><ol className="fc-list">{(d.top_countries as Any[]).map(c => <li key={c.country_code}><span>{countryName(c.country_code, language)}</span><strong>{c.n}</strong></li>)}{!(d.top_countries as Any[]).length && <li className="muted-note">—</li>}</ol></Card>
    <Card title={en ? "Top check-in places" : "Địa điểm check-in nhiều nhất"}><ol className="fc-list">{(d.top_places as Any[]).map(c => <li key={c.name}><span className="truncate">{c.name}</span><strong>{c.n}</strong></li>)}{!(d.top_places as Any[]).length && <li className="muted-note">—</li>}</ol></Card>
  </>;
}

function Business({ en, go }: { en: boolean; go: Go }) {
  const q = useAnalytics("business", 30), d = q.data;
  if (!d) return <State q={q} en={en} />;
  const c = d.counts as Any;
  return <>
    <div className="fc-kpis"><Kpi label={en ? "Registered" : "Đã đăng ký"} value={c.registered} icon={Building2} /><Kpi label={en ? "Pending" : "Chờ duyệt"} value={c.pending} icon={Inbox} /><Kpi label={en ? "Approved" : "Đã duyệt"} value={c.approved} icon={Building2} /><Kpi label={en ? "Rejected" : "Bị từ chối"} value={c.rejected} icon={AlertTriangle} /></div>
    {c.pending > 0 && <Button className="h-11" onClick={() => go("businesses")}>{en ? "Review pending businesses" : "Duyệt doanh nghiệp chờ"}</Button>}
    <div className="fc-two">
      <Card title={en ? "By category" : "Theo danh mục"}><ol className="fc-list">{(d.by_category as Any[]).map(x => <li key={x.name}><span>{en ? x.name : x.name_vi}</span><strong>{x.n}</strong></li>)}</ol></Card>
      <Card title={en ? "By city" : "Theo thành phố"}><ol className="fc-list">{(d.by_city as Any[]).map(x => <li key={x.city}><span>{x.city}</span><strong>{x.n}</strong></li>)}</ol></Card>
    </div>
    <Card title={en ? "Businesses (views & directions: 30 days)" : "Doanh nghiệp (lượt xem & chỉ đường: 30 ngày)"}>
      <div className="fc-table-wrap"><table className="fc-table"><thead><tr><th>{en ? "Name" : "Tên"}</th><th>{en ? "Views" : "Xem"}</th><th>{en ? "Dir." : "Chỉ đường"}</th><th>{en ? "Saves" : "Lưu"}</th><th>★</th><th>{en ? "Quotes" : "Báo giá"}</th><th>{en ? "Reply" : "Phản hồi"}</th></tr></thead>
        <tbody>{(d.rows as Any[]).map(r => <tr key={r.id}><td><Link to="/places/$id" params={{ id: r.id }} className="fc-link">{r.name}</Link><small className="block text-muted-foreground">{r.city} · {r.status}</small></td><td>{r.views}</td><td>{r.directions}</td><td>{r.saves}</td><td>{r.rating != null ? Number(r.rating).toFixed(1) : "—"}</td><td>{r.quotes}</td><td>{r.quotes ? `${Math.round(r.replied / r.quotes * 100)}%` : "—"}</td></tr>)}</tbody></table></div>
    </Card>
  </>;
}

function Travel({ en }: { en: boolean }) {
  const q = useAnalytics("travel", 30), d = q.data, qc = useQueryClient(), save = useServerFn(setFounderAiBudget);
  const [budget, setBudget] = useState<string | null>(null), [cost, setCost] = useState<string | null>(null);
  const m = useMutation({ mutationFn: (v: { budget: number | null; cost: number }) => save({ data: v }), onSuccess: () => qc.invalidateQueries({ queryKey: ["private", "founder-analytics"] }) });
  if (!d) return <State q={q} en={en} />;
  const st = d.settings as Any, b = budgetState(d.month_designs, Number(st.cost), st.budget == null ? null : Number(st.budget));
  const bv = budget ?? (st.budget == null ? "" : String(st.budget)), cv = cost ?? String(st.cost);
  return <>
    <div className="fc-kpis"><Kpi label={en ? "Designs this month" : "Thiết kế tháng này"} value={d.month_designs} icon={Sparkles} /><Kpi label={en ? "Cached designs (active)" : "Thiết kế đang lưu đệm"} value={d.cache_entries} icon={Receipt} /><Kpi label={en ? "Est. AI credits this month" : "Ước tính credit AI tháng này"} value={b.spent} icon={Coins} /></div>
    <p className="muted-note">{en ? "Cache-hit rate is not measured: cache hits are not recorded separately." : "Chưa đo tỷ lệ dùng bộ nhớ đệm: lượt dùng lại chưa được ghi riêng."}</p>
    {b.warn && <p role="alert" className="fc-warn"><AlertTriangle size={16} />{en ? `Estimated usage is ${b.pct}% of the monthly budget.` : `Mức dùng ước tính đạt ${b.pct}% ngân sách tháng.`}</p>}
    <Card title={en ? "Monthly AI budget" : "Ngân sách AI hằng tháng"}>
      <form className="fc-form" onSubmit={e => { e.preventDefault(); m.mutate({ budget: bv.trim() === "" ? null : Number(bv), cost: Number(cv) }); }}>
        <label>{en ? "Monthly budget (credits)" : "Ngân sách tháng (credit)"}<Input type="number" min={0} step="0.01" inputMode="decimal" value={bv} onChange={e => setBudget(e.target.value)} className="h-11" /></label>
        <label>{en ? "Estimated cost per design" : "Chi phí ước tính mỗi thiết kế"}<Input type="number" min={0} step="0.001" inputMode="decimal" value={cv} onChange={e => setCost(e.target.value)} className="h-11" required /></label>
        <Button type="submit" className="h-11" disabled={m.isPending}>{en ? "Save" : "Lưu"}</Button>
        {m.isError && <p role="alert" className="text-destructive">{en ? "Could not save." : "Chưa lưu được."}</p>}
      </form>
    </Card>
    <Card title={en ? "Designs per day (30 days)" : "Thiết kế mỗi ngày (30 ngày)"}><div className="h-44"><ResponsiveContainer width="100%" height="100%"><BarChart data={d.per_day}><XAxis dataKey="day" tickFormatter={day} fontSize={11} minTickGap={16} /><YAxis allowDecimals={false} width={28} fontSize={11} /><Tooltip labelFormatter={(v) => day(String(v))} /><Bar dataKey="designs" fill="var(--primary)" radius={3} name={en ? "Designs" : "Thiết kế"} /></BarChart></ResponsiveContainer></div></Card>
    <Card title={en ? "Top routes (nationality → destination)" : "Tuyến phổ biến (quốc tịch → điểm đến)"}><ol className="fc-list">{(d.routes as Any[]).map(r => <li key={r.origin + r.destination}><span>{r.origin} → {r.destination}</span><strong>{r.n}</strong></li>)}{!(d.routes as Any[]).length && <li className="muted-note">—</li>}</ol></Card>
  </>;
}

function Revenue({ en }: { en: boolean }) {
  const cards: [string, typeof Wallet][] = [[en ? "Transactions" : "Giao dịch", Receipt], [en ? "Total π" : "Tổng π", Coins], [en ? "Fees" : "Phí", Percent], [en ? "App wallet" : "Ví app", Wallet]];
  return <div className="fc-kpis">{cards.map(([l, I]) => <article key={l} className="fc-kpi disabled"><I size={18} /><strong>—</strong><span>{l}</span><small>{en ? "Pi Payments not enabled" : "Chưa bật Pi Payments"}</small></article>)}</div>;
}

function SystemPanel({ en, go }: { en: boolean; go: Go }) {
  const q = useAnalytics("system", 30), d = q.data;
  if (!d) return <State q={q} en={en} />;
  const t = (v: string | null) => v ? new Date(v).toLocaleString(en ? "en-GB" : "vi-VN") : (en ? "Never" : "Chưa chạy");
  const ok = (bad: boolean) => <span className={`biz-chip ${bad ? "rejected" : "verified"}`}>{bad ? (en ? "Error" : "Lỗi") : "OK"}</span>;
  return <>
    <Card title={en ? "Scheduled jobs" : "Tác vụ định kỳ"}><ul className="fc-list">
      <li><span>{en ? "Exchange rates" : "Tỷ giá"}<small className="block">{t(d.rates?.checked_at)}</small></span>{ok(!!(d.rates?.fiat_error || d.rates?.pi_error))}</li>
      <li><span>{en ? "Weather" : "Thời tiết"}<small className="block">{t(d.weather?.checked_at)}</small></span>{ok(Number(d.weather?.errors) > 0)}</li>
      <li><span>{en ? "Knowledge refresh (places)" : "Làm mới tri thức (địa điểm)"}<small className="block">{t(d.knowledge?.checked_at)}</small></span>{ok(false)}</li>
      <li><span>{en ? "Analytics rollup" : "Tổng hợp số liệu"}<small className="block">{d.rollup ?? (en ? "Runs nightly once published" : "Chạy hằng đêm sau khi xuất bản")}</small></span></li>
    </ul></Card>
    <Card title={en ? "Server errors" : "Lỗi máy chủ"}><p className="muted-note">{en ? "Server errors are not logged in the database." : "Lỗi máy chủ chưa được ghi vào cơ sở dữ liệu."}</p></Card>
    <Card title={en ? "Security events (Pi)" : "Sự kiện bảo mật (Pi)"}><ol className="fc-list">{(d.security as Any[]).map((s, i) => <li key={i}><span>{s.action}</span><small>{t(s.created_at)}</small></li>)}{!(d.security as Any[]).length && <li className="muted-note">—</li>}</ol></Card>
    <div className="flex flex-wrap gap-2"><Button variant="outline" className="h-11" onClick={() => go("audit")}>{en ? "Audit log" : "Nhật ký quản trị"}</Button><Button variant="outline" className="h-11" onClick={() => go("security")}>{en ? "Security" : "Bảo mật"}</Button></div>
  </>;
}
