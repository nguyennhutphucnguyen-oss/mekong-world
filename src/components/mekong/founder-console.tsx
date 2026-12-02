import { supabase } from "@/integrations/supabase/client";
import { TestCustomerTools } from "./test-customer-tools";
import { MemberIdentity } from "./identity-badge";
import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { sc } from "@/lib/mekong/share-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
 const uiCopy = useUiCopy();

  return <div className="fc-periods" role="tablist">{([1, 7, 30] as const).map(d => <button key={d} type="button" role="tab" aria-selected={days === d} className={`notif-tab${days === d ? " active" : ""}`} onClick={() => set(d)}>{d === 1 ? (en ? uiCopy.u_0048b6a408 : uiCopy.u_0048b6a408) : `${d} ${en ? uiCopy.u_8ccdd04078 : uiCopy.u_8ccdd04078}`}</button>)}</div>;
}
function Kpi({ label, value, pair, icon: I }: { label: string; value: number | string; pair?: Pair; icon: typeof Users }) {
 const uiCopy = useUiCopy();

  const c = kpiChange(pair);
  return <article className="fc-kpi"><I size={18} className="text-primary" /><strong>{typeof value === "number" ? value.toLocaleString(uiCopy.locale) : value}</strong><span>{label}</span>{c !== null && <em className={c >= 0 ? "up" : "down"}>{c >= 0 ? "▲" : "▼"} {Math.abs(c)}%</em>}</article>;
}
function State({ q, en }: { q: { isPending: boolean; isError: boolean; error: Error | null }; en: boolean }) {
 const uiCopy = useUiCopy();

  if (q.isPending) return <p aria-busy="true" className="muted-note">{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p>;
  if (q.isError) return <p role="alert" className="text-destructive">{q.error?.message === uiCopy.u_d95e2b1e13 ? (en ? uiCopy.u_d95e2b1e13 : uiCopy.u_d95e2b1e13) : (en ? uiCopy.u_47a02ef091 : uiCopy.u_47a02ef091)}</p>;
  return null;
}
const Card = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="fc-card"><h2>{title}</h2>{children}</section>;
const day = (d: string) => d.slice(8, 10) + "/" + d.slice(5, 7);

export function FounderConsole({ section, go }: { section: ConsoleSection; go: Go }) {
  const { language } = useMekong(), en = language === "en", [days, setDays] = useState<1 | 7 | 30>(7);
  if (section === "revenue") return <Revenue en={en} />;
  return <div className="fc">
    {section === "system" && <TestCustomerTools/>}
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
 const uiCopy = useUiCopy();

  const q = useAnalytics("overview", days), d = q.data;
  if (!d) return <State q={q} en={en} />;
  const k = (key: string) => d[key] as Pair;
  const kpis = [
    [en ? uiCopy.u_7ba1fd7d15 : uiCopy.u_7ba1fd7d15, "active", Users], [en ? uiCopy.u_b1386345cd : uiCopy.u_b1386345cd, "new_users", UserPlus], [en ? uiCopy.u_1803bb15a1 : uiCopy.u_1803bb15a1, "posts", MessageSquare],
    [en ? uiCopy.u_5d160d225d : uiCopy.u_5d160d225d, "reactions", Heart], [en ? uiCopy.u_f1737f2dc2 : uiCopy.u_f1737f2dc2, "comments", MessageCircle], [uiCopy.u_48431e7fc6, "checkins", MapPin],
    [en ? uiCopy.u_7edc5db8e0 : uiCopy.u_7edc5db8e0, "journeys", Sparkles], [en ? uiCopy.u_d8c7e58b99 : uiCopy.u_d8c7e58b99, "quotes", Inbox], [en ? uiCopy.u_962f16e79d : uiCopy.u_962f16e79d, "new_businesses", Building2],
  ] as const;
  const qs = d.queues as Any;
  const queues: [string, number, AdminModuleId][] = [
    [en ? uiCopy.u_f71fd7255d : uiCopy.u_f71fd7255d, qs.businesses, "businesses"], [en ? uiCopy.u_2bac8ed33b : uiCopy.u_2bac8ed33b, qs.moderation, "posts"],
    [en ? uiCopy.u_10b701db25 : uiCopy.u_10b701db25, qs.reports, "reports"], [en ? uiCopy.u_9577cde205 : uiCopy.u_9577cde205, qs.checkins, "security"], [en ? uiCopy.u_a94e699011 : uiCopy.u_a94e699011, qs.jobs, "system"],
  ];
  return <>
    <div className="fc-kpis">{kpis.map(([l, key, I]) => <Kpi key={key} label={l} value={k(key)[0]} pair={k(key)} icon={I} />)}</div>
    <Card title={en ? uiCopy.u_aaab4c4eda : uiCopy.u_aaab4c4eda}>
      <div className="h-52"><ResponsiveContainer width="100%" height="100%"><LineChart data={d.series}><XAxis dataKey="day" tickFormatter={day} fontSize={11} minTickGap={16} /><YAxis allowDecimals={false} fontSize={11} width={28} /><Tooltip labelFormatter={(v) => day(String(v))} /><Legend wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="active" name={en ? uiCopy.u_ad939f0450 : uiCopy.u_ad939f0450} stroke="var(--primary)" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="new" name={en ? uiCopy.u_c2649c2792 : uiCopy.u_c2649c2792} stroke="var(--gold-ink)" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div>
    </Card>
    <Card title={en ? uiCopy.u_4435fa8bc3 : uiCopy.u_4435fa8bc3}><ul className="fc-queue">{queues.map(([l, n, m]) => <li key={l}><button type="button" onClick={() => go(m)} className={n ? "" : "zero"}><span>{l}</span><strong>{n}</strong><ChevronRight size={16} /></button></li>)}</ul></Card>
  </>;
}

function UsersPanel({ days, en, go }: { days: 1 | 7 | 30; en: boolean; go: Go }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), q = useAnalytics("users", days), d = q.data;
  const [term, setTerm] = useState(""), [open, setOpen] = useState<string | null>(null);
  const search = useServerFn(searchFounderUsers);
  const found = useQuery({ queryKey: ["private", "founder-user-search", term], queryFn: () => search({ data: { q: term } }), enabled: term.trim().length >= 2, retry: false });
  if (!d) return <State q={q} en={en} />;
  const f = d.funnel as number[], steps = [en ? uiCopy.u_98fc715b8b : uiCopy.u_98fc715b8b, en ? uiCopy.u_681f71950a : uiCopy.u_681f71950a, en ? uiCopy.u_3e31e097a1 : uiCopy.u_3e31e097a1, en ? uiCopy.u_30759f964f : uiCopy.u_30759f964f];
  const rate = returningRate(d.active, d.returning), ranks = d.ranks as number[];
  return <>
    <Card title={en ? uiCopy.u_27496b5e5b : uiCopy.u_27496b5e5b}><ol className="fc-funnel">{steps.map((s, i) => <li key={s}><span>{s}</span><div><i style={{ width: `${f[0] ? Math.max(4, f[i]! / f[0] * 100) : 0}%` }} /></div><strong>{f[i]}</strong></li>)}</ol></Card>
    <div className="fc-kpis">
      <Kpi label={en ? uiCopy.u_ab668169df : uiCopy.u_ab668169df} value={rate === null ? "—" : `${rate}%`} icon={Percent} />
      <Kpi label={en ? uiCopy.u_b3971738be : uiCopy.u_b3971738be} value={d.new_in_period} icon={UserPlus} />
      <Kpi label={en ? uiCopy.u_8a09e03d20 : uiCopy.u_8a09e03d20} value={d.active - d.new_in_period} icon={Users} />
    </div>
    <Card title={en ? uiCopy.u_c6e770471b : uiCopy.u_c6e770471b}>
      {(d.countries as Any[]).length ? <div className="h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={(d.countries as Any[]).map(c => ({ ...c, label: c.country.length === 2 ? countryName(c.country, language) : c.country }))} layout="vertical" margin={{ left: 8 }}><XAxis type="number" allowDecimals={false} fontSize={11} /><YAxis type={"category"} dataKey="label" width={96} fontSize={11} /><Tooltip /><Bar dataKey="n" fill="var(--primary)" radius={4} name={en ? uiCopy.u_0f366f2fcc : uiCopy.u_0f366f2fcc} /></BarChart></ResponsiveContainer></div> : <p className="muted-note">{en ? uiCopy.u_34d6deda46 : uiCopy.u_34d6deda46}</p>}
    </Card>
    <Card title={en ? uiCopy.u_d3bf36a611 : uiCopy.u_d3bf36a611}><ul className="fc-ranks">{RANK_THEMES.map((r, i) => <li key={r.key}><RankEmblem index={i} size={28} en={en} /><span>{en ? r.en : r.vi}</span><strong>{ranks[i] ?? 0}</strong></li>)}</ul></Card>
    <Card title={en ? uiCopy.u_b67d284946 : uiCopy.u_b67d284946}>
      <div className="fc-table-wrap"><table className="fc-table"><thead><tr><th>{en ? uiCopy.u_cd264c4a8f : uiCopy.u_cd264c4a8f}</th><th>{en ? uiCopy.u_c9f6aa5bf0 : uiCopy.u_c9f6aa5bf0}</th><th>{en ? uiCopy.u_5d160d225d : uiCopy.u_5d160d225d}</th><th>{uiCopy.u_48431e7fc6}</th></tr></thead>
        <tbody>{(d.top as Any[]).map(t => <tr key={t.id}><td><button type="button" className="fc-link" onClick={() => setOpen(t.id)}><MemberIdentity name={t.username} userId={t.id}/></button></td><td>{t.posts}</td><td>{t.reactions}</td><td>{t.checkins}</td></tr>)}</tbody></table></div>
    </Card>
    <Card title={en ? uiCopy.u_bffdd0faf3 : uiCopy.u_bffdd0faf3}>
      <label className="fc-search"><Search size={16} /><span className="sr-only">{en ? uiCopy.u_bffdd0faf3 : uiCopy.u_bffdd0faf3}</span><Input value={term} onChange={e => setTerm(e.target.value)} placeholder={en ? uiCopy.u_a6af42d571 : uiCopy.u_a6af42d571} className="h-11" /></label>
      {found.data && <ul className="fc-results">{found.data.map(u => <li key={u.id}><button type="button" onClick={() => setOpen(u.id)}><MemberIdentity name={u.username} userId={u.id}/><small>@{u.handle}</small><ChevronRight size={16} /></button></li>)}{!found.data.length && <li className="muted-note">{en ? uiCopy.u_cb892c67e0 : uiCopy.u_cb892c67e0}</li>}</ul>}
    </Card>
    {open && <UserDetail id={open} en={en} go={go} onClose={() => setOpen(null)} />}
  </>;
}

const KIND: Record<string, [string, string]> = { post: [UI_COPY.en.u_1803bb15a1, UI_COPY.vi.u_1803bb15a1], comment: [UI_COPY.en.u_f1737f2dc2, UI_COPY.vi.u_f1737f2dc2], reaction: [UI_COPY.en.u_5d160d225d, UI_COPY.vi.u_5d160d225d], checkin: [UI_COPY.vi.u_48431e7fc6, UI_COPY.vi.u_48431e7fc6], quote: [UI_COPY.en.u_d8c7e58b99, UI_COPY.vi.u_d8c7e58b99], report: [UI_COPY.en.u_7013ca8bfd, UI_COPY.vi.u_7013ca8bfd] };
function UserDetail({ id, en, go, onClose }: { id: string; en: boolean; go: Go; onClose: () => void }) {
 const uiCopy = useUiCopy();

  const fn = useServerFn(getFounderUserDetail);
  // POST so each opening is recorded in the audit log.
  const q = useQuery({ queryKey: ["private", "founder-user-detail", id], queryFn: async () => JSON.parse((await fn({ data: { id } })).json) as Any, staleTime: 0, gcTime: 0, retry: false });
  const d = q.data;
  return <section className="fc-card fc-detail" aria-label={en ? uiCopy.u_30186bf21f : uiCopy.u_30186bf21f}>
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2"><h2 className="min-w-0"><MemberIdentity name={d?.profile?.username ?? "…"} userId={id}/></h2><Button variant="ghost" className="h-11" onClick={onClose}>{en ? uiCopy.u_d2b73ab2ad : uiCopy.u_d2b73ab2ad}</Button></div>
    {!d ? <State q={q} en={en} /> : <>
      <p className="muted-note">@{d.profile?.handle} · {d.profile?.country || "—"} · {d.pi ? uiCopy.u_6c74ac9f72 : (en ? uiCopy.u_7f3291ca40 : uiCopy.u_7f3291ca40)} · {d.suspended ? <strong className="text-destructive">{en ? uiCopy.u_772be3a48d : uiCopy.u_772be3a48d}</strong> : (en ? uiCopy.u_ad939f0450 : uiCopy.u_ad939f0450)}</p>
      <div className="fc-mini">{Object.entries(d.counts as Record<string, number>).map(([k, v]) => <span key={k}><strong>{v}</strong>{({ posts: en ? "posts" : "posts", comments: en ? "comments" : uiCopy.u_caacda7b9a, reactions: en ? uiCopy.u_695c0e2ab2 : uiCopy.u_695c0e2ab2, checkins: uiCopy.u_94c0fbc3a9, journeys: en ? "journeys" : uiCopy.u_b9f368d16f, quotes: en ? "quotes" : "quotes", reports: en ? "reports" : "reports" } as Record<string, string>)[k]}</span>)}</div>
      <ol className="fc-timeline">{(d.timeline as Any[]).slice(0, 30).map((t, i) => <li key={i}><span>{KIND[t.kind]?.[en ? 0 : 1] ?? t.kind}</span><small>{t.note}</small><time>{new Date(t.at).toLocaleDateString(uiCopy.locale)}</time></li>)}</ol>
      <Button variant="outline" className="h-11 mt-3" onClick={() => go("users")}>{en ? uiCopy.u_bcf040e185 : uiCopy.u_bcf040e185}</Button>
      <p className="muted-note mt-2">{en ? uiCopy.u_577194931b : uiCopy.u_577194931b}</p>
    </>}
  </section>;
}

function Content({ days, en, go }: { days: 1 | 7 | 30; en: boolean; go: Go }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), q = useAnalytics("content", days), d = q.data;
  const ids = (d?.top_posts ?? []).map((p: { id: string }) => p.id) as string[];
  const authors = useQuery({ queryKey: ["private", "top-post-author-ids", ids], enabled: !!ids.length, queryFn: async () => { const r = await supabase.from("posts").select("id,user_id").in("id", ids.slice(0,10)); return Object.fromEntries((r.data ?? []).map(p => [p.id,p.user_id])); } });
  if (!d) return <State q={q} en={en} />;
  const m = d.moderation as Any;
  return <>
    <div className="fc-kpis"><Kpi label={en ? uiCopy.u_1165d88205 : uiCopy.u_1165d88205} value={m.approved} icon={MessageSquare} /><Kpi label={en ? uiCopy.u_c5051bf796 : uiCopy.u_c5051bf796} value={m.rejected} icon={AlertTriangle} /><Kpi label={en ? uiCopy.u_3352b356a4 : uiCopy.u_3352b356a4} value={m.pending} icon={Inbox} /></div>
    <p className="muted-note">{en ? uiCopy.u_06e05ac4bb : uiCopy.u_06e05ac4bb}</p>
    <Card title={en ? uiCopy.u_1d8cca04ca : uiCopy.u_1d8cca04ca}><div className="h-44"><ResponsiveContainer width="100%" height="100%"><BarChart data={d.per_day}><XAxis dataKey="day" tickFormatter={day} fontSize={11} minTickGap={16} /><YAxis allowDecimals={false} width={28} fontSize={11} /><Tooltip labelFormatter={(v) => day(String(v))} /><Bar dataKey={"posts"} fill="var(--primary)" radius={3} name={en ? uiCopy.u_c9f6aa5bf0 : uiCopy.u_c9f6aa5bf0} /></BarChart></ResponsiveContainer></div></Card>
    <Card title={en ? uiCopy.u_7013ca8bfd : uiCopy.u_7013ca8bfd}><button type="button" className="fc-row" onClick={() => go("reports")}><span>{en ? uiCopy.u_e1108d2ce4 : uiCopy.u_e1108d2ce4}</span><strong>{d.reports}</strong><ChevronRight size={16} /></button></Card>
    <Card title={en ? uiCopy.u_01a7bca2d1 : uiCopy.u_01a7bca2d1}><ol className="fc-list">{(d.top_posts as Any[]).map(p => <li key={p.id}><span className="truncate">{p.body || "—"} <small>· <MemberIdentity name={p.username} userId={authors.data?.[p.id]}/></small></span><strong>{p.reactions}</strong></li>)}{!(d.top_posts as Any[]).length && <li className="muted-note">—</li>}</ol></Card>
    <Card title={en ? uiCopy.u_fa8f0f9ca6 : uiCopy.u_fa8f0f9ca6}><ol className="fc-list">{(d.top_countries as Any[]).map(c => <li key={c.country_code}><span>{countryName(c.country_code, language)}</span><strong>{c.n}</strong></li>)}{!(d.top_countries as Any[]).length && <li className="muted-note">—</li>}</ol></Card>
    <Card title={en ? uiCopy.u_c0038885b9 : uiCopy.u_c0038885b9}><ol className="fc-list">{(d.top_places as Any[]).map(c => <li key={c.name}><span className="truncate">{c.name}</span><strong>{c.n}</strong></li>)}{!(d.top_places as Any[]).length && <li className="muted-note">—</li>}</ol></Card>
  </>;
}

