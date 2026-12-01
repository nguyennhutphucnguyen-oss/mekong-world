import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { AlertTriangle } from "lucide-react";
import { getPiRevenue } from "@/lib/mekong/pi-payments.functions";
import { PI_STALE_MS } from "@/lib/mekong/pricing";
import { PI_COPY, REVENUE_COPY as COPY } from "@/lib/mekong/merchant-copy";
import { useMekong } from "./context";
import { RateRefreshSetting } from "./business-payments";

/** Owner-only Revenue & Pi panel: chart, feed status, usage and anomaly/stale alerts. */
export function AdminPiRevenue() {
  const { language } = useMekong(), c = COPY[language], pc = PI_COPY[language], get = useServerFn(getPiRevenue), [range, setRange] = useState<1 | 7>(1);
  const q = useQuery({ queryKey: ["private", "pi-revenue"], queryFn: () => get(), refetchInterval: 60000, retry: false });
  if (q.isPending) return <p className="muted-note" aria-busy="true">…</p>;
  if (q.isError) return <p role="alert">{c.error}</p>;
  const d = q.data, since = Date.now() - range * 86400000, locale = language === "vi" ? "vi-VN" : "en-US";
  const points = d.samples.filter(s => s.status === "accepted" && s.price_usd !== null && Date.parse(s.fetched_at) >= since).map(s => ({ t: new Date(s.fetched_at).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }), usd: s.price_usd }));
  const stale = !d.cache.pi_at || Date.now() - Date.parse(d.cache.pi_at) > PI_STALE_MS;
  const alerts = [!d.configured && c.keyMissing, d.configured && stale && c.stale, d.cache.pi_status === "held" && c.held, d.cache.pi_status === "error" && `${c.error}: ${d.cache.pi_error}`, !d.paymentsEnabled && c.payOff].filter((a): a is string => !!a);
  return <section className="grid gap-4 mb-6">
    <div className="biz-card"><RateRefreshSetting /></div>
    {alerts.map(a => <p key={a} role="alert" className="biz-card flex items-center gap-2 text-sm"><AlertTriangle size={16} className="text-destructive shrink-0" />{a}</p>)}
    <div className="biz-card"><div className="mb-3 flex items-center justify-between gap-2"><h2 className="font-semibold">{c.title}</h2>
      <div className="flex gap-2" role="tablist">{([1, 7] as const).map(r => <button key={r} type="button" role="tab" aria-selected={range === r} className={`notif-tab${range === r ? " active" : ""}`} onClick={() => setRange(r)}>{r === 1 ? c.h24 : c.d7}</button>)}</div></div>
      {d.configured && points.length > 1 ? <div className="h-44"><ResponsiveContainer width="100%" height="100%"><LineChart data={points}><XAxis dataKey="t" fontSize={11} minTickGap={24} /><YAxis fontSize={11} width={56} domain={["auto", "auto"]} /><Tooltip /><Line type="monotone" dataKey="usd" stroke="var(--primary)" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div>
        : <p className="muted-note">{d.configured ? pc.updating : pc.notConfigured}</p>}
    </div>
    <dl className="mc-kpis">
      <article><dt className="text-xs">{c.status}</dt><dd><strong>{d.cache.pi_status}</strong></dd></article>
      <article><dt className="text-xs">{c.last}</dt><dd><strong>{d.cache.pi_checked_at ? new Date(d.cache.pi_checked_at).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }) : "—"}</strong></dd></article>
      <article><dt className="text-xs">{c.calls}</dt><dd><strong>{d.cache.pi_api_calls}</strong></dd></article>
      <article><dt className="text-xs">{c.payments} · {c.completed}</dt><dd><strong>{d.totals.completed}</strong> · {d.totals.pi.toFixed(2)} π</dd></article>
      <article><dt className="text-xs">{c.tips}</dt><dd><strong>{d.totals.tips}</strong></dd></article>
    </dl>
  </section>;
}
