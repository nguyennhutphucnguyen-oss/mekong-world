import { UI_COPY, formatUi, translateUiValue } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState, type Dispatch, type SetStateAction } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus, RefreshCw, Sparkles, Trash2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { COUNTRY_CODES, countryName } from "@/lib/mekong/countries";
import { FIAT_CODES } from "@/lib/mekong/currency-codes";
import { countryGuideQuery } from "@/lib/mekong/knowledge.queries";
import { draftItinerary, INTERESTS, type Interest, type ReferencePlace } from "@/lib/mekong/knowledge";
import { moveActivity, tripDates, type Journey, type JourneyActivity } from "@/lib/mekong/journey";
import { useMekong } from "./context";

const INTEREST_LABEL: Record<Interest, [string, string]> = { heritage: [UI_COPY.en.u_e7b22b5eab, UI_COPY.vi.u_e7b22b5eab], nature: [UI_COPY.en.u_27beb0c58f, UI_COPY.vi.u_27beb0c58f], culture: [UI_COPY.en.u_289d8f3139, UI_COPY.vi.u_289d8f3139], food: [UI_COPY.en.u_a1f477c42c, UI_COPY.vi.u_a1f477c42c], relax: [UI_COPY.en.u_1d54596cda, UI_COPY.vi.u_1d54596cda] };
const toActivity = (r: ReferencePlace, date: string, currency: string): JourneyActivity => ({ ref_id: r.id, name: r.name, kind: r.kind, date, estimated_cost: null, currency_code: currency, note: "", source_url: r.source_url, latitude: r.latitude, longitude: r.longitude });