function Business({ en, go }: { en: boolean; go: Go }) {
 const uiCopy = useUiCopy();

  const q = useAnalytics("business", 30), d = q.data;
  if (!d) return <State q={q} en={en} />;
  const c = d.counts as Any;
  return <>
    <div className="fc-kpis"><Kpi label={en ? uiCopy.u_9555cd12fa : uiCopy.u_9555cd12fa} value={c.registered} icon={Building2} /><Kpi label={en ? uiCopy.u_3352b356a4 : uiCopy.u_3352b356a4} value={c.pending} icon={Inbox} /><Kpi label={en ? uiCopy.u_1165d88205 : uiCopy.u_1165d88205} value={c.approved} icon={Building2} /><Kpi label={en ? uiCopy.u_c5051bf796 : uiCopy.u_c5051bf796} value={c.rejected} icon={AlertTriangle} /></div>
    {c.pending > 0 && <Button className="h-11" onClick={() => go("businesses")}>{en ? uiCopy.u_3db9202799 : uiCopy.u_3db9202799}</Button>}
    <div className="fc-two">
      <Card title={en ? uiCopy.u_cfe63f5576 : uiCopy.u_cfe63f5576}><ol className="fc-list">{(d.by_category as Any[]).map(x => <li key={x.name}><span>{en ? x.name : x.name_vi}</span><strong>{x.n}</strong></li>)}</ol></Card>
      <Card title={en ? uiCopy.u_e616d785b1 : uiCopy.u_e616d785b1}><ol className="fc-list">{(d.by_city as Any[]).map(x => <li key={x.city}><span>{x.city}</span><strong>{x.n}</strong></li>)}</ol></Card>
    </div>
    <Card title={en ? uiCopy.u_672848e5b9 : uiCopy.u_672848e5b9}>
      <div className="fc-table-wrap"><table className="fc-table"><thead><tr><th>{en ? uiCopy.u_e826b62a7b : uiCopy.u_e826b62a7b}</th><th>{en ? uiCopy.u_06209dea62 : "Xem"}</th><th>{en ? uiCopy.u_982c95c3d7 : uiCopy.u_982c95c3d7}</th><th>{en ? uiCopy.u_a306970e8b : uiCopy.u_a306970e8b}</th><th>★</th><th>{en ? uiCopy.u_bc12edc22c : uiCopy.u_bc12edc22c}</th><th>{en ? uiCopy.u_51839e076b : uiCopy.u_51839e076b}</th></tr></thead>
        <tbody>{(d.rows as Any[]).map(r => <tr key={r.id}><td><Link to="/places/$id" params={{ id: r.id }} className="fc-link">{r.name}</Link><small className="block text-muted-foreground">{r.city} · {r.status}</small></td><td>{r.views}</td><td>{r.directions}</td><td>{r.saves}</td><td>{r.rating != null ? Number(r.rating).toFixed(1) : "—"}</td><td>{r.quotes}</td><td>{r.quotes ? `${Math.round(r.replied / r.quotes * 100)}%` : "—"}</td></tr>)}</tbody></table></div>
    </Card>
  </>;
}

