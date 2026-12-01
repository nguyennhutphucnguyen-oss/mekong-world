import { useEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { DAY_KEYS, DAY_NAMES_EN, DAY_NAMES_VI, dayProblem, formatTime, isOvernight, preset, type DayKey, type DaySchedule, type Shift, type WeekSchedule } from "@/lib/mekong/opening-hours";

import { HOURS_COPY as T } from "@/lib/mekong/hours-copy";
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0")), MINS = ["00", "15", "30", "45"];

function Wheel({ items, value, onChange, label }: { items: string[]; value: string; onChange: (v: string) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null), ROW = 40;
  useEffect(() => { const i = items.indexOf(value); if (ref.current && i >= 0) ref.current.scrollTop = i * ROW; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ref} className="time-wheel" role="listbox" aria-label={label} onScroll={e => { const i = Math.round(e.currentTarget.scrollTop / ROW); const v = items[Math.min(items.length - 1, Math.max(0, i))]!; if (v !== value) onChange(v); }}>
    <div style={{ height: ROW * 2 }} />{items.map(v => <button type="button" role="option" aria-selected={v === value} key={v} className={v === value ? "on" : ""} onClick={e => { onChange(v); e.currentTarget.parentElement!.scrollTo({ top: items.indexOf(v) * ROW, behavior: "smooth" }); }}>{v}</button>)}<div style={{ height: ROW * 2 }} />
  </div>;
}
function TimeSheet({ shift, en, onSave, onClose }: { shift: Shift; en: boolean; onSave: (s: Shift) => void; onClose: () => void }) {
  const t = T[en ? "en" : "vi"], [s, setS] = useState(shift);
  const part = (k: keyof Shift, i: 0 | 1) => s[k].split(":")[i]!, put = (k: keyof Shift, i: 0 | 1, v: string) => setS(p => { const a = p[k].split(":"); a[i] = v; return { ...p, [k]: a.join(":") }; });
  return <Sheet open onOpenChange={o => !o && onClose()}><SheetContent side="bottom" className="rounded-t-2xl"><SheetHeader><SheetTitle>{formatTime(s.open, en)} – {formatTime(s.close, en)}{isOvernight(s) ? ` (${t.nextDay.replace("{0}", formatTime(s.close, en))})` : ""}</SheetTitle></SheetHeader>
    <div className="grid grid-cols-2 gap-4 py-4">{(["open", "close"] as const).map(k => <div key={k} className="grid gap-2 text-center"><small className="text-muted-foreground">{k === "open" ? t.start : t.end}</small>
      <div className="time-wheels"><Wheel items={HOURS} value={part(k, 0)} label={`${k} hour`} onChange={v => put(k, 0, v)} /><span>:</span><Wheel items={MINS} value={MINS.includes(part(k, 1)) ? part(k, 1) : "00"} label={`${k} minute`} onChange={v => put(k, 1, v)} /></div></div>)}</div>
    <Button className="w-full" onClick={() => { onSave(s); onClose(); }}>{t.done}</Button></SheetContent></Sheet>;
}

export function OpeningHoursEditor({ value, onChange, en }: { value: WeekSchedule; onChange: (v: WeekSchedule) => void; en: boolean }) {
  const t = T[en ? "en" : "vi"], names = en ? DAY_NAMES_EN : DAY_NAMES_VI;
  const [mode, setMode] = useState<"week" | "weekdays" | "24/7" | "custom">("custom"), [edit, setEdit] = useState<{ day: DayKey; i: number } | null>(null), [touched, setTouched] = useState<DayKey | null>(null), [date, setDate] = useState("");
  const putDay = (k: DayKey, d: DaySchedule) => { setTouched(k); onChange({ ...value, days: { ...value.days, [k]: d } }); };
  const chip = (k: typeof mode, label: string) => <button type="button" className={`hours-chip ${mode === k ? "on" : ""}`} aria-pressed={mode === k} onClick={() => { setMode(k); if (k !== "custom") onChange({ ...preset(k, value.tz), holidays: value.holidays }); }}>{label}</button>;
  return <div className="grid gap-3">
    <div className="flex flex-wrap gap-2">{chip("week", t.week)}{chip("weekdays", t.weekdays)}{chip("24/7", t.allWeek)}{chip("custom", t.custom)}</div>
    {DAY_KEYS.map((k, idx) => { const d = value.days[k], err = dayProblem(d);
      return <div key={k} className="hours-day">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><strong className="truncate">{names[k]}</strong>
          <label className="flex items-center gap-2 text-sm"><span className={d.closed ? "text-muted-foreground" : "text-primary"}>{d.closed ? t.closed : t.open}</span><Switch checked={!d.closed} aria-label={`${names[k]} ${t.open}`} onCheckedChange={v => { setMode("custom"); putDay(k, { ...d, closed: !v, shifts: v && !d.shifts.length ? [{ open: "08:00", close: "22:00" }] : d.shifts }); }} /></label></div>
        {!d.closed && <div className="mt-2 grid gap-2">
          {!d.all_day && d.shifts.map((s, i) => <div key={i} className="flex items-center gap-2"><button type="button" className="hours-pill" onClick={() => setEdit({ day: k, i })}>{formatTime(s.open, en)} – {formatTime(s.close, en)}</button>
            {isOvernight(s) && <small className="text-muted-foreground">{t.nextDay.replace("{0}", formatTime(s.close, en))}</small>}
            {d.shifts.length > 1 && <button type="button" aria-label="Remove shift" onClick={() => putDay(k, { ...d, shifts: d.shifts.filter((_, j) => j !== i) })}><X size={16} /></button>}</div>)}
          <div className="flex flex-wrap items-center gap-3 text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={d.all_day} onChange={e => { setMode("custom"); putDay(k, { ...d, all_day: e.target.checked }); }} />{t.h24}</label>
            {!d.all_day && d.shifts.length < 3 && <button type="button" className="text-primary" onClick={() => { const last = d.shifts[d.shifts.length - 1]; putDay(k, { ...d, shifts: [...d.shifts, { open: last?.close ?? "16:00", close: "22:00" }] }); }}>{t.addShift}</button>}
            {idx > 0 && <button type="button" className="text-primary" onClick={() => { setMode("custom"); putDay(k, structuredClone(value.days[DAY_KEYS[idx - 1]!])); }}>{t.copyPrev}</button>}</div>
          {err && <p role="alert" className="text-sm text-destructive">{t[err]}</p>}
        </div>}
        {touched === k && <button type="button" className="mt-2 text-sm font-medium text-primary" onClick={() => { onChange({ ...value, days: Object.fromEntries(DAY_KEYS.map(x => [x, structuredClone(d)])) as WeekSchedule["days"] }); setTouched(null); }}>{t.applyAll}</button>}
      </div>; })}
    <details className="hours-day"><summary className="cursor-pointer text-sm font-medium">{t.holidays}{value.holidays.length ? ` (${value.holidays.length})` : ""}</summary>
      <div className="mt-2 flex gap-2"><input type="date" className="rounded-lg border border-border bg-background px-2 py-1.5 text-sm" value={date} onChange={e => setDate(e.target.value)} /><Button type="button" variant="outline" size="sm" disabled={!date || value.holidays.includes(date)} onClick={() => { onChange({ ...value, holidays: [...value.holidays, date].sort() }); setDate(""); }}><Plus size={14} />{t.addDate}</Button></div>
      <div className="mt-2 flex flex-wrap gap-2">{value.holidays.map(h => <span key={h} className="hours-chip on">{h}<button type="button" aria-label="Remove" onClick={() => onChange({ ...value, holidays: value.holidays.filter(x => x !== h) })}><X size={12} /></button></span>)}</div></details>
    <small className="text-muted-foreground">{t.tz}: {value.tz}</small>
    {edit && <TimeSheet en={en} shift={value.days[edit.day].shifts[edit.i]!} onClose={() => setEdit(null)} onSave={s => { setMode("custom"); const d = value.days[edit.day]; putDay(edit.day, { ...d, shifts: d.shifts.map((x, j) => j === edit.i ? s : x) }); }} />}
  </div>;
}