/** Day-by-day plan built from sourced reference places; the traveller edits everything and enters their own costs. */
export function ItineraryPlanner({ form, setForm }: { form: Journey; setForm: Dispatch<SetStateAction<Journey>> }) {
 const uiCopy = useUiCopy();

  const { language, preferredLanguage } = useMekong(), en = language === "en";
  const guide = useQuery({ ...countryGuideQuery(form.destination_country ?? "", preferredLanguage), enabled: !!form.destination_country });
  const pool = guide.data?.guide?.attractions ?? [];
  const days = form.end_date >= form.start_date ? tripDates(form.start_date, form.end_date) : [];
  const [custom, setCustom] = useState("");
  const used = new Set(form.activities.map(a => a.ref_id));
  const set = (activities: JourneyActivity[]) => setForm(f => ({ ...f, activities }));
  function draft() {
    if (!pool.length) { toast(en ? uiCopy.u_4da964b6ed : uiCopy.u_4da964b6ed); return; }
    const kept = form.activities.filter(a => a.ref_id.startsWith("custom-"));
    set([...kept, ...draftItinerary(pool, form.interests, days).map(d => toActivity(d.ref, d.date, form.currency_code))]);
  }
  function replace(index: number) {
    const a = form.activities[index]; if (!a) return;
    const next = pool.find(r => !used.has(r.id) && (r.kind === a.kind || form.interests.length === 0)) ?? pool.find(r => !used.has(r.id));
    if (!next) { toast(en ? uiCopy.u_63dd5139dd : uiCopy.u_63dd5139dd); return; }
    set(form.activities.map((x, i) => i === index ? { ...toActivity(next, a.date, a.currency_code), note: a.note } : x));
  }
  function addFromPool(date: string) { const next = pool.find(r => !used.has(r.id)); if (next) set([...form.activities, toActivity(next, date, form.currency_code)]); }
  function addCustom(date: string) { const name = custom.trim(); if (!name) return; set([...form.activities, { ref_id: `custom-${crypto.randomUUID()}`, name: name.slice(0, 150), kind: "custom", date, estimated_cost: null, currency_code: form.currency_code, note: "", source_url: "", latitude: null, longitude: null }]); setCustom(""); }
  const update = (index: number, v: Partial<JourneyActivity>) => set(form.activities.map((x, i) => i === index ? { ...x, ...v } : x));
  return <section className="itinerary-planner" aria-label={en ? uiCopy.u_0b2959dc40 : uiCopy.u_0b2959dc40}>
    <div className="journey-section-heading"><h2>{en ? uiCopy.u_0b2959dc40 : uiCopy.u_0b2959dc40}</h2><span className="muted-note">{form.activities.length}</span></div>
    <div className="field-row">
      <label className="field">{en ? uiCopy.u_a4abdccfa3 : uiCopy.u_a4abdccfa3}<select className="field-select" aria-label={uiCopy.u_a4abdccfa3} value={form.destination_country ?? ""} onChange={e => setForm(f => ({ ...f, destination_country: e.target.value || null }))}><option value="">—</option>{[...COUNTRY_CODES].sort((x, y) => countryName(x, language).localeCompare(countryName(y, language), language)).map(c => <option key={c} value={c}>{countryName(c, language)}</option>)}</select></label>
      <label className="field">{en ? uiCopy.u_7e5118dc01 : uiCopy.u_7e5118dc01}<select className="field-select" aria-label={uiCopy.u_84f2e23239} value={form.nationality ?? ""} onChange={e => setForm(f => ({ ...f, nationality: e.target.value || null }))}><option value="">—</option>{[...COUNTRY_CODES].sort((x, y) => countryName(x, language).localeCompare(countryName(y, language), language)).map(c => <option key={c} value={c}>{countryName(c, language)}</option>)}</select></label>
    </div>
    <div className="itinerary-interests" role="group" aria-label={en ? uiCopy.u_c094c70c53 : uiCopy.u_c094c70c53}>{INTERESTS.map(i => <Button key={i} type="button" size="sm" variant="ghost" aria-pressed={form.interests.includes(i)} onClick={() => setForm(f => ({ ...f, interests: f.interests.includes(i) ? f.interests.filter(x => x !== i) : [...f.interests, i] }))}>{translateUiValue(INTEREST_LABEL[i][en ? 0 : 1], uiCopy.locale)}</Button>)}</div>
    <Button type="button" variant="outline" disabled={!form.destination_country || guide.isFetching || !days.length} onClick={draft}><Sparkles />{guide.isFetching ? (en ? uiCopy.u_0f7287b29c : uiCopy.u_0f7287b29c) : (en ? uiCopy.u_34392d78bd : uiCopy.u_34392d78bd)}</Button>
    {guide.data?.error && <p className="muted-note" role="status">{en ? uiCopy.u_7cfa35e775 : uiCopy.u_7cfa35e775}</p>}
    <div className="field-row mt-3"><label className="field">{en ? uiCopy.u_913de5700c : uiCopy.u_913de5700c}<Input aria-label={uiCopy.u_55bdf0955c} value={custom} maxLength={150} placeholder={en ? uiCopy.u_1be939e5df : uiCopy.u_1be939e5df} onChange={e => setCustom(e.target.value)} /></label></div>
    {days.map((date, d) => {
      const items = form.activities.map((a, i) => [a, i] as const).filter(([a]) => a.date === date);
      return <div className="itinerary-day" key={date}>
        <div className="itinerary-day-heading"><strong>{en ? formatUi(uiCopy.u_d425b0b6b0, [d + 1]) : formatUi(uiCopy.u_d425b0b6b0, [d + 1])}</strong><small>{new Date(date + "T00:00:00Z").toLocaleDateString(uiCopy.locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}</small><span className="flex gap-1 ml-auto"><Button type="button" size="sm" variant="ghost" disabled={!custom.trim()} onClick={() => addCustom(date)}><Plus />{en ? uiCopy.u_04f5060665 : uiCopy.u_04f5060665}</Button>{pool.length > 0 && <Button type="button" size="sm" variant="ghost" onClick={() => addFromPool(date)}><Plus />{en ? uiCopy.u_fd230dec13 : uiCopy.u_fd230dec13}</Button>}</span></div>
        {!items.length ? <p className="muted-note text-sm">{en ? uiCopy.u_7463ddaf4a : uiCopy.u_7463ddaf4a}</p> : items.map(([a, i], k) => <article className="itinerary-activity" key={a.ref_id}>
          <div className="itinerary-activity-row"><span className="journey-stop-number">{k + 1}</span><div className="min-w-0 flex-1"><strong className="truncate block">{a.name}</strong><small>{a.ref_id.startsWith("custom-") ? (en ? uiCopy.u_913de5700c : uiCopy.u_913de5700c) : <a href={a.source_url} target="_blank" rel="noopener noreferrer">{en ? uiCopy.u_07ed8b9044 : uiCopy.u_07ed8b9044} <ExternalLink size={11} className="inline" /></a>} · {en ? uiCopy.u_faae801b8a : uiCopy.u_faae801b8a}</small></div>
            <span className="journey-stop-actions"><Button type="button" variant="ghost" size="icon" aria-label={`Move ${a.name} up`} disabled={k === 0} onClick={() => set(moveActivity(form.activities, i, -1))}><ArrowUp /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Move ${a.name} down`} disabled={k === items.length - 1} onClick={() => set(moveActivity(form.activities, i, 1))}><ArrowDown /></Button>{!a.ref_id.startsWith("custom-") && <Button type="button" variant="ghost" size="icon" aria-label={`Replace ${a.name}`} onClick={() => replace(i)}><RefreshCw /></Button>}<Button type="button" variant="ghost" size="icon" aria-label={`Remove ${a.name}`} onClick={() => set(form.activities.filter((_, x) => x !== i))}><Trash2 /></Button></span></div>
          <div className="field-row"><label className="field">{en ? uiCopy.u_368c457574 : uiCopy.u_368c457574}<select className="field-select" aria-label={`${a.name} day`} value={a.date} onChange={e => update(i, { date: e.target.value })}>{days.map((x, n) => <option key={x} value={x}>{(en ? uiCopy.u_e196e19be2 : uiCopy.u_e196e19be2) + (n + 1)}</option>)}</select></label><label className="field">{en ? uiCopy.u_46a91284d1 : uiCopy.u_46a91284d1}<Input aria-label={`${a.name} estimated cost`} type="number" min={0} max={1e9} step="any" value={a.estimated_cost ?? ""} onChange={e => update(i, { estimated_cost: e.target.value === "" ? null : Number(e.target.value) })} /></label><label className="field">{en ? uiCopy.u_42d00a8fe2 : uiCopy.u_42d00a8fe2}<select className="field-select" aria-label={`${a.name} currency`} value={a.currency_code} onChange={e => update(i, { currency_code: e.target.value })}>{FIAT_CODES.map(c => <option key={c}>{c}</option>)}</select></label></div>
        </article>)}
      </div>;
    })}
    {form.activities.some(a => a.date < form.start_date || a.date > form.end_date) && <p role="alert" className="text-destructive text-sm">{en ? uiCopy.u_1944b50bf9 : uiCopy.u_1944b50bf9}</p>}
    <Button type="button" variant="ghost" size="sm" disabled title={en ? uiCopy.u_9831044971 : uiCopy.u_9831044971}>{en ? uiCopy.u_966131f206 : uiCopy.u_966131f206}</Button>
    <small className="muted-note block">{en ? uiCopy.u_0482f1f47d : uiCopy.u_0482f1f47d}</small>
  </section>;
}
