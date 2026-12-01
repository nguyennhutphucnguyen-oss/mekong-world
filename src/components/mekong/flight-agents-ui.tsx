import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Plane, Send, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { countryName, COUNTRY_CODES } from "@/lib/mekong/countries";
import type { z } from "zod";
import { FLIGHT_AGENT_CATEGORY, WORLDWIDE, type quoteReplySchema } from "@/lib/mekong/flight-agents";
import { getAgentProfile, getAgentQuoteInbox, getMyFlightQuotes, getRouteAgents, replyFlightQuote, requestFlightQuote, respondFlightQuote, saveAgentProfile } from "@/lib/mekong/flight-agents.functions";
import { formatPi } from "@/lib/mekong/money";
import { useMekong } from "./context";
import { Money } from "./money";
import { PiSignInButton } from "./pi-signin";

type Trip = { origin: string; destination: string; start_date: string; end_date: string; travelers: number; option: string };
const STATUS: Record<string, [string, string]> = { requested: ["Requested", "Đã gửi yêu cầu"], quoted: ["Quoted", "Đã báo giá"], accepted: ["Accepted", "Đã chấp nhận"], declined: ["Declined", "Đã từ chối"], expired: ["Expired", "Hết hạn"] };
/** TODO(pi-payments): when Pi Payments is enabled, start Pi.createPayment for an accepted quote here (server-approved amount = quote_pi). */
export const PI_PAYMENTS_ENABLED = false;

