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

const INTEREST_LABEL: Record<Interest, [string, string]> = { heritage: ["Heritage", "Di sản"], nature: ["Nature", "Thiên nhiên"], culture: ["Culture & museums", "Văn hóa & bảo tàng"], food: ["Food & cafés", "Ẩm thực & cà phê"], relax: ["Slow & relaxing", "Thư giãn"] };
const toActivity = (r: ReferencePlace, date: string, currency: string): JourneyActivity => ({ ref_id: r.id, name: r.name, kind: r.kind, date, estimated_cost: null, currency_code: currency, note: "", source_url: r.source_url, latitude: r.latitude, longitude: r.longitude });

/** Day-by-day plan built from sourced reference places; the traveller edits everything and enters their own costs. */
export function ItineraryPlanner({ form, setForm }: { form: Journey; setForm: Dispatch<SetStateAction<Journey>> }) {
  const { language, preferredLanguage } = useMekong(), en = language === "en";
  const guide = useQuery({ ...countryGuideQuery(form.destination_country ?? "", preferredLanguage), enabled: !!form.destination_country });
  const pool = guide.data?.guide?.attractions ?? [];
  const days = form.end_date >= form.start_date ? tripDates(form.start_date, form.end_date) : [];
  const [custom, setCustom] = useState("");
  const used = new Set(form.activities.map(a => a.ref_id));
  const set = (activities: JourneyActivity[]) => setForm(f => ({ ...f, activities }));
  function draft() {
    if (!pool.length) { toast(en ? "No sourced places available for this country yet" : "Chưa có địa điểm có nguồn cho quốc gia này"); return; }
    const kept = form.activities.filter(a => a.ref_id.startsWith("custom-"));
    set([...kept, ...draftItinerary(pool, form.interests, days).map(d => toActivity(d.ref, d.date, form.currency_code))]);
  }
  function replace(index: number) {
    const a = form.activities[index]; if (!a) return;
    const next = pool.find(r => !used.has(r.id) && (r.kind === a.kind || form.interests.length === 0)) ?? pool.find(r => !used.has(r.id));
    if (!next) { toast(en ? "No other sourced alternative" : "Không còn lựa chọn khác"); return; }
    set(form.activities.map((x, i) => i === index ? { ...toActivity(next, a.date, a.currency_code), note: a.note } : x));
  }
  function addFromPool(date: string) { const next = pool.find(r => !used.has(r.id)); if (next) set([...form.activities, toActivity(next, date, form.currency_code)]); }
  function addCustom(date: string) { const name = custom.trim(); if (!name) return; set([...form.activities, { ref_id: `custom-${crypto.randomUUID()}`, name: name.slice(0, 150), kind: "custom", date, estimated_cost: null, currency_code: form.currency_code, note: "", source_url: "", latitude: null, longitude: null }]); setCustom(""); }
  const update = (index: number, v: Partial<JourneyActivity>) => set(form.activities.map((x, i) => i === index ? { ...x, ...v } : x));
  return <section className="itinerary-planner" aria-label={en ? "Day-by-day itinerary" : "Lịch trình theo ngày"}>
    <div className="journey-section-heading"><h2>{en ? "Day-by-day itinerary" : "Lịch trình theo ngày"}</h2><span className="muted-note">{form.activities.length}</span></div>
    <div className="field-row">
      <label className="field">{en ? "Destination country" : "Quốc gia điểm đến"}<select className="field-select" aria-label="Destination country" value={form.destination_country ?? ""} onChange={e => setForm(f => ({ ...f, destination_country: e.target.value || null }))}><option value="">—</option>{[...COUNTRY_CODES].sort((x, y) => countryName(x, language).localeCompare(countryName(y, language), language)).map(c => <option key={c} value={c}>{countryName(c, language)}</option>)}</select></label>
      <label className="field">{en ? "Your nationality (for entry info)" : "Quốc tịch (thông tin nhập cảnh)"}<select className="field-select" aria-label="Nationality" value={form.nationality ?? ""} onChange={e => setForm(f => ({ ...f, nationality: e.target.value || null }))}><option value="">—</option>{[...COUNTRY_CODES].sort((x, y) => countryName(x, language).localeCompare(countryName(y, language), language)).map(c => <option key={c} value={c}>{countryName(c, language)}</option>)}</select></label>
    </div>
    <div className="itinerary-interests" role="group" aria-label={en ? "Interests" : "Sở thích"}>{INTERESTS.map(i => <Button key={i} type="button" size="sm" variant="ghost" aria-pressed={form.interests.includes(i)} onClick={() => setForm(f => ({ ...f, interests: f.interests.includes(i) ? f.interests.filter(x => x !== i) : [...f.interests, i] }))}>{INTEREST_LABEL[i][en ? 0 : 1]}</Button>)}</div>
    <Button type="button" variant="outline" disabled={!form.destination_country || guide.isFetching || !days.length} onClick={draft}><Sparkles />{guide.isFetching ? (en ? "Loading sourced places…" : "Đang tải địa điểm…") : (en ? "Draft my days" : "Gợi ý lịch trình")}</Button>
    {guide.data?.error && <p className="muted-note" role="status">{en ? "Sourced places are unavailable right now; you can still add your own activities." : "Chưa tải được địa điểm có nguồn; bạn vẫn có thể tự thêm hoạt động."}</p>}
    <div className="field-row mt-3"><label className="field">{en ? "Your own activity" : "Hoạt động của bạn"}<Input aria-label="Custom activity" value={custom} maxLength={150} placeholder={en ? "e.g. Sunrise boat on the river" : "VD: Đi thuyền ngắm bình minh"} onChange={e => setCustom(e.target.value)} /></label></div>
    {days.map((date, d) => {
      const items = form.activities.map((a, i) => [a, i] as const).filter(([a]) => a.date === date);
      return <div className="itinerary-day" key={date}>
        <div className="itinerary-day-heading"><strong>{en ? `Day ${d + 1}` : `Ngày ${d + 1}`}</strong><small>{new Date(date + "T00:00:00Z").toLocaleDateString(language, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}</small><span className="flex gap-1 ml-auto"><Button type="button" size="sm" variant="ghost" disabled={!custom.trim()} onClick={() => addCustom(date)}><Plus />{en ? "Mine" : "Của tôi"}</Button>{pool.length > 0 && <Button type="button" size="sm" variant="ghost" onClick={() => addFromPool(date)}><Plus />{en ? "Sourced" : "Có nguồn"}</Button>}</span></div>
        {!items.length ? <p className="muted-note text-sm">{en ? "Free day" : "Ngày tự do"}</p> : items.map(([a, i], k) => <article className="itinerary-activity" key={a.ref_id}>
          <div className="itinerary-activity-row"><span className="journey-stop-number">{k + 1}</span><div className="min-w-0 flex-1"><strong className="truncate block">{a.name}</strong><small>{a.ref_id.startsWith("custom-") ? (en ? "Your activity" : "Hoạt động của bạn") : <a href={a.source_url} target="_blank" rel="noopener noreferrer">{en ? "Reference · Wikidata" : "Tham khảo · Wikidata"} <ExternalLink size={11} className="inline" /></a>} · {en ? "no rating" : "chưa có đánh giá"}</small></div>
            <span className="journey-stop-actions"><Button type="button" variant="ghost" size="icon" aria-label={`Move ${a.name} up`} disabled={k === 0} onClick={() => set(moveActivity(form.activities, i, -1))}><ArrowUp /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Move ${a.name} down`} disabled={k === items.length - 1} onClick={() => set(moveActivity(form.activities, i, 1))}><ArrowDown /></Button>{!a.ref_id.startsWith("custom-") && <Button type="button" variant="ghost" size="icon" aria-label={`Replace ${a.name}`} onClick={() => replace(i)}><RefreshCw /></Button>}<Button type="button" variant="ghost" size="icon" aria-label={`Remove ${a.name}`} onClick={() => set(form.activities.filter((_, x) => x !== i))}><Trash2 /></Button></span></div>
          <div className="field-row"><label className="field">{en ? "Day" : "Ngày"}<select className="field-select" aria-label={`${a.name} day`} value={a.date} onChange={e => update(i, { date: e.target.value })}>{days.map((x, n) => <option key={x} value={x}>{(en ? "Day " : "Ngày ") + (n + 1)}</option>)}</select></label><label className="field">{en ? "My estimate (group)" : "Ước tính (cả nhóm)"}<Input aria-label={`${a.name} estimated cost`} type="number" min={0} max={1e9} step="any" value={a.estimated_cost ?? ""} onChange={e => update(i, { estimated_cost: e.target.value === "" ? null : Number(e.target.value) })} /></label><label className="field">{en ? "Currency" : "Tiền tệ"}<select className="field-select" aria-label={`${a.name} currency`} value={a.currency_code} onChange={e => update(i, { currency_code: e.target.value })}>{FIAT_CODES.map(c => <option key={c}>{c}</option>)}</select></label></div>
        </article>)}
      </div>;
    })}
    {form.activities.some(a => a.date < form.start_date || a.date > form.end_date) && <p role="alert" className="text-destructive text-sm">{en ? "Some activities fall outside the new dates; move or remove them before saving." : "Một số hoạt động nằm ngoài ngày mới; hãy chuyển hoặc xóa trước khi lưu."}</p>}
    <Button type="button" variant="ghost" size="sm" disabled title={en ? "Mekong Chat sharing is coming later" : "Chia sẻ qua Mekong Chat sẽ có sau"}>{en ? "Share to Mekong Chat · coming later" : "Chia sẻ Mekong Chat · sắp có"}</Button>
    <small className="muted-note block">{en ? "Reference places: Wikidata (CC0) and UNESCO listings via Wikidata. No ratings, prices or opening hours are inferred." : "Địa điểm tham khảo: Wikidata (CC0) và danh sách UNESCO. Không suy đoán đánh giá, giá hay giờ mở cửa."}</small>
  </section>;
}
