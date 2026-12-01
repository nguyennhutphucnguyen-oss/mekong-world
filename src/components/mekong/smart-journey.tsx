import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import { CalendarIcon, Wallet, Sofa, Gem, Mountain, Compass, Landmark, Utensils, ShoppingBag, Palmtree, Camera, Tent, Sparkles, Minus, Plus, Sun, CloudSun, Moon, Bus, Save, RotateCcw, Pencil, Search, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useMekong } from "./context";
import { CountryFlag } from "./country-flag";
import { PiSignInButton } from "./pi-signin";
import { pickCountryCover } from "./country-guide";
import { countryGuideQuery } from "@/lib/mekong/knowledge.queries";
import { countryName, searchCountries } from "@/lib/mekong/countries";
import { AI_INTERESTS, AI_MAX_DAYS, planToJourney, todayIso, tripLength, type AiPlan, type DesignInput, type StoredAiPlan } from "@/lib/mekong/journey-ai";
import { designJourney } from "@/lib/mekong/journey-ai.functions";
import { saveMyJourney } from "@/lib/mekong/journey.functions";
import { getExchangeRates } from "@/lib/mekong/pricing.functions";
import { convertPrice, parseRates } from "@/lib/mekong/pricing";

type L = "vi" | "en";
const tx = (l: L, en: string, vi: string) => (l === "vi" ? vi : en);
const STYLES = [{ id: "budget", icon: Wallet, en: "Budget", vi: "Tiết kiệm" }, { id: "comfort", icon: Sofa, en: "Comfort", vi: "Tiện nghi" }, { id: "luxury", icon: Gem, en: "Luxury", vi: "Cao cấp" }] as const;
const INTERESTS: Record<(typeof AI_INTERESTS)[number], [typeof Mountain, string, string]> = { nature: [Mountain, "Nature", "Thiên nhiên"], explore: [Compass, "Explore", "Khám phá"], heritage: [Landmark, "Heritage", "Di sản"], food: [Utensils, "Food", "Ẩm thực"], shopping: [ShoppingBag, "Shopping", "Mua sắm"], relax: [Palmtree, "Relax", "Thư giãn"], photography: [Camera, "Photography", "Nhiếp ảnh"], adventure: [Tent, "Adventure", "Phiêu lưu"] };
const ORIGIN_KEY = "mekong.journey.origin";
const iso = (d: Date) => format(d, "yyyy-MM-dd");
const parse = (s: string) => new Date(s + "T00:00:00");

export function lengthLabel(l: L, start: string, end: string) { const { days, nights } = tripLength(start, end); return tx(l, `${days} days · ${nights} nights`, `${days} ngày · ${nights} đêm`); }

function CountryPicker({ value, onChange, label, l }: { value: string; onChange: (c: string) => void; label: string; l: L }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState("");
  const list = searchCountries(q, l);
  return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild>
    <button type="button" aria-label={label} className="flex min-h-12 w-full items-center gap-3 rounded-[0.9rem] border bg-background px-3 text-left">
      {value ? <><CountryFlag code={value} language={l} /><span className="min-w-0 flex-1 truncate font-medium">{countryName(value, l)}</span></> : <span className="flex-1 text-muted-foreground">{tx(l, "Choose a country", "Chọn quốc gia")}</span>}<ChevronDown size={16} className="shrink-0" />
    </button></PopoverTrigger>
    <PopoverContent className="w-[min(92vw,22rem)] p-2" align="start">
      <div className="relative mb-2"><Search size={15} className="absolute left-2.5 top-3 text-muted-foreground" /><Input autoFocus className="h-10 pl-8" value={q} onChange={e => setQ(e.target.value)} placeholder={tx(l, "Search country", "Tìm quốc gia")} aria-label={tx(l, "Search country", "Tìm quốc gia")} /></div>
      <ul className="max-h-72 overflow-y-auto" role="listbox" aria-label={label}>{list.map(c => <li key={c}><button type="button" role="option" aria-selected={c === value} onClick={() => { onChange(c); setOpen(false); setQ(""); }} className={cn("flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left hover:bg-muted", c === value && "bg-muted font-semibold")}><CountryFlag code={c} language={l} /><span className="truncate">{countryName(c, l)}</span></button></li>)}</ul>
    </PopoverContent></Popover>;
}

