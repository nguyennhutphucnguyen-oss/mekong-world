import { useState } from "react";
import { Check, Minus, Plus, Star } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { FieldSpec } from "@/lib/mekong/business-templates";
import { CHOICE_COPY } from "@/lib/mekong/hours-copy";
import { formatFiat, PI_MAX_AGE_MS, type RateSnapshot } from "@/lib/mekong/money";
import { parseRates } from "@/lib/mekong/pricing";
import { useRates } from "./money";
import { useMekong } from "./context";

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
const lbl = (o: readonly [string, string, string], en: boolean) => en ? o[2] : o[1];

/** Numeric stepper with a numeric keypad input. */
export function Stepper({ value, onChange, step = 1, min = 0, max = 100000, label, decimal }: { value: number | undefined; onChange: (v: number | undefined) => void; step?: number; min?: number; max?: number; label: string; decimal?: boolean }) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 100) / 100)));
  return <div className="bw-stepper"><button type="button" aria-label={`${label} −`} disabled={(value ?? min) <= min} onClick={() => set((value ?? min) - step)}><Minus size={18} /></button>
    <Input className="bw-input text-center" inputMode={decimal ? "decimal" : "numeric"} aria-label={label} value={value ?? ""} onChange={e => { const t = e.target.value.replace(",", "."); onChange(t === "" ? undefined : Number.isFinite(Number(t)) ? Math.min(max, Number(t)) : value); }} />
    <button type="button" aria-label={`${label} +`} disabled={(value ?? min) >= max} onClick={() => set((value ?? min - step) + step)}><Plus size={18} /></button></div>;
}
export const TIMES = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`);
export function TimeSelect({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const { language } = useMekong(), en = language === "en", f = (t: string) => { if (!en) return t; const h = Number(t.slice(0, 2)); return `${h % 12 || 12}:${t.slice(3)} ${h < 12 ? "AM" : "PM"}`; };
  return <select className="field-select bw-input" aria-label={label} value={value} onChange={e => onChange(e.target.value)}><option value="">—</option>{!TIMES.includes(value) && value && <option value={value}>{value}</option>}{TIMES.map(t => <option key={t} value={t}>{f(t)}</option>)}</select>;
}
export function StarPicker({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return <div className="flex gap-1" role="radiogroup" aria-label={label}>{[1, 2, 3, 4, 5].map(n => { const on = Number(value) >= n; return <button key={n} type="button" role="radio" aria-checked={value === String(n)} aria-label={`${n}★`} className="grid h-12 w-12 place-items-center" onClick={() => onChange(value === String(n) ? "" : String(n))}><Star size={28} className={on ? "fill-amber-400 text-amber-500" : "text-muted-foreground"} /></button>; })}</div>;
}
/** Multi-select chips (grouped or searchable), with an optional max and one custom "Khác…" tag stored as other:<text>. */
export function TagPicker({ spec, value, onChange, en }: { spec: FieldSpec; value: string[]; onChange: (v: string[]) => void; en: boolean }) {
  const c = CHOICE_COPY[en ? "en" : "vi"], opts = spec.options ?? [], max = spec.max ?? 99, full = value.length >= max;
  const [q, setQ] = useState(""), [open, setOpen] = useState(false), custom = value.find(v => v.startsWith("other:"));
  const [otherText, setOtherText] = useState(custom?.slice(6) ?? ""), [otherOn, setOtherOn] = useState(!!custom);
  const toggle = (k: string) => onChange(value.includes(k) ? value.filter(x => x !== k) : full ? value : [...value, k]);
  const chip = (o: readonly [string, string, string]) => { const on = value.includes(o[0]); return <button key={o[0]} type="button" aria-pressed={on} disabled={!on && full} className={`bw-chip${on ? " active" : ""}`} onClick={() => toggle(o[0])}>{on && <Check size={14} className="mr-1 inline" />}{lbl(o, en)}</button>; };
  const setOther = (t: string) => { setOtherText(t); const rest = value.filter(v => !v.startsWith("other:")); onChange(t.trim() ? [...rest, `other:${t.trim().slice(0, 50)}`] : rest); };
  const selected = opts.filter(o => value.includes(o[0]));
  return <div className="grid gap-3">
    {spec.max && <small className="bw-help">{c.max.replace("{0}", String(spec.max))} · {value.length}/{spec.max}</small>}
    {spec.search ? <><div className="bw-chips">{selected.map(chip)}<button type="button" className="bw-chip text-primary" onClick={() => setOpen(true)}>{c.add}</button></div>
      <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-2xl"><SheetHeader><SheetTitle>{en ? spec.en : spec.vi}</SheetTitle></SheetHeader>
        <Input className="my-3 bw-input" placeholder={c.search} aria-label={c.search} value={q} onChange={e => setQ(e.target.value)} />
        <ul className="divide-y divide-border">{opts.filter(o => !q || fold(`${o[1]} ${o[2]} ${o[0]}`).includes(fold(q))).map(o => <li key={o[0]}><button type="button" aria-pressed={value.includes(o[0])} className="grid min-h-12 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-left" onClick={() => toggle(o[0])}><span className="truncate">{lbl(o, en)} <small className="text-muted-foreground">{o[0]}</small></span>{value.includes(o[0]) && <Check size={18} className="text-primary" />}</button></li>)}</ul></SheetContent></Sheet></>
      : spec.groups ? spec.groups.map(g => <div key={g.vi}><p className="mb-1.5 text-xs font-semibold uppercase text-muted-foreground">{en ? g.en : g.vi}</p><div className="bw-chips">{opts.filter(o => g.keys.includes(o[0])).map(chip)}</div></div>)
      : <div className="bw-chips">{opts.map(chip)}</div>}
    {spec.other && <div className="grid gap-2"><button type="button" aria-pressed={otherOn} disabled={!otherOn && full} className={`bw-chip justify-self-start${otherOn ? " active" : ""}`} onClick={() => { if (otherOn) setOther(""); setOtherOn(!otherOn); }}>{c.other}</button>
      {otherOn && <Input className="bw-input" maxLength={50} placeholder={c.otherPh} value={otherText} onChange={e => setOther(e.target.value)} />}</div>}
  </div>;
}
type Band = { band?: string | undefined; from?: number | undefined; to?: number | undefined };
/** Price band chips plus an optional exact π range with a live fiat reference when the π price is fresh. */
export function BandPicker({ spec, value, onChange, en }: { spec: FieldSpec; value: Band; onChange: (v: Band) => void; en: boolean }) {
  const c = CHOICE_COPY[en ? "en" : "vi"], rates = useRates(), { localCurrency } = useMekong(), snap = rates.data as RateSnapshot;
  const piAt = snap?.pi_at ? Date.parse(snap.pi_at) : NaN, piUsd = snap?.pi_usd ?? null, fresh = !!piUsd && Number.isFinite(piAt) && Date.now() - piAt < PI_MAX_AGE_MS;
  const fx = parseRates(snap?.fiat)[localCurrency], ref = (pi?: number) => pi && fresh && fx ? formatFiat(pi * piUsd! * fx, localCurrency, en ? "en-US" : "vi-VN") : null;
  const bad = value.from !== undefined && value.to !== undefined && value.to < value.from;
  return <div className="grid gap-3"><div className="bw-chips" role="radiogroup">{spec.options?.map(o => <button key={o[0]} type="button" role="radio" aria-checked={value.band === o[0]} className={`bw-chip${value.band === o[0] ? " active" : ""}`} onClick={() => onChange({ ...value, band: o[0] })}>{lbl(o, en)}</button>)}</div>
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center gap-2 text-sm"><span>{c.from}</span><Input className="bw-input" inputMode="decimal" aria-label={`${c.from} π`} value={value.from ?? ""} onChange={e => onChange({ ...value, from: e.target.value === "" ? undefined : Number(e.target.value.replace(",", ".")) || 0 })} /><span>{c.to}</span><Input className="bw-input" inputMode="decimal" aria-label={`${c.to} π`} value={value.to ?? ""} onChange={e => onChange({ ...value, to: e.target.value === "" ? undefined : Number(e.target.value.replace(",", ".")) || 0 })} /><strong>π</strong></div>
    {(value.from || value.to) && (ref(value.from) || ref(value.to)) ? <small className="bw-help">≈ {[ref(value.from), ref(value.to)].filter(Boolean).join(" – ")}</small> : null}
    {bad && <p role="alert" className="text-sm text-destructive">{c.rangeBad}</p>}</div>;
}
/** Preset policies plus custom text; stores the preset label text so public pages read naturally. */
export function PolicyPicker({ spec, value, onChange, en }: { spec: FieldSpec; value: string; onChange: (v: string) => void; en: boolean }) {
  const c = CHOICE_COPY[en ? "en" : "vi"], presets = spec.options ?? [], match = presets.find(o => o[1] === value || o[2] === value), [custom, setCustom] = useState(!!value && !match);
  return <div className="grid gap-2"><div className="bw-chips" role="radiogroup">{presets.map(o => <button key={o[0]} type="button" role="radio" aria-checked={match?.[0] === o[0] && !custom} className={`bw-chip${match?.[0] === o[0] && !custom ? " active" : ""}`} onClick={() => { setCustom(false); onChange(lbl(o, en)); }}>{lbl(o, en).split(" — ")[0]}</button>)}
    <button type="button" role="radio" aria-checked={custom} className={`bw-chip${custom ? " active" : ""}`} onClick={() => { setCustom(true); if (match) onChange(""); }}>{c.custom}</button></div>
    {match && !custom && <small className="bw-help">{lbl(match, en)}</small>}
    {custom && <Textarea rows={3} maxLength={2000} placeholder={c.policyPh} value={value} onChange={e => onChange(e.target.value)} />}</div>;
}