function Travel({ en }: { en: boolean }) {
 const uiCopy = useUiCopy();

  const q = useAnalytics("travel", 30), d = q.data, qc = useQueryClient(), save = useServerFn(setFounderAiBudget);
  const [budget, setBudget] = useState<string | null>(null), [cost, setCost] = useState<string | null>(null);
  const m = useMutation({ mutationFn: (v: { budget: number | null; cost: number }) => save({ data: v }), onSuccess: () => qc.invalidateQueries({ queryKey: ["private", "founder-analytics"] }) });
  if (!d) return <State q={q} en={en} />;
  const st = d.settings as Any, b = budgetState(d.month_designs, Number(st.cost), st.budget == null ? null : Number(st.budget));
  const bv = budget ?? (st.budget == null ? "" : String(st.budget)), cv = cost ?? String(st.cost);
  return <>
    <div className="fc-kpis"><Kpi label={en ? uiCopy.u_bbd7dcf872 : uiCopy.u_bbd7dcf872} value={d.month_designs} icon={Sparkles} /><Kpi label={en ? uiCopy.u_a1f656c8e8 : uiCopy.u_a1f656c8e8} value={d.cache_entries} icon={Receipt} /><Kpi label={en ? uiCopy.u_8352fdd9ef : uiCopy.u_8352fdd9ef} value={b.spent} icon={Coins} /></div>
    <p className="muted-note">{en ? uiCopy.u_7bca5b6da5 : uiCopy.u_7bca5b6da5}</p>
    {b.warn && <p role="alert" className="fc-warn"><AlertTriangle size={16} />{en ? formatUi(uiCopy.u_bab8f588e9, [b.pct]) : formatUi(uiCopy.u_bab8f588e9, [b.pct])}</p>}
    <Card title={en ? uiCopy.u_823054e231 : uiCopy.u_823054e231}>
      <form className="fc-form" onSubmit={e => { e.preventDefault(); m.mutate({ budget: bv.trim() === "" ? null : Number(bv), cost: Number(cv) }); }}>
        <label>{en ? uiCopy.u_ccf00ffe2f : uiCopy.u_ccf00ffe2f}<Input type="number" min={0} step="0.01" inputMode="decimal" value={bv} onChange={e => setBudget(e.target.value)} className="h-11" /></label>
        <label>{en ? uiCopy.u_ef8ca346e1 : uiCopy.u_ef8ca346e1}<Input type="number" min={0} step="0.001" inputMode="decimal" value={cv} onChange={e => setCost(e.target.value)} className="h-11" required /></label>
        <Button type="submit" className="h-11" disabled={m.isPending}>{en ? uiCopy.u_a306970e8b : uiCopy.u_a306970e8b}</Button>
        {m.isError && <p role="alert" className="text-destructive">{en ? uiCopy.u_0fe9713c86 : uiCopy.u_0fe9713c86}</p>}
      </form>
    </Card>
    <Card title={en ? uiCopy.u_43bd9af23b : uiCopy.u_43bd9af23b}><div className="h-44"><ResponsiveContainer width="100%" height="100%"><BarChart data={d.per_day}><XAxis dataKey="day" tickFormatter={day} fontSize={11} minTickGap={16} /><YAxis allowDecimals={false} width={28} fontSize={11} /><Tooltip labelFormatter={(v) => day(String(v))} /><Bar dataKey="designs" fill="var(--primary)" radius={3} name={en ? uiCopy.u_93ecc15116 : uiCopy.u_93ecc15116} /></BarChart></ResponsiveContainer></div></Card>
    <Card title={en ? uiCopy.u_9014610731 : uiCopy.u_9014610731}><ol className="fc-list">{(d.routes as Any[]).map(r => <li key={r.origin + r.destination}><span>{r.origin} → {r.destination}</span><strong>{r.n}</strong></li>)}{!(d.routes as Any[]).length && <li className="muted-note">—</li>}</ol></Card>
  </>;
}

