import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import { CalendarIcon, LocateFixed, Plane, TrainFront, BusFront, Ship, Car, Wallet, Sofa, Gem, Mountain, Compass, Landmark, Utensils, ShoppingBag, Palmtree, Camera, Tent, Sparkles, Minus, Plus, Sun, CloudSun, Moon, Bus, Save, RotateCcw, Pencil, Search, ChevronDown } from "lucide-react";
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
import { countryGuideQuery, countryLandmarksQuery } from "@/lib/mekong/knowledge.queries";
import { countryName, searchCountries } from "@/lib/mekong/countries";
import { AI_INTERESTS, AI_MAX_DAYS, pickOrigin, planTotals, planToJourney, todayIso, tripLength, type AiPlan, type DesignInput, type StoredAiPlan } from "@/lib/mekong/journey-ai";
import { Money } from "./money";
import { RouteAgents } from "./flight-agents-ui";
import { designJourney, requestCountry } from "@/lib/mekong/journey-ai.functions";
import { findWeatherLocation } from "@/lib/mekong/safety.functions";
import { useDiscoveryLocation } from "./discovery-location";
import { saveMyJourney } from "@/lib/mekong/journey.functions";

type L = "vi" | "en";
const tx = (l: L, en: string, vi: string) => (l === "vi" ? vi : en);
const STYLES = [{ id: "budget", icon: Wallet, en: UI_COPY.en.u_45cb70d8b6, vi: UI_COPY.vi.u_45cb70d8b6 }, { id: "comfort", icon: Sofa, en: UI_COPY.en.u_523692796e, vi: UI_COPY.vi.u_523692796e }, { id: "luxury", icon: Gem, en: UI_COPY.en.u_1a1b406348, vi: UI_COPY.vi.u_1a1b406348 }] as const;
const INTERESTS: Record<(typeof AI_INTERESTS)[number], [typeof Mountain, string, string]> = { nature: [Mountain, UI_COPY.en.u_27beb0c58f, UI_COPY.vi.u_27beb0c58f], explore: [Compass, UI_COPY.en.u_2dcfd93c9b, UI_COPY.vi.u_2dcfd93c9b], heritage: [Landmark, UI_COPY.en.u_e7b22b5eab, UI_COPY.vi.u_e7b22b5eab], food: [Utensils, UI_COPY.en.u_8c0f1f4e10, UI_COPY.vi.u_8c0f1f4e10], shopping: [ShoppingBag, UI_COPY.en.u_a36d416185, UI_COPY.vi.u_a36d416185], relax: [Palmtree, "Relax", UI_COPY.vi.u_1d54596cda], photography: [Camera, UI_COPY.en.u_51ad2061ac, UI_COPY.vi.u_51ad2061ac], adventure: [Tent, UI_COPY.en.u_a6fbde5c24, UI_COPY.vi.u_a6fbde5c24] };
const ORIGIN_KEY = "mekong.journey.origin", LOCATION_ASKED_KEY = "mekong.journey.location-asked";
const iso = (d: Date) => format(d, "yyyy-MM-dd");
const parse = (s: string) => new Date(s + "T00:00:00");

export function lengthLabel(l: L, start: string, end: string) { const { days, nights } = tripLength(start, end); return tx(l, formatUi(UI_COPY.en.u_6e37e57ed6, [days, nights]), formatUi(UI_COPY.vi.u_6e37e57ed6, [days, nights])); }