function DateField({ label, value, onChange, min, max, l }: { label: string; value: string; onChange: (s: string) => void; min: string; max?: string; l: L }) {
  return <div className="grid gap-1.5"><span className="text-sm font-medium">{label}</span><Popover><PopoverTrigger asChild>
    <Button type="button" variant="outline" aria-label={label} className="h-12 justify-start rounded-[0.9rem] font-normal"><CalendarIcon />{format(parse(value), l === "vi" ? "dd/MM/yyyy" : "MMM d, yyyy")}</Button>
  </PopoverTrigger><PopoverContent className="w-auto p-0" align="start">
    <Calendar mode="single" selected={parse(value)} onSelect={d => d && onChange(iso(d))} disabled={d => iso(d) < min || (!!max && iso(d) > max)} initialFocus className="p-3 pointer-events-auto" />
  </PopoverContent></Popover></div>;
}

function Hero({ country, l }: { country: string; l: L }) {
  const g = useQuery(countryGuideQuery(country, l, "scenery", false, true)).data?.guide;
  const cover = g ? pickCountryCover(g) : null;
  return <div className="overflow-hidden rounded-[1.25rem] bg-primary text-primary-foreground">
    {cover ? <img src={cover.url} alt={cover.label || countryName(country, l)} className="aspect-[16/9] w-full object-cover" loading="eager" /> : <div className="aspect-[16/9] w-full bg-primary/80" />}
    <div className="grid gap-1 px-5 py-4"><p className="text-xs font-semibold tracking-[0.2em] opacity-80">SMART JOURNEY</p>
      <h1 className="flex items-center gap-3 text-3xl font-bold leading-tight"><CountryFlag code={country} language={l} />{countryName(country, l)}</h1>
      <p className="opacity-90">{tx(l, "Your own journey.", "Hành trình của riêng bạn.")}</p></div></div>;
}