function Revenue({ en }: { en: boolean }) {
 const uiCopy = useUiCopy();

  const cards: [string, typeof Wallet][] = [[en ? uiCopy.u_525897d89e : uiCopy.u_525897d89e, Receipt], [en ? uiCopy.u_c826f816bd : uiCopy.u_c826f816bd, Coins], [en ? uiCopy.u_1081942402 : uiCopy.u_1081942402, Percent], [en ? uiCopy.u_d36949550b : uiCopy.u_d36949550b, Wallet]];
  return <div className="fc-kpis">{cards.map(([l, I]) => <article key={l} className="fc-kpi disabled"><I size={18} /><strong>—</strong><span>{l}</span><small>{en ? uiCopy.u_fb552bad28 : uiCopy.u_fb552bad28}</small></article>)}</div>;
}

function SystemPanel({ en, go }: { en: boolean; go: Go }) {
 const uiCopy = useUiCopy();

  const q = useAnalytics("system", 30), d = q.data;
  if (!d) return <State q={q} en={en} />;
  const t = (v: string | null) => v ? new Date(v).toLocaleString(uiCopy.locale) : (en ? uiCopy.u_d92dce5edf : uiCopy.u_d92dce5edf);
  const ok = (bad: boolean) => <span className={`biz-chip ${bad ? "rejected" : "verified"}`}>{bad ? (en ? uiCopy.u_d290780737 : uiCopy.u_d290780737) : "OK"}</span>;
  return <>
    <Card title={en ? uiCopy.u_71d1001ea0 : uiCopy.u_71d1001ea0}><ul className="fc-list">
      <li role="note" className="font-bold text-destructive">{sc(en, "s_fe6cda4c")}</li>
      <li role="note" className="font-bold text-destructive">{sc(en, "s_a29494aa")}</li>
      <li><span>{en ? uiCopy.u_4a3b50cba9 : uiCopy.u_4a3b50cba9}<small className="block">{t(d.rates?.checked_at)}</small></span>{ok(!!(d.rates?.fiat_error || d.rates?.pi_error))}</li>
      <li><span>{en ? uiCopy.u_a517b7a201 : uiCopy.u_a517b7a201}<small className="block">{t(d.weather?.checked_at)}</small></span>{ok(Number(d.weather?.errors) > 0)}</li>
      <li><span>{en ? uiCopy.u_10a284791f : uiCopy.u_10a284791f}<small className="block">{t(d.knowledge?.checked_at)}</small></span>{ok(false)}</li>
      <li><span>{en ? uiCopy.u_16342693f6 : uiCopy.u_16342693f6}<small className="block">{d.rollup ?? (en ? uiCopy.u_178bd01112 : uiCopy.u_178bd01112)}</small></span></li>
    </ul></Card>
    <Card title={en ? uiCopy.u_d3de85dada : uiCopy.u_d3de85dada}><p className="muted-note">{en ? uiCopy.u_13d712429e : uiCopy.u_13d712429e}</p></Card>
    <Card title={en ? uiCopy.u_7cfa7d5567 : uiCopy.u_7cfa7d5567}><ol className="fc-list">{(d.security as Any[]).map((s, i) => <li key={i}><span>{s.action}</span><small>{t(s.created_at)}</small></li>)}{!(d.security as Any[]).length && <li className="muted-note">—</li>}</ol></Card>
    <div className="flex flex-wrap gap-2"><Button variant="outline" className="h-11" onClick={() => go("audit")}>{en ? uiCopy.u_24196d83c3 : uiCopy.u_24196d83c3}</Button><Button variant="outline" className="h-11" onClick={() => go("security")}>{en ? uiCopy.u_f81dde5563 : uiCopy.u_f81dde5563}</Button></div>
  </>;
}
