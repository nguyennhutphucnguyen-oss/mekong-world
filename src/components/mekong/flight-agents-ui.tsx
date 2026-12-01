import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
const STATUS: Record<string, [string, string]> = { requested: [UI_COPY.en.u_a60d2c277a, UI_COPY.vi.u_a60d2c277a], quoted: [UI_COPY.en.u_d18441d60d, UI_COPY.vi.u_d18441d60d], accepted: [UI_COPY.en.u_8d27469076, UI_COPY.vi.u_8d27469076], declined: [UI_COPY.en.u_b148008cb7, UI_COPY.vi.u_b148008cb7], expired: [UI_COPY.en.u_2fec540596, UI_COPY.vi.u_2fec540596] };
/** TODO(pi-payments): when Pi Payments is enabled, start Pi.createPayment for an accepted quote here (server-approved amount = quote_pi). */
export const PI_PAYMENTS_ENABLED = false;

/** Smart Journey › Di chuyển: approved Pi-accepting agents for this route and an in-app quote request. */
export function RouteAgents({ trip }: { trip: Trip }) {
 const uiCopy = useUiCopy();

  const { user, language } = useMekong(), en = language === "en", get = useServerFn(getRouteAgents), send = useServerFn(requestFlightQuote), client = useQueryClient();
  const q = useQuery({ queryKey: ["route-agents", trip.origin, trip.destination], queryFn: () => get({ data: { origin: trip.origin, destination: trip.destination } }), staleTime: 300000 });
  const [sent, setSent] = useState<string[]>([]);
  const m = useMutation({ mutationFn: (agent: string) => send({ data: { agent, ...trip } }), onSuccess: (_r, agent) => { setSent(s => [...s, agent]); toast.success(en ? uiCopy.u_b80fcb85f5 : uiCopy.u_b80fcb85f5); void client.invalidateQueries({ queryKey: ["private", "flight-quotes"] }); }, onError: e => toast.error(e.message) });
  const agents = q.data?.agents ?? [];
  return <section className="grid gap-3" aria-label={en ? uiCopy.u_6d36742973 : uiCopy.u_6d36742973}>
    <h3 className="text-lg font-bold">{en ? uiCopy.u_6d36742973 : uiCopy.u_6d36742973}</h3>
    {q.isPending ? <p aria-busy="true" className="text-sm text-muted-foreground">{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p> : !agents.length ? <div className="rounded-2xl border p-4 text-sm"><p>{en ? uiCopy.u_4b44f32fd3 : uiCopy.u_4b44f32fd3}</p><Link className="mt-2 inline-block font-semibold text-primary" to="/connect" search={{ category: FLIGHT_AGENT_CATEGORY }}>{en ? uiCopy.u_f683e0dfae : uiCopy.u_f683e0dfae}</Link></div>
      : agents.map(a => <article key={a.place_id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border bg-card p-3">
        {a.cover_url ? <img src={a.cover_url} alt={a.name} className="size-16 rounded-xl object-cover" loading="lazy" /> : <span className="grid size-16 place-items-center rounded-xl bg-muted"><Plane /></span>}
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Link to="/places/$id" params={{ id: a.place_id }} className="font-semibold">{a.name}</Link><span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground"><BadgeCheck size={12} />{en ? uiCopy.u_7dd332fac7 : uiCopy.u_7dd332fac7}</span></div>
          <p className="text-sm text-muted-foreground">{a.rating !== null && a.rating_count > 0 ? <><Star size={13} className="inline" /> {a.rating.toFixed(1)} ({a.rating_count}) · </> : null}{a.airlines.slice(0, 4).join(", ")}</p>
          {user ? <Button size="sm" className="mt-2" disabled={m.isPending || sent.includes(a.place_id)} onClick={() => m.mutate(a.place_id)}><Send />{sent.includes(a.place_id) ? (en ? uiCopy.u_5fab02a4e0 : uiCopy.u_5fab02a4e0) : en ? uiCopy.u_d8c7e58b99 : uiCopy.u_d8c7e58b99}</Button> : <div className="mt-2"><PiSignInButton /></div>}</div>
      </article>)}
  </section>;
}

/** My Trip: the customer's quote requests, replies and accept/decline. */
export function MyFlightQuotes() {
 const uiCopy = useUiCopy();

  const { user, language, preferredLanguage } = useMekong(), en = language === "en", get = useServerFn(getMyFlightQuotes), respond = useServerFn(respondFlightQuote), client = useQueryClient();
  const q = useQuery({ queryKey: ["private", "flight-quotes", user?.id], queryFn: () => get(), enabled: !!user, refetchInterval: 120000 });
  const m = useMutation({ mutationFn: (v: { id: string; accept: boolean }) => respond({ data: v }), onSuccess: () => client.invalidateQueries({ queryKey: ["private", "flight-quotes"] }), onError: e => toast.error(e.message) });
  if (!q.data?.length) return null;
  return <section className="my-6 grid gap-3" aria-label={en ? uiCopy.u_e78205863f : uiCopy.u_e78205863f}><h2 className="text-xl font-bold">{en ? uiCopy.u_e78205863f : uiCopy.u_e78205863f}</h2>
    {q.data.map(r => <article key={r.id} className="rounded-2xl border bg-card p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-base">{r.places?.name ?? ""}</strong><span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">{STATUS[r.status]?.[en ? 0 : 1] ?? r.status}</span></div>
      <p className="text-muted-foreground">{countryName(r.origin, preferredLanguage)} → {countryName(r.destination, preferredLanguage)} · {r.start_date} – {r.end_date} · {r.travelers} {en ? uiCopy.u_0021a30f3e : uiCopy.u_0021a30f3e}</p>
      {r.quote_pi !== null && <p className="mt-2 text-base font-bold">{formatPi(Number(r.quote_pi), preferredLanguage === "vi" ? "vi-VN" : "en-US")}{r.quote_fiat !== null && r.quote_fiat_currency && <span className="font-normal"> · <Money amount={Number(r.quote_fiat)} currency={r.quote_fiat_currency} /></span>}</p>}
      {r.valid_until && <p className="text-muted-foreground">{en ? uiCopy.u_6dab003892 : uiCopy.u_6dab003892} {new Date(r.valid_until).toLocaleString(uiCopy.locale)}</p>}
      {r.agent_note && <p className="mt-1">{r.agent_note}</p>}
      {r.status === "quoted" && <div className="mt-3 flex gap-2"><Button size="sm" disabled={m.isPending} onClick={() => m.mutate({ id: r.id, accept: true })}>{en ? uiCopy.u_ca41be9306 : uiCopy.u_ca41be9306}</Button><Button size="sm" variant="outline" disabled={m.isPending} onClick={() => m.mutate({ id: r.id, accept: false })}>{en ? uiCopy.u_63bbfd75f6 : uiCopy.u_63bbfd75f6}</Button></div>}
      {r.status === "accepted" && !PI_PAYMENTS_ENABLED && <p className="mt-3 rounded-xl bg-muted p-3">{en ? uiCopy.u_1f900dc60c : uiCopy.u_1f900dc60c}</p>}
    </article>)}
  </section>;
}

/** Owner management: routes, airlines and "accepts Pi" for a flight-agent business. */
export function AgentProfileEditor({ placeId }: { placeId: string }) {
 const uiCopy = useUiCopy();

  const { language, preferredLanguage } = useMekong(), en = language === "en", get = useServerFn(getAgentProfile), save = useServerFn(saveAgentProfile);
  const q = useQuery({ queryKey: ["private", "agent-profile", placeId], queryFn: () => get({ data: { place_id: placeId } }) });
  if (q.isPending) return <p aria-busy="true">{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p>;
  return <AgentProfileForm key={placeId} placeId={placeId} initial={q.data ?? null} en={en} lang={preferredLanguage} save={v => save({ data: v })} />;
}
function AgentProfileForm({ placeId, initial, en, lang, save }: { placeId: string; initial: { departure_countries: string[]; destinations: string[]; airlines: string[]; accepts_pi: boolean } | null; en: boolean; lang: string; save: (v: { place_id: string; departure_countries: string[]; destinations: string[]; airlines: string[]; accepts_pi: boolean }) => Promise<unknown> }) {
 const uiCopy = useUiCopy();

  const [deps, setDeps] = useState<string[]>(initial?.departure_countries ?? []), [dests, setDests] = useState<string[]>(initial?.destinations ?? [WORLDWIDE]);
  const [airlines, setAirlines] = useState((initial?.airlines ?? []).join(", ")), [pi, setPi] = useState(initial?.accepts_pi ?? false), [busy, setBusy] = useState(false);
  const picker = (value: string[], set: (v: string[]) => void, label: string, worldwide: boolean) => <label className="field">{label}
    <select multiple className="field-select h-40" aria-label={label} value={value} onChange={e => set([...e.target.selectedOptions].map(o => o.value))}>{worldwide && <option value={WORLDWIDE}>{en ? uiCopy.u_a2e81bfbd9 : uiCopy.u_a2e81bfbd9}</option>}{COUNTRY_CODES.map(c => <option key={c} value={c}>{countryName(c, lang)}</option>)}</select>
    <small className="text-muted-foreground">{value.length ? value.map(c => c === WORLDWIDE ? (en ? uiCopy.u_a2e81bfbd9 : uiCopy.u_a2e81bfbd9) : countryName(c, lang)).join(", ") : en ? uiCopy.u_4c682abcd2 : uiCopy.u_4c682abcd2}</small></label>;
  async function submit() {
    const list = airlines.split(",").map(s => s.trim()).filter(Boolean).slice(0, 10);
    setBusy(true); try { await save({ place_id: placeId, departure_countries: deps, destinations: dests.includes(WORLDWIDE) ? [WORLDWIDE] : dests, airlines: list, accepts_pi: pi }); toast.success(en ? uiCopy.u_a625080c13 : uiCopy.u_a625080c13); } catch (e) { toast.error(e instanceof Error ? e.message : uiCopy.u_d290780737); } finally { setBusy(false); }
  }
  return <section className="connect-section grid gap-4"><h2>{en ? uiCopy.u_555ba1c3c3 : uiCopy.u_555ba1c3c3}</h2>
    {picker(deps, setDeps, en ? uiCopy.u_d961e91a37 : uiCopy.u_d961e91a37, false)}
    {picker(dests, setDests, en ? uiCopy.u_a990abe428 : uiCopy.u_a990abe428, true)}
    <label className="field">{en ? uiCopy.u_fa092936e1 : uiCopy.u_fa092936e1}<Input value={airlines} maxLength={600} onChange={e => setAirlines(e.target.value)} /></label>
    <label className="flex min-h-11 items-center gap-3"><Checkbox checked={pi} onCheckedChange={v => setPi(v === true)} />{en ? uiCopy.u_bda951feb3 : uiCopy.u_bda951feb3}</label>
    <Button type="button" disabled={busy || !deps.length || !dests.length} onClick={() => void submit()}>{en ? uiCopy.u_a306970e8b : uiCopy.u_a306970e8b}</Button></section>;
}

/** Owner management: quote request inbox, reply with a price in π, validity and note. */
export function AgentQuoteInbox({ placeId }: { placeId: string }) {
 const uiCopy = useUiCopy();

  const { language, preferredLanguage } = useMekong(), en = language === "en", get = useServerFn(getAgentQuoteInbox), reply = useServerFn(replyFlightQuote), client = useQueryClient();
  const q = useQuery({ queryKey: ["private", "agent-inbox", placeId], queryFn: () => get({ data: { place_id: placeId } }), refetchInterval: 120000 });
  const m = useMutation({ mutationFn: (v: z.infer<typeof quoteReplySchema>) => reply({ data: v }), onSuccess: () => { toast.success(en ? uiCopy.u_f2e500db6a : uiCopy.u_f2e500db6a); void client.invalidateQueries({ queryKey: ["private", "agent-inbox", placeId] }); }, onError: e => toast.error(e.message) });
  if (q.isPending) return <p aria-busy="true">{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p>;
  if (!q.data?.length) return <p className="muted-note py-6">{en ? uiCopy.u_f254f0e422 : uiCopy.u_f254f0e422}</p>;
  return <section className="grid gap-3"><h2 className="section-title">{en ? uiCopy.u_d8c7e58b99 : uiCopy.u_d8c7e58b99}</h2>{q.data.map(r => <article key={r.id} className="rounded-2xl border bg-card p-4 text-sm">
    <div className="flex flex-wrap justify-between gap-2"><strong>{countryName(r.origin, preferredLanguage)} → {countryName(r.destination, preferredLanguage)}</strong><span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">{STATUS[r.status]?.[en ? 0 : 1] ?? r.status}</span></div>
    <p className="text-muted-foreground">{r.start_date} – {r.end_date} · {r.travelers} {en ? uiCopy.u_0021a30f3e : uiCopy.u_0021a30f3e}</p>{r.flight_option && <p>{r.flight_option}</p>}
    {(r.status === "requested" || r.status === "quoted") && <form className="mt-3 grid gap-2" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); const fiat = Number(f.get("fiat")); m.mutate({ id: r.id, pi: Number(f.get("pi")), fiat: fiat > 0 ? fiat : null, currency: fiat > 0 ? String(f.get("currency") || "USD").toUpperCase() : null, valid_until: new Date(String(f.get("valid"))).toISOString(), note: String(f.get("note") ?? "") }); }}>
      <div className="grid grid-cols-2 gap-2"><label className="field">{en ? uiCopy.u_6da581152e : uiCopy.u_6da581152e}<Input name="pi" type="number" step="0.01" min="0.01" required defaultValue={r.quote_pi ?? ""} /></label><label className="field">{en ? uiCopy.u_6dab003892 : uiCopy.u_6dab003892}<Input name="valid" type="datetime-local" required /></label></div>
      <div className="grid grid-cols-2 gap-2"><label className="field">{en ? uiCopy.u_b06ae1e512 : uiCopy.u_b06ae1e512}<Input name="fiat" type="number" step="1" min="0" defaultValue={r.quote_fiat ?? ""} /></label><label className="field">{en ? uiCopy.u_42d00a8fe2 : uiCopy.u_42d00a8fe2}<Input name="currency" maxLength={3} defaultValue={r.quote_fiat_currency ?? "VND"} /></label></div>
      <label className="field">{en ? uiCopy.u_02f03f68e7 : uiCopy.u_02f03f68e7}<Textarea name="note" maxLength={500} defaultValue={r.agent_note ?? ""} /></label>
      <Button disabled={m.isPending}>{en ? uiCopy.u_5069931971 : uiCopy.u_5069931971}</Button></form>}
  </article>)}</section>;
}