function CountryPicker({ value, onChange, label, l }: { value: string; onChange: (c: string) => void; label: string; l: L }) {
 const uiCopy = useUiCopy();

  const [open, setOpen] = useState(false), [q, setQ] = useState("");
  const list = searchCountries(q, l);
  return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild>
    <button type="button" aria-label={label} className="flex min-h-12 w-full items-center gap-3 rounded-[0.9rem] border bg-background px-3 text-left">
      {value ? <><CountryFlag code={value} language={l} /><span className="min-w-0 flex-1 truncate font-medium">{countryName(value, l)}</span></> : <span className="flex-1 text-muted-foreground">{tx(l, uiCopy.u_3488cac67b, uiCopy.u_3488cac67b)}</span>}<ChevronDown size={16} className="shrink-0" />
    </button></PopoverTrigger>
    <PopoverContent className="w-[min(92vw,22rem)] p-2" align="start">
      <div className="relative mb-2"><Search size={15} className="absolute left-2.5 top-3 text-muted-foreground" /><Input autoFocus className="h-10 pl-8" value={q} onChange={e => setQ(e.target.value)} placeholder={tx(l, "Search country", uiCopy.u_ff35bacf4c)} aria-label={tx(l, "Search country", uiCopy.u_ff35bacf4c)} /></div>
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
 const uiCopy = useUiCopy();

  const g = useQuery(countryGuideQuery(country, l, "scenery", false, true)).data?.guide;
  const landmark = useQuery(countryLandmarksQuery([country], l)).data?.[country] ?? null;
  const cover = landmark ?? (g ? pickCountryCover(g) : null);
  return <div className="overflow-hidden rounded-[1.25rem] bg-primary text-primary-foreground">
    {cover ? <figure className="relative m-0"><img src={cover.url} alt={`${cover.label} – ${countryName(country, l)}`} className="aspect-[16/9] w-full object-cover" loading="eager" fetchPriority="high" />
      {cover.author && <a className="country-cover-credit" href={cover.source} target="_blank" rel="noopener noreferrer" title={`${cover.author} · ${cover.license}`}>{cover.author.slice(0, 24)}</a>}
      <figcaption className="sr-only">{cover.label} – {countryName(country, l)} · <a href={cover.licenseUrl}>{cover.license}</a></figcaption></figure> : <div className="aspect-[16/9] w-full bg-primary/80" />}
    <div className="grid gap-1 px-5 py-4"><p className="text-xs font-semibold tracking-[0.2em] opacity-80">{uiCopy.u_f42560ab5e}</p>
      <h1 className="flex items-center gap-3 text-3xl font-bold leading-tight"><CountryFlag code={country} language={l} />{countryName(country, l)}</h1>
      <p className="opacity-90">{tx(l, "Your own journey.", uiCopy.u_2df611c7a7)}</p></div></div>;
}