export function SmartJourney({ initialCountry, onSaved }: { initialCountry: string | null; onSaved: () => void }) {
  const { user, language } = useMekong(); const l: L = language === "vi" ? "vi" : "en";
  const today = todayIso();
  const addDays = (s: string, n: number) => iso(new Date(parse(s).getTime() + n * 86400000));
  const [destination, setDestination] = useState(initialCountry ?? "");
  const [origin, setOrigin] = useState("VN");
  useEffect(() => { try { const v = localStorage.getItem(ORIGIN_KEY); if (v && /^[A-Z]{2}$/.test(v)) setOrigin(v); } catch { /* storage unavailable */ } }, []);
  const [start, setStart] = useState(addDays(today, 14)), [end, setEnd] = useState(addDays(today, 19));
  const [travelers, setTravelers] = useState(2), [style, setStyle] = useState<DesignInput["style"]>("comfort"), [interests, setInterests] = useState<DesignInput["interests"]>(["nature", "food"]);
  const [busy, setBusy] = useState(false), [result, setResult] = useState<StoredAiPlan | null>(null), [limitMsg, setLimitMsg] = useState(""), [failed, setFailed] = useState(false);
  const design = useServerFn(designJourney); const resultRef = useRef<HTMLDivElement>(null);
  const chooseOrigin = (c: string) => { setOrigin(c); try { localStorage.setItem(ORIGIN_KEY, c); } catch { /* storage unavailable */ } };
  const changeStart = (s: string) => { setStart(s); if (end < s) setEnd(s); else if (tripLength(s, end).days > AI_MAX_DAYS) setEnd(addDays(s, AI_MAX_DAYS - 1)); };
  async function submit() {
    if (!interests.length) { toast.error(tx(l, "Choose at least one experience", "Chọn ít nhất một trải nghiệm")); return; }
    const input: DesignInput = { destination, origin, start_date: start, end_date: end, travelers, style, interests, language: l };
    setBusy(true); setLimitMsg(""); setFailed(false);
    try {
      const r = await design({ data: input });
      if (r.plan) { setResult({ plan: r.plan, input }); requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth" })); }
      else if (r.error === "limit") setLimitMsg(tx(l, "You have used all 5 designs today, please come back tomorrow.", "Bạn đã dùng hết 5 lượt thiết kế hôm nay, hãy quay lại ngày mai."));
      else setFailed(true);
    } catch { setFailed(true); } finally { setBusy(false); }
  }
  if (!destination) return <section className="grid gap-3 rounded-[1.25rem] border p-5"><p className="text-xs font-semibold tracking-[0.2em] text-primary">SMART JOURNEY</p><h1 className="text-2xl font-bold">{tx(l, "Where are you going?", "Bạn muốn đi đâu?")}</h1><CountryPicker l={l} value="" onChange={setDestination} label={tx(l, "Destination", "Điểm đến")} /></section>;
  return <div className="mx-auto grid w-full max-w-xl gap-5">
    <Hero country={destination} l={l} />
    <section className="grid gap-5 rounded-[1.25rem] border bg-card p-5">
      <div className="grid gap-1.5"><span className="text-sm font-medium">{tx(l, "Departing from", "Khởi hành từ")}</span><CountryPicker l={l} value={origin} onChange={chooseOrigin} label={tx(l, "Departing from", "Khởi hành từ")} /></div>
      <div className="grid grid-cols-2 gap-3"><DateField l={l} label={tx(l, "Start date", "Ngày đi")} value={start} onChange={changeStart} min={today} /><DateField l={l} label={tx(l, "Return date", "Ngày về")} value={end} onChange={setEnd} min={start} max={addDays(start, AI_MAX_DAYS - 1)} /></div>
      <p className="flex items-center justify-center gap-2 font-semibold text-primary" data-testid="trip-length"><CalendarIcon size={16} />{lengthLabel(l, start, end)}</p>
      <hr />
      <div className="flex items-center justify-between"><span className="font-medium">{tx(l, "Travelers", "Số người")}</span><div className="flex items-center gap-3">
        <Button type="button" variant="outline" size="icon" className="size-12 rounded-full" aria-label={tx(l, "Fewer travelers", "Bớt người")} disabled={travelers <= 1} onClick={() => setTravelers(t => t - 1)}><Minus /></Button>
        <span className="w-8 text-center text-xl font-bold" aria-live="polite">{travelers}</span>
        <Button type="button" variant="outline" size="icon" className="size-12 rounded-full" aria-label={tx(l, "More travelers", "Thêm người")} disabled={travelers >= 20} onClick={() => setTravelers(t => t + 1)}><Plus /></Button></div></div>
      <div className="grid gap-2"><span className="font-medium">{tx(l, "Travel style", "Phong cách du lịch")}</span><div className="grid grid-cols-3 gap-2">{STYLES.map(s => <button type="button" key={s.id} aria-pressed={style === s.id} onClick={() => setStyle(s.id)} className={cn("grid min-h-20 place-items-center gap-1 rounded-[0.9rem] border p-2 text-sm font-medium", style === s.id ? "border-primary bg-primary text-primary-foreground" : "bg-muted/50")}><s.icon size={22} />{l === "vi" ? s.vi : s.en}</button>)}</div></div>
      <div className="grid gap-2"><span className="font-medium">{tx(l, "What do you enjoy?", "Bạn thích trải nghiệm gì?")}</span><div className="flex flex-wrap gap-2">{AI_INTERESTS.map(id => { const [Icon, en, vi] = INTERESTS[id]; const on = interests.includes(id); return <button type="button" key={id} aria-pressed={on} onClick={() => setInterests(v => on ? v.filter(x => x !== id) : [...v, id])} className={cn("flex min-h-12 items-center gap-2 rounded-full border px-4 text-sm font-medium", on ? "border-primary bg-primary text-primary-foreground" : "bg-muted/50")}><Icon size={16} />{l === "vi" ? vi : en}</button>; })}</div></div>
      {user ? <Button type="button" disabled={busy || !interests.length} onClick={() => void submit()} className="h-14 w-full rounded-[0.9rem] bg-black text-base text-white hover:bg-black/85"><Sparkles />{busy ? tx(l, "Designing…", "Đang thiết kế…") : tx(l, "AI designs my journey", "AI thiết kế hành trình")}</Button> : <PiSignInButton />}
      {failed && !busy && <div role="alert" className="grid gap-2 rounded-[0.9rem] border border-destructive/40 bg-destructive/5 p-3 text-center text-sm"><p>{tx(l, "AI could not finish this journey design. Your daily design was not used — please try again.", "AI chưa hoàn thành được hành trình này. Lượt thiết kế hôm nay chưa bị trừ — vui lòng thử lại.")}</p><Button type="button" variant="outline" onClick={() => void submit()}>{tx(l, "Retry", "Thử lại")}</Button></div>}
      {limitMsg && <p role="status" className="rounded-[0.9rem] bg-muted p-3 text-center text-sm">{limitMsg}</p>}
      <p className="text-center text-xs text-muted-foreground">{tx(l, "AI will suggest the itinerary, costs and what to prepare.", "AI sẽ tư vấn lịch trình, chi phí và những điều cần chuẩn bị.")}</p>
    </section>
    {result && <div ref={resultRef}><AiPlanResult stored={result} onRedesign={() => { setResult(null); window.scrollTo({ top: 0, behavior: "smooth" }); }} onSaved={onSaved} /></div>}
  </div>;
}

const TIME: Record<AiPlan["days"][number]["items"][number]["time"], [typeof Sun, string, string]> = { morning: [Sun, "Morning", "Sáng"], afternoon: [CloudSun, "Afternoon", "Chiều"], evening: [Moon, "Evening", "Tối"] };

export function AiPlanResult({ stored, onRedesign, onSaved, onEdit }: { stored: StoredAiPlan; onRedesign?: () => void; onSaved?: () => void; onEdit?: () => void }) {
  const { language } = useMekong(); const l: L = language === "vi" ? "vi" : "en"; const { plan, input } = stored;
  const save = useServerFn(saveMyJourney); const [saving, setSaving] = useState(false);
  const rates = useQuery({ queryKey: ["exchange-rates", "journey-ai"], queryFn: () => getExchangeRates(), staleTime: 300000 });
  const nf = new Intl.NumberFormat(l === "vi" ? "vi-VN" : "en-US", { maximumFractionDigits: 0 });
  const money = (n: number) => `${nf.format(n)} ${plan.costs.currency}`;
  const pi = (n: number) => { const s = rates.data; const v = s ? convertPrice(n, plan.costs.currency, "PI", parseRates(s.fiat), s.pi_usd ?? null) : null; return v === null ? null : `≈ π ${new Intl.NumberFormat(l === "vi" ? "vi-VN" : "en-US", { maximumFractionDigits: 2 }).format(v)}`; };
  const style = STYLES.find(s => s.id === input.style);
  async function saveTrip() { setSaving(true); try { await save({ data: planToJourney(plan, input) }); toast.success(tx(l, "Saved to My Trip", "Đã lưu vào Chuyến đi của tôi")); onSaved?.(); } catch (e) { toast.error(e instanceof Error ? e.message : "Error"); } finally { setSaving(false); } }
  const cats: [keyof AiPlan["costs"]["per_person"], string, string][] = [["flights", "Flights", "Vé máy bay"], ["accommodation", "Accommodation", "Lưu trú"], ["food", "Food", "Ăn uống"], ["transport", "Local transport", "Di chuyển"], ["tickets", "Tickets", "Vé tham quan"], ["other", "Other", "Khác"]];
  const card = "rounded-[1.25rem] border bg-card p-4";
  return <section className="grid gap-4" aria-label={tx(l, "AI journey", "Hành trình AI")}>
    <div className={card}><p className="text-xs font-semibold tracking-[0.2em] text-primary">AI · SMART JOURNEY</p><h2 className="mt-1 text-2xl font-bold">{plan.title}</h2><p className="mt-1 text-muted-foreground">{plan.summary}</p>
      <p className="mt-2 text-sm font-medium">{lengthLabel(l, input.start_date, input.end_date)} · {input.travelers} {tx(l, "travelers", "người")} · {style ? (l === "vi" ? style.vi : style.en) : ""}</p></div>
    <Tabs defaultValue="plan"><TabsList className="grid h-12 w-full grid-cols-3 rounded-[0.9rem]"><TabsTrigger value="plan">{tx(l, "Itinerary", "Lịch trình")}</TabsTrigger><TabsTrigger value="costs">{tx(l, "Costs", "Chi phí")}</TabsTrigger><TabsTrigger value="prepare">{tx(l, "Prepare", "Chuẩn bị")}</TabsTrigger></TabsList>
      <TabsContent value="plan" className="grid gap-3">{plan.days.map(d => <article key={d.day} className={card}><h3 className="font-bold">{tx(l, "Day", "Ngày")} {d.day} · {format(parse(d.date), "dd/MM")}</h3>{d.theme && <p className="text-sm text-muted-foreground">{d.theme}</p>}
        <ul className="mt-3 grid gap-3">{d.items.map((it, i) => { const [Icon, en, vi] = TIME[it.time]; return <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3"><span className="grid size-10 place-items-center rounded-full bg-muted"><Icon size={18} /></span><div className="min-w-0"><p className="text-xs uppercase text-muted-foreground">{l === "vi" ? vi : en}</p><p className="font-semibold">{it.name}</p><p className="text-sm">{it.description}</p><div className="mt-1 flex flex-wrap gap-2 text-xs">{it.transport && <span className="flex items-center gap-1 rounded-full bg-muted px-2 py-1"><Bus size={12} />{it.transport}</span>}{it.est_cost_per_person != null && <span className="rounded-full bg-muted px-2 py-1">~{money(it.est_cost_per_person)}</span>}</div></div></li>; })}</ul></article>)}</TabsContent>
      <TabsContent value="costs"><div className={card}><table className="w-full text-sm"><tbody>{cats.map(([k, en, vi]) => <tr key={k} className="border-b"><td className="py-2">{l === "vi" ? vi : en}</td><td className="py-2 text-right">{money(plan.costs.per_person[k])}</td></tr>)}
        <tr className="font-bold"><td className="py-2">{tx(l, "Per person", "Mỗi người")}</td><td className="py-2 text-right">{money(plan.costs.total_per_person)}{pi(plan.costs.total_per_person) && <span className="block text-xs font-normal text-muted-foreground">{pi(plan.costs.total_per_person)}</span>}</td></tr>
        <tr className="font-bold text-primary"><td className="py-2">{tx(l, `Group (${input.travelers})`, `Cả nhóm (${input.travelers})`)}</td><td className="py-2 text-right">{money(plan.costs.total_group)}{pi(plan.costs.total_group) && <span className="block text-xs font-normal text-muted-foreground">{pi(plan.costs.total_group)}</span>}</td></tr></tbody></table>
        {plan.costs.notes && <p className="mt-2 text-sm">{plan.costs.notes}</p>}<p className="mt-2 text-xs text-muted-foreground">{tx(l, "Reference estimate; actual prices may differ.", "Ước tính tham khảo, giá thực tế có thể khác.")}</p></div></TabsContent>
      <TabsContent value="prepare" className="grid gap-3">
        <div className={card}><h3 className="font-bold">Visa</h3><p className="text-sm">{plan.prepare.visa}</p><p className="mt-1 text-xs text-muted-foreground">{tx(l, "Always confirm with the official embassy or immigration website.", "Luôn kiểm tra trên trang chính thức của đại sứ quán hoặc cơ quan xuất nhập cảnh.")}</p></div>
        <div className={card}><h3 className="font-bold">{tx(l, "Weather", "Thời tiết")}</h3><p className="text-sm">{plan.prepare.weather}</p></div>
        <div className={card}><h3 className="font-bold">{tx(l, "Luggage", "Hành lý")}</h3><ul className="mt-2 grid gap-2">{plan.prepare.packing.map((p, i) => <li key={i}><label className="flex min-h-10 items-center gap-3 text-sm"><Checkbox />{p}</label></li>)}</ul></div>
        <div className={card}><h3 className="font-bold">{tx(l, "Money", "Tiền tệ")}</h3><p className="text-sm">{plan.prepare.money}</p></div>
        <div className={card}><h3 className="font-bold">{tx(l, "Culture", "Văn hóa")}</h3><ul className="list-disc pl-5 text-sm">{plan.prepare.culture_tips.map((p, i) => <li key={i}>{p}</li>)}</ul></div>
        <div className={card}><h3 className="font-bold">{tx(l, "Safety", "An toàn")}</h3><ul className="list-disc pl-5 text-sm">{plan.prepare.safety.map((p, i) => <li key={i}>{p}</li>)}</ul></div>
      </TabsContent></Tabs>
    {onSaved && <Button className="h-12 w-full rounded-[0.9rem]" disabled={saving} onClick={() => void saveTrip()}><Save />{tx(l, "Save to My Trip", "Lưu vào Chuyến đi của tôi")}</Button>}
    {onEdit && <Button className="h-12 w-full rounded-[0.9rem]" onClick={onEdit}><Pencil />{tx(l, "Edit", "Chỉnh sửa")}</Button>}
    {onRedesign && <Button variant="outline" className="h-12 w-full rounded-[0.9rem]" onClick={onRedesign}><RotateCcw />{tx(l, "Redesign", "Thiết kế lại")}</Button>}
    <p className="text-center text-xs text-muted-foreground">{tx(l, "Suggested by AI – please double-check before booking services.", "Gợi ý bởi AI – hãy kiểm tra lại trước khi đặt dịch vụ.")}</p>
  </section>;
}