/** Smart Journey › Di chuyển: approved Pi-accepting agents for this route and an in-app quote request. */
export function RouteAgents({ trip }: { trip: Trip }) {
  const { user, language } = useMekong(), en = language === "en", get = useServerFn(getRouteAgents), send = useServerFn(requestFlightQuote), client = useQueryClient();
  const q = useQuery({ queryKey: ["route-agents", trip.origin, trip.destination], queryFn: () => get({ data: { origin: trip.origin, destination: trip.destination } }), staleTime: 300000 });
  const [sent, setSent] = useState<string[]>([]);
  const m = useMutation({ mutationFn: (agent: string) => send({ data: { agent, ...trip } }), onSuccess: (_r, agent) => { setSent(s => [...s, agent]); toast.success(en ? "Quote requested. You'll see the reply in My Trip." : "Đã gửi yêu cầu. Báo giá sẽ hiện trong Chuyến đi của tôi."); void client.invalidateQueries({ queryKey: ["private", "flight-quotes"] }); }, onError: e => toast.error(e.message) });
  const agents = q.data?.agents ?? [];
  return <section className="grid gap-3" aria-label={en ? "Book with Pi-accepting agents" : "Đặt vé với đại lý nhận Pi"}>
    <h3 className="text-lg font-bold">{en ? "Book with agents that accept Pi" : "Đặt vé với đại lý nhận Pi"}</h3>
    {q.isPending ? <p aria-busy="true" className="text-sm text-muted-foreground">{en ? "Loading…" : "Đang tải…"}</p> : !agents.length ? <div className="rounded-2xl border p-4 text-sm"><p>{en ? "No Pi-accepting agent serves this route yet." : "Chưa có đại lý nhận Pi cho tuyến này."}</p><Link className="mt-2 inline-block font-semibold text-primary" to="/connect" search={{ category: FLIGHT_AGENT_CATEGORY }}>{en ? "Are you a ticket agent? Register your business" : "Bạn là đại lý vé? Đăng ký doanh nghiệp"}</Link></div>
      : agents.map(a => <article key={a.place_id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border bg-card p-3">
        {a.cover_url ? <img src={a.cover_url} alt={a.name} className="size-16 rounded-xl object-cover" loading="lazy" /> : <span className="grid size-16 place-items-center rounded-xl bg-muted"><Plane /></span>}
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Link to="/places/$id" params={{ id: a.place_id }} className="font-semibold">{a.name}</Link><span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground"><BadgeCheck size={12} />{en ? "Accepts Pi" : "Nhận Pi"}</span></div>
          <p className="text-sm text-muted-foreground">{a.rating !== null && a.rating_count > 0 ? <><Star size={13} className="inline" /> {a.rating.toFixed(1)} ({a.rating_count}) · </> : null}{a.airlines.slice(0, 4).join(", ")}</p>
          {user ? <Button size="sm" className="mt-2" disabled={m.isPending || sent.includes(a.place_id)} onClick={() => m.mutate(a.place_id)}><Send />{sent.includes(a.place_id) ? (en ? "Requested" : "Đã gửi") : en ? "Request a quote" : "Yêu cầu báo giá"}</Button> : <div className="mt-2"><PiSignInButton /></div>}</div>
      </article>)}
  </section>;
}

/** My Trip: the customer's quote requests, replies and accept/decline. */
export function MyFlightQuotes() {
  const { user, language, preferredLanguage } = useMekong(), en = language === "en", get = useServerFn(getMyFlightQuotes), respond = useServerFn(respondFlightQuote), client = useQueryClient();
  const q = useQuery({ queryKey: ["private", "flight-quotes", user?.id], queryFn: () => get(), enabled: !!user, refetchInterval: 120000 });
  const m = useMutation({ mutationFn: (v: { id: string; accept: boolean }) => respond({ data: v }), onSuccess: () => client.invalidateQueries({ queryKey: ["private", "flight-quotes"] }), onError: e => toast.error(e.message) });
  if (!q.data?.length) return null;
  return <section className="my-6 grid gap-3" aria-label={en ? "Flight quotes" : "Báo giá vé máy bay"}><h2 className="text-xl font-bold">{en ? "Flight quotes" : "Báo giá vé máy bay"}</h2>
    {q.data.map(r => <article key={r.id} className="rounded-2xl border bg-card p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-base">{r.places?.name ?? ""}</strong><span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">{STATUS[r.status]?.[en ? 0 : 1] ?? r.status}</span></div>
      <p className="text-muted-foreground">{countryName(r.origin, preferredLanguage)} → {countryName(r.destination, preferredLanguage)} · {r.start_date} – {r.end_date} · {r.travelers} {en ? "travelers" : "người"}</p>
      {r.quote_pi !== null && <p className="mt-2 text-base font-bold">{formatPi(Number(r.quote_pi), preferredLanguage === "vi" ? "vi-VN" : "en-US")}{r.quote_fiat !== null && r.quote_fiat_currency && <span className="font-normal"> · <Money amount={Number(r.quote_fiat)} currency={r.quote_fiat_currency} /></span>}</p>}
      {r.valid_until && <p className="text-muted-foreground">{en ? "Valid until" : "Hiệu lực đến"} {new Date(r.valid_until).toLocaleString(preferredLanguage)}</p>}
      {r.agent_note && <p className="mt-1">{r.agent_note}</p>}
      {r.status === "quoted" && <div className="mt-3 flex gap-2"><Button size="sm" disabled={m.isPending} onClick={() => m.mutate({ id: r.id, accept: true })}>{en ? "Accept" : "Chấp nhận"}</Button><Button size="sm" variant="outline" disabled={m.isPending} onClick={() => m.mutate({ id: r.id, accept: false })}>{en ? "Decline" : "Từ chối"}</Button></div>}
      {r.status === "accepted" && !PI_PAYMENTS_ENABLED && <p className="mt-3 rounded-xl bg-muted p-3">{en ? "Paying with Pi opens when the app enables Pi Payments." : "Thanh toán bằng Pi sẽ mở khi app bật Pi Payments."}</p>}
    </article>)}
  </section>;
}

/** Owner management: routes, airlines and "accepts Pi" for a flight-agent business. */
export function AgentProfileEditor({ placeId }: { placeId: string }) {
  const { language, preferredLanguage } = useMekong(), en = language === "en", get = useServerFn(getAgentProfile), save = useServerFn(saveAgentProfile);
  const q = useQuery({ queryKey: ["private", "agent-profile", placeId], queryFn: () => get({ data: { place_id: placeId } }) });
  if (q.isPending) return <p aria-busy="true">{en ? "Loading…" : "Đang tải…"}</p>;
  return <AgentProfileForm key={placeId} placeId={placeId} initial={q.data ?? null} en={en} lang={preferredLanguage} save={v => save({ data: v })} />;
}
function AgentProfileForm({ placeId, initial, en, lang, save }: { placeId: string; initial: { departure_countries: string[]; destinations: string[]; airlines: string[]; accepts_pi: boolean } | null; en: boolean; lang: string; save: (v: { place_id: string; departure_countries: string[]; destinations: string[]; airlines: string[]; accepts_pi: boolean }) => Promise<unknown> }) {
  const [deps, setDeps] = useState<string[]>(initial?.departure_countries ?? []), [dests, setDests] = useState<string[]>(initial?.destinations ?? [WORLDWIDE]);
  const [airlines, setAirlines] = useState((initial?.airlines ?? []).join(", ")), [pi, setPi] = useState(initial?.accepts_pi ?? false), [busy, setBusy] = useState(false);
  const picker = (value: string[], set: (v: string[]) => void, label: string, worldwide: boolean) => <label className="field">{label}
    <select multiple className="field-select h-40" aria-label={label} value={value} onChange={e => set([...e.target.selectedOptions].map(o => o.value))}>{worldwide && <option value={WORLDWIDE}>{en ? "Worldwide" : "Toàn thế giới"}</option>}{COUNTRY_CODES.map(c => <option key={c} value={c}>{countryName(c, lang)}</option>)}</select>
    <small className="text-muted-foreground">{value.length ? value.map(c => c === WORLDWIDE ? (en ? "Worldwide" : "Toàn thế giới") : countryName(c, lang)).join(", ") : en ? "None selected" : "Chưa chọn"}</small></label>;
  async function submit() {
    const list = airlines.split(",").map(s => s.trim()).filter(Boolean).slice(0, 10);
    setBusy(true); try { await save({ place_id: placeId, departure_countries: deps, destinations: dests.includes(WORLDWIDE) ? [WORLDWIDE] : dests, airlines: list, accepts_pi: pi }); toast.success(en ? "Agent details saved" : "Đã lưu thông tin đại lý"); } catch (e) { toast.error(e instanceof Error ? e.message : "Error"); } finally { setBusy(false); }
  }
  return <section className="connect-section grid gap-4"><h2>{en ? "Flight agent details" : "Thông tin đại lý vé"}</h2>
    {picker(deps, setDeps, en ? "Departure countries served" : "Quốc gia khởi hành phục vụ", false)}
    {picker(dests, setDests, en ? "Destinations served" : "Điểm đến phục vụ", true)}
    <label className="field">{en ? "Airlines sold (comma separated, max 10)" : "Hãng bay bán vé (cách nhau bằng dấu phẩy, tối đa 10)"}<Input value={airlines} maxLength={600} onChange={e => setAirlines(e.target.value)} /></label>
    <label className="flex min-h-11 items-center gap-3"><Checkbox checked={pi} onCheckedChange={v => setPi(v === true)} />{en ? "We accept Pi (required to appear in Smart Journey)" : "Chúng tôi nhận Pi (bắt buộc để hiện trong Smart Journey)"}</label>
    <Button type="button" disabled={busy || !deps.length || !dests.length} onClick={() => void submit()}>{en ? "Save" : "Lưu"}</Button></section>;
}

/** Owner management: quote request inbox, reply with a price in π, validity and note. */
export function AgentQuoteInbox({ placeId }: { placeId: string }) {
  const { language, preferredLanguage } = useMekong(), en = language === "en", get = useServerFn(getAgentQuoteInbox), reply = useServerFn(replyFlightQuote), client = useQueryClient();
  const q = useQuery({ queryKey: ["private", "agent-inbox", placeId], queryFn: () => get({ data: { place_id: placeId } }), refetchInterval: 120000 });
  const m = useMutation({ mutationFn: (v: z.infer<typeof quoteReplySchema>) => reply({ data: v }), onSuccess: () => { toast.success(en ? "Quote sent" : "Đã gửi báo giá"); void client.invalidateQueries({ queryKey: ["private", "agent-inbox", placeId] }); }, onError: e => toast.error(e.message) });
  if (q.isPending) return <p aria-busy="true">{en ? "Loading…" : "Đang tải…"}</p>;
  if (!q.data?.length) return <p className="muted-note py-6">{en ? "No quote requests yet." : "Chưa có yêu cầu báo giá."}</p>;
  return <section className="grid gap-3"><h2 className="section-title">{en ? "Quote requests" : "Yêu cầu báo giá"}</h2>{q.data.map(r => <article key={r.id} className="rounded-2xl border bg-card p-4 text-sm">
    <div className="flex flex-wrap justify-between gap-2"><strong>{countryName(r.origin, preferredLanguage)} → {countryName(r.destination, preferredLanguage)}</strong><span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">{STATUS[r.status]?.[en ? 0 : 1] ?? r.status}</span></div>
    <p className="text-muted-foreground">{r.start_date} – {r.end_date} · {r.travelers} {en ? "travelers" : "người"}</p>{r.flight_option && <p>{r.flight_option}</p>}
    {(r.status === "requested" || r.status === "quoted") && <form className="mt-3 grid gap-2" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); const fiat = Number(f.get("fiat")); m.mutate({ id: r.id, pi: Number(f.get("pi")), fiat: fiat > 0 ? fiat : null, currency: fiat > 0 ? String(f.get("currency") || "USD").toUpperCase() : null, valid_until: new Date(String(f.get("valid"))).toISOString(), note: String(f.get("note") ?? "") }); }}>
      <div className="grid grid-cols-2 gap-2"><label className="field">{en ? "Price (π)" : "Giá (π)"}<Input name="pi" type="number" step="0.01" min="0.01" required defaultValue={r.quote_pi ?? ""} /></label><label className="field">{en ? "Valid until" : "Hiệu lực đến"}<Input name="valid" type="datetime-local" required /></label></div>
      <div className="grid grid-cols-2 gap-2"><label className="field">{en ? "Fiat reference (optional)" : "Tham khảo tiền pháp định (tuỳ chọn)"}<Input name="fiat" type="number" step="1" min="0" defaultValue={r.quote_fiat ?? ""} /></label><label className="field">{en ? "Currency" : "Tiền tệ"}<Input name="currency" maxLength={3} defaultValue={r.quote_fiat_currency ?? "VND"} /></label></div>
      <label className="field">{en ? "Note" : "Ghi chú"}<Textarea name="note" maxLength={500} defaultValue={r.agent_note ?? ""} /></label>
      <Button disabled={m.isPending}>{en ? "Send quote" : "Gửi báo giá"}</Button></form>}
  </article>)}</section>;
}