export function SmartJourney({ initialCountry, onSaved }: { initialCountry: string | null; onSaved: () => void }) {
 const uiCopy = useUiCopy();

  const { user, language, noteGpsCountry } = useMekong(); const l: L = language === "vi" ? "vi" : "en";
  const today = todayIso();
  const addDays = (s: string, n: number) => iso(new Date(parse(s).getTime() + n * 86400000));
  const [destination, setDestination] = useState(initialCountry ?? "");
  const [origin, setOrigin] = useState("VN");
  const [askLocation, setAskLocation] = useState(false), [detecting, setDetecting] = useState(false);
  const manual = useRef(false), wantGps = useRef(false), fallback = useRef<{ ip: string | null; saved: string | null }>({ ip: null, saved: null });
  const gps = useDiscoveryLocation(), ipCountry = useServerFn(requestCountry), reverse = useServerFn(findWeatherLocation);
  useEffect(() => {
    let saved: string | null = null, asked = false;
    try { saved = localStorage.getItem(ORIGIN_KEY); asked = localStorage.getItem(LOCATION_ASKED_KEY) === "1"; } catch { /* storage unavailable */ }
    fallback.current.saved = saved; setOrigin(pickOrigin({ saved }));
    void ipCountry().then(r => { fallback.current.ip = r.country; if (!manual.current && !wantGps.current) setOrigin(pickOrigin(fallback.current)); }).catch(() => {});
    if (!asked) { setAskLocation(true); return; }
    // Re-detect silently only when the browser already granted location; otherwise never prompt again by itself.
    void navigator.permissions?.query({ name: "geolocation" as PermissionName }).then(p => { if (p.state === "granted") detectOrigin(); }).catch(() => {});
  }, []);
  // Country only: the transient consented position is reverse-geocoded and never stored.
  useEffect(() => {
    if (!wantGps.current || !gps.position) return;
    wantGps.current = false;
    void reverse({ data: { q: `${gps.position.latitude.toFixed(4)}, ${gps.position.longitude.toFixed(4)}`, language: l } })
      .then(r => { const c = r.rows[0]?.country_code ?? null; noteGpsCountry(c); if (!manual.current) setOrigin(pickOrigin({ gps: c, ...fallback.current })); })
      .catch(() => {}).finally(() => setDetecting(false));
  }, [gps.position]);
  useEffect(() => { if (detecting && !gps.locating && !gps.position && !wantGps.current) setDetecting(false); }, [gps.locating]);
  function detectOrigin() { manual.current = false; wantGps.current = true; setDetecting(true); gps.locate(); }
  function answerLocation(allow: boolean) { setAskLocation(false); try { localStorage.setItem(LOCATION_ASKED_KEY, "1"); } catch { /* storage unavailable */ } if (allow) detectOrigin(); }
  const [start, setStart] = useState(addDays(today, 14)), [end, setEnd] = useState(addDays(today, 19));
  const [travelers, setTravelers] = useState(2), [style, setStyle] = useState<DesignInput["style"]>("comfort"), [interests, setInterests] = useState<DesignInput["interests"]>(["nature", "food"]);
  const [busy, setBusy] = useState(false), [result, setResult] = useState<StoredAiPlan | null>(null), [limitMsg, setLimitMsg] = useState(""), [failed, setFailed] = useState(false);
  const design = useServerFn(designJourney); const resultRef = useRef<HTMLDivElement>(null);
  const chooseOrigin = (c: string) => { manual.current = true; wantGps.current = false; setOrigin(c); try { localStorage.setItem(ORIGIN_KEY, c); } catch { /* storage unavailable */ } };
  const changeStart = (s: string) => { setStart(s); if (end < s) setEnd(s); else if (tripLength(s, end).days > AI_MAX_DAYS) setEnd(addDays(s, AI_MAX_DAYS - 1)); };
  async function submit() {
    if (!interests.length) { toast.error(tx(l, "Choose at least one experience", uiCopy.u_51231fd16a)); return; }
    const input: DesignInput = { destination, origin, start_date: start, end_date: end, travelers, style, interests, language: l };
    setBusy(true); setLimitMsg(""); setFailed(false);
    try {
      const r = await design({ data: input });
      if (r.plan) { setResult({ plan: r.plan, input }); requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth" })); }
      else if (r.error === "limit") setLimitMsg(tx(l, "You have used all 5 designs today, please come back tomorrow.", uiCopy.u_765970acd3));
      else setFailed(true);
    } catch { setFailed(true); } finally { setBusy(false); }
  }
  if (!destination) return <section className="grid gap-3 rounded-[1.25rem] border p-5"><p className="text-xs font-semibold tracking-[0.2em] text-primary">{uiCopy.u_f42560ab5e}</p><h1 className="text-2xl font-bold">{tx(l, "Where are you going?", uiCopy.u_25b95b3775)}</h1><CountryPicker l={l} value="" onChange={setDestination} label={tx(l, uiCopy.u_8dc001232f, uiCopy.u_8dc001232f)} /></section>;
  return <div className="mx-auto grid w-full max-w-xl gap-5">
    <Hero country={destination} l={l} />
    <section className="grid gap-5 rounded-[1.25rem] border bg-card p-5">
      <div className="grid gap-1.5"><span className="text-sm font-medium">{tx(l, uiCopy.u_d6f4c3ffcd, uiCopy.u_d6f4c3ffcd)}</span>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><CountryPicker l={l} value={origin} onChange={chooseOrigin} label={tx(l, uiCopy.u_d6f4c3ffcd, uiCopy.u_d6f4c3ffcd)} />
          <Button type="button" variant="outline" className="h-12 rounded-[0.9rem] px-3" disabled={detecting} onClick={detectOrigin} aria-label={tx(l, uiCopy.u_1b2c3bc400, uiCopy.u_1b2c3bc400)}><LocateFixed className={detecting ? "animate-pulse" : ""} /><span className="hidden min-[400px]:inline">{tx(l, uiCopy.u_1b2c3bc400, uiCopy.u_1b2c3bc400)}</span></Button></div>
        {askLocation && <div role="dialog" aria-label={tx(l, uiCopy.u_c20117e278, uiCopy.u_c20117e278)} className="grid gap-2 rounded-[0.9rem] border bg-muted/50 p-3 text-sm">
          <p>{tx(l, "Allow location to pick your departure country automatically? Only the country is used; your exact position is never saved.", uiCopy.u_8be9dd787b)}</p>
          <div className="flex gap-2"><Button type="button" size="sm" onClick={() => answerLocation(true)}>{tx(l, uiCopy.u_66b3fd3db3, uiCopy.u_66b3fd3db3)}</Button><Button type="button" size="sm" variant="ghost" onClick={() => answerLocation(false)}>{tx(l, uiCopy.u_fe71eacd2b, uiCopy.u_fe71eacd2b)}</Button></div></div>}</div>
      <div className="grid grid-cols-2 gap-3"><DateField l={l} label={tx(l, uiCopy.u_a8810ebab2, uiCopy.u_ff25ff3f45)} value={start} onChange={changeStart} min={today} /><DateField l={l} label={tx(l, uiCopy.u_0febcc62b0, uiCopy.u_0febcc62b0)} value={end} onChange={setEnd} min={start} max={addDays(start, AI_MAX_DAYS - 1)} /></div>
      <p className="flex items-center justify-center gap-2 font-semibold text-primary" data-testid="trip-length"><CalendarIcon size={16} />{lengthLabel(l, start, end)}</p>
      <hr />
      <div className="flex items-center justify-between"><span className="font-medium">{tx(l, uiCopy.u_87045ddd36, uiCopy.u_87045ddd36)}</span><div className="flex items-center gap-3">
        <Button type="button" variant="outline" size="icon" className="size-12 rounded-full" aria-label={tx(l, uiCopy.u_14b317574b, uiCopy.u_14b317574b)} disabled={travelers <= 1} onClick={() => setTravelers(t => t - 1)}><Minus /></Button>
        <span className="w-8 text-center text-xl font-bold" aria-live="polite">{travelers}</span>
        <Button type="button" variant="outline" size="icon" className="size-12 rounded-full" aria-label={tx(l, uiCopy.u_0f1fd1a2ae, uiCopy.u_0f1fd1a2ae)} disabled={travelers >= 20} onClick={() => setTravelers(t => t + 1)}><Plus /></Button></div></div>
      <div className="grid gap-2"><span className="font-medium">{tx(l, uiCopy.u_c7f142b9be, uiCopy.u_c7f142b9be)}</span><div className="grid grid-cols-3 gap-2">{STYLES.map(s => <button type="button" key={s.id} aria-pressed={style === s.id} onClick={() => setStyle(s.id)} className={cn("grid min-h-20 place-items-center gap-1 rounded-[0.9rem] border p-2 text-sm font-medium", style === s.id ? "border-primary bg-primary text-primary-foreground" : "bg-muted/50")}><s.icon size={22} />{l === "vi" ? s.vi : s.en}</button>)}</div></div>
      <div className="grid gap-2"><span className="font-medium">{tx(l, "What do you enjoy?", uiCopy.u_d232ea934f)}</span><div className="flex flex-wrap gap-2">{AI_INTERESTS.map(id => { const [Icon, en, vi] = INTERESTS[id]; const on = interests.includes(id); return <button type="button" key={id} aria-pressed={on} onClick={() => setInterests(v => on ? v.filter(x => x !== id) : [...v, id])} className={cn("flex min-h-12 items-center gap-2 rounded-full border px-4 text-sm font-medium", on ? "border-primary bg-primary text-primary-foreground" : "bg-muted/50")}><Icon size={16} />{l === "vi" ? vi : en}</button>; })}</div></div>
      {user ? <Button type="button" disabled={busy || !interests.length} onClick={() => void submit()} className="h-14 w-full rounded-[0.9rem] bg-black text-base text-white hover:bg-black/85"><Sparkles />{busy ? tx(l, uiCopy.u_8585fcd191, uiCopy.u_8585fcd191) : tx(l, "AI designs my journey", uiCopy.u_ce0eead152)}</Button> : <PiSignInButton />}
      {failed && !busy && <div role="alert" className="grid gap-2 rounded-[0.9rem] border border-destructive/40 bg-destructive/5 p-3 text-center text-sm"><p>{tx(l, "AI could not finish this journey design. Your daily design was not used — please try again.", uiCopy.u_748d524556)}</p><Button type="button" variant="outline" onClick={() => void submit()}>{tx(l, uiCopy.u_e353f2f3d3, uiCopy.u_e353f2f3d3)}</Button></div>}
      {limitMsg && <p role="status" className="rounded-[0.9rem] bg-muted p-3 text-center text-sm">{limitMsg}</p>}
      <p className="text-center text-xs text-muted-foreground">{tx(l, "AI will suggest the itinerary, costs and what to prepare.", uiCopy.u_b324f27fcb)}</p>
    </section>
    {result && <div ref={resultRef}><AiPlanResult stored={result} onRedesign={() => { setResult(null); window.scrollTo({ top: 0, behavior: "smooth" }); }} onSaved={onSaved} /></div>}
  </div>;
}

const MODE_ICON = { flight: Plane, train: TrainFront, bus: BusFront, ferry: Ship, car: Car } as const;
const TIME: Record<AiPlan["days"][number]["items"][number]["time"], [typeof Sun, string, string]> = { morning: [Sun, UI_COPY.en.u_55942c051e, UI_COPY.vi.u_55942c051e], afternoon: [CloudSun, UI_COPY.en.u_c056517ab8, UI_COPY.vi.u_c056517ab8], evening: [Moon, UI_COPY.en.u_ca1dd55d70, UI_COPY.vi.u_ca1dd55d70] };

export function AiPlanResult({ stored, onRedesign, onSaved, onEdit }: { stored: StoredAiPlan; onRedesign?: () => void; onSaved?: () => void; onEdit?: () => void }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(); const l: L = language === "vi" ? "vi" : "en"; const { plan, input } = stored;
  const save = useServerFn(saveMyJourney); const [saving, setSaving] = useState(false);
  const money = (n: number) => <Money amount={n} currency={plan.costs.currency} />;
  const style = STYLES.find(s => s.id === input.style);
  const travel = plan.getting_there, [chosen, setChosen] = useState(travel?.recommended.index ?? 0);
  const totals = planTotals(plan, input.travelers, chosen);
  async function saveTrip() { setSaving(true); try { await save({ data: planToJourney(plan, input) }); toast.success(tx(l, "Saved to My Trip", uiCopy.u_691410e263)); onSaved?.(); } catch (e) { toast.error(e instanceof Error ? e.message : uiCopy.u_d290780737); } finally { setSaving(false); } }
  const cats: [keyof AiPlan["costs"]["per_person"], string, string][] = [["flights", uiCopy.u_147629e1ef, uiCopy.u_147629e1ef], ["accommodation", uiCopy.u_0d3967bec1, uiCopy.u_0d3967bec1], ["food", uiCopy.u_8c0f1f4e10, uiCopy.u_a76a975787], ["transport", "Local transport", uiCopy.u_df434ae067], ["tickets", "Tickets", uiCopy.u_c3cba6862a], ["other", uiCopy.u_5b8a28abf8, uiCopy.u_5b8a28abf8]];
  const card = "rounded-[1.25rem] border bg-card p-4";
  return <section className="grid gap-4" aria-label={tx(l, "AI journey", uiCopy.u_5e6046af80)}>
    <div className={card}><p className="text-xs font-semibold tracking-[0.2em] text-primary">{uiCopy.u_a5ebd8687e}</p><h2 className="mt-1 text-2xl font-bold">{plan.title}</h2><p className="mt-1 text-muted-foreground">{plan.summary}</p>
      <p className="mt-2 text-sm font-medium">{lengthLabel(l, input.start_date, input.end_date)} · {input.travelers} {tx(l, uiCopy.u_0021a30f3e, uiCopy.u_0021a30f3e)} · {style ? (l === "vi" ? style.vi : style.en) : ""}</p></div>
    <Tabs defaultValue="plan"><TabsList className={cn("grid h-12 w-full rounded-[0.9rem]", travel ? "grid-cols-4" : "grid-cols-3")}><TabsTrigger value="plan">{tx(l, uiCopy.u_02e08aabcc, uiCopy.u_02e08aabcc)}</TabsTrigger>{travel && <TabsTrigger value="travel">{tx(l, uiCopy.u_df434ae067, uiCopy.u_df434ae067)}</TabsTrigger>}<TabsTrigger value="costs">{tx(l, uiCopy.u_3c4531105c, uiCopy.u_3c4531105c)}</TabsTrigger><TabsTrigger value="prepare">{tx(l, "Prepare", uiCopy.u_021c6e1c4d)}</TabsTrigger></TabsList>
      <TabsContent value="plan" className="grid gap-3">{plan.days.map(d => <article key={d.day} className={card}><h3 className="font-bold">{tx(l, uiCopy.u_368c457574, uiCopy.u_368c457574)} {d.day} · {format(parse(d.date), "dd/MM")}</h3>{d.theme && <p className="text-sm text-muted-foreground">{d.theme}</p>}
        <ul className="mt-3 grid gap-3">{d.items.map((it, i) => { const [Icon, en, vi] = TIME[it.time]; return <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3"><span className="grid size-10 place-items-center rounded-full bg-muted"><Icon size={18} /></span><div className="min-w-0"><p className="text-xs uppercase text-muted-foreground">{l === "vi" ? vi : en}</p><p className="font-semibold">{it.name}</p><p className="text-sm">{it.description}</p><div className="mt-1 flex flex-wrap gap-2 text-xs">{it.transport && <span className="flex items-center gap-1 rounded-full bg-muted px-2 py-1"><Bus size={12} />{it.transport}</span>}{it.est_cost_per_person != null && <span className="rounded-full bg-muted px-2 py-1">~{money(it.est_cost_per_person)}</span>}</div></div></li>; })}</ul></article>)}</TabsContent>
      {travel && <TabsContent value="travel" className="grid gap-3">
        {travel.options.map((o, i) => { const Icon = MODE_ICON[o.mode]; const best = i === travel.recommended.index; return <button type="button" key={i} aria-pressed={chosen === i} onClick={() => setChosen(i)} className={cn(card, "grid gap-2 text-left", chosen === i && "border-primary ring-2 ring-primary")}>
          <div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-muted"><Icon size={20} /></span><div className="min-w-0 flex-1"><p className="font-semibold">{o.route}</p><p className="text-sm text-muted-foreground">{o.duration} · {o.transfers === 0 ? tx(l, uiCopy.u_368018b409, uiCopy.u_368018b409) : tx(l, `${o.transfers} transfer${o.transfers > 1 ? "s" : ""}`, formatUi(uiCopy.u_3da0d62c05, [o.transfers]))}</p></div>
            {best && <span className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">{tx(l, "Best fit", uiCopy.u_775646a9fc)}</span>}</div>
          <p className="font-bold">~{money(o.est_cost_per_person)} <span className="text-sm font-normal text-muted-foreground">/ {tx(l, "person", uiCopy.u_0021a30f3e)}</span></p>
          {o.note && <p className="text-sm">{o.note}</p>}
          {best && travel.recommended.reason && <p className="text-sm text-primary">{travel.recommended.reason}</p>}
        </button>; })}
        <RouteAgents trip={{ origin: input.origin, destination: input.destination, start_date: input.start_date, end_date: input.end_date, travelers: input.travelers, option: travel.options[chosen]?.route ?? "" }} />
        {travel.local_transport && <div className={card}><h3 className="font-bold">{tx(l, "Getting around", uiCopy.u_36dbb536c4)}</h3><p className="text-sm">{travel.local_transport}</p></div>}
        <p className="text-xs text-muted-foreground">{tx(l, "Tap an option to use it in the cost total. Check schedules and fares with the operator.", uiCopy.u_a6cd2d1ade)}</p>
      </TabsContent>}
      <TabsContent value="costs"><div className={card}><table className="w-full text-sm"><tbody>{cats.map(([k, en, vi]) => <tr key={k} className="border-b"><td className="py-2">{k === "flights" && travel ? tx(l, "Getting there", uiCopy.u_2d44d95ffd) : l === "vi" ? vi : en}</td><td className="py-2 text-right">{money(k === "flights" ? totals.travel : plan.costs.per_person[k])}</td></tr>)}
        <tr className="font-bold"><td className="py-2">{tx(l, uiCopy.u_8e6ee0fc15, uiCopy.u_8e6ee0fc15)}</td><td className="py-2 text-right">{money(totals.perPerson)}</td></tr>
        <tr className="font-bold text-primary"><td className="py-2">{tx(l, `Group (${input.travelers})`, formatUi(uiCopy.u_97d1b4679d, [input.travelers]))}</td><td className="py-2 text-right">{money(totals.group)}</td></tr></tbody></table>
        {plan.costs.notes && <p className="mt-2 text-sm">{plan.costs.notes}</p>}<p className="mt-2 text-xs text-muted-foreground">{tx(l, "Reference estimate; actual prices may differ.", uiCopy.u_802d4b9939)}</p></div></TabsContent>
      <TabsContent value="prepare" className="grid gap-3">
        <div className={card}><h3 className="font-bold">{uiCopy.u_3bb4f3b3dd}</h3><p className="text-sm">{plan.prepare.visa}</p><p className="mt-1 text-xs text-muted-foreground">{tx(l, "Always confirm with the official embassy or immigration website.", uiCopy.u_79f1d2739b)}</p></div>
        <div className={card}><h3 className="font-bold">{tx(l, uiCopy.u_a517b7a201, uiCopy.u_a517b7a201)}</h3><p className="text-sm">{plan.prepare.weather}</p></div>
        <div className={card}><h3 className="font-bold">{tx(l, uiCopy.u_486c17cdab, uiCopy.u_486c17cdab)}</h3><ul className="mt-2 grid gap-2">{plan.prepare.packing.map((p, i) => <li key={i}><label className="flex min-h-10 items-center gap-3 text-sm"><Checkbox />{p}</label></li>)}</ul></div>
        <div className={card}><h3 className="font-bold">{tx(l, "Money", uiCopy.u_42d00a8fe2)}</h3><p className="text-sm">{plan.prepare.money}</p></div>
        <div className={card}><h3 className="font-bold">{tx(l, uiCopy.u_181a6457f9, uiCopy.u_181a6457f9)}</h3><ul className="list-disc pl-5 text-sm">{plan.prepare.culture_tips.map((p, i) => <li key={i}>{p}</li>)}</ul></div>
        <div className={card}><h3 className="font-bold">{tx(l, uiCopy.u_77c4a7f54b, uiCopy.u_77c4a7f54b)}</h3><ul className="list-disc pl-5 text-sm">{plan.prepare.safety.map((p, i) => <li key={i}>{p}</li>)}</ul></div>
      </TabsContent></Tabs>
    {onSaved && <Button className="h-12 w-full rounded-[0.9rem]" disabled={saving} onClick={() => void saveTrip()}><Save />{tx(l, "Save to My Trip", uiCopy.u_9322ca3091)}</Button>}
    {onEdit && <Button className="h-12 w-full rounded-[0.9rem]" onClick={onEdit}><Pencil />{tx(l, uiCopy.u_0963749f2c, uiCopy.u_b59e6523fc)}</Button>}
    {onRedesign && <Button variant="outline" className="h-12 w-full rounded-[0.9rem]" onClick={onRedesign}><RotateCcw />{tx(l, uiCopy.u_231f96dc2b, uiCopy.u_231f96dc2b)}</Button>}
    <p className="text-center text-xs text-muted-foreground">{tx(l, "Suggested by AI – please double-check before booking services.", uiCopy.u_b81092da67)}</p>
  </section>;
}
