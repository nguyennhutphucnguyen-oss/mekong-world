import { z } from "zod";
import type { DayHours } from "./business-templates";
export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type DayKey = typeof DAY_KEYS[number];
export type Shift = { open: string; close: string };
export type DaySchedule = { closed: boolean; all_day: boolean; shifts: Shift[] };
export type WeekSchedule = { v: 2; tz: string; days: Record<DayKey, DaySchedule>; holidays: string[] };
const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const weekScheduleSchema = z.object({ v: z.literal(2), tz: z.string().min(1).max(64), days: z.record(z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]), z.object({ closed: z.boolean(), all_day: z.boolean(), shifts: z.array(z.object({ open: hm, close: hm })).max(3) })), holidays: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(60) });
export const DAY_NAMES_VI: Record<DayKey, string> = { mon: "Thứ 2", tue: "Thứ 3", wed: "Thứ 4", thu: "Thứ 5", fri: "Thứ 6", sat: "Thứ 7", sun: "Chủ nhật" };
export const DAY_NAMES_EN: Record<DayKey, string> = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const isOvernight = (s: Shift) => mins(s.close) <= mins(s.open);
const open = (shifts: Shift[] = [{ open: "08:00", close: "22:00" }]): DaySchedule => ({ closed: false, all_day: false, shifts });
export function preset(kind: "week" | "weekdays" | "24/7", tz: string): WeekSchedule {
  const days = Object.fromEntries(DAY_KEYS.map(k => [k, kind === "24/7" ? { closed: false, all_day: true, shifts: [] } : kind === "weekdays" && (k === "sat" || k === "sun") ? { closed: true, all_day: false, shifts: [] } : open()])) as Record<DayKey, DaySchedule>;
  return { v: 2, tz, days, holidays: [] };
}
/** Converts the legacy one-shift-per-day record. */
export function fromLegacy(h: Partial<Record<string, DayHours>>, tz: string): WeekSchedule {
  const s = preset("week", tz);
  for (const k of DAY_KEYS) { const d = h[k]; if (!d) continue; s.days[k] = d.mode === "closed" ? { closed: true, all_day: false, shifts: [] } : d.mode === "24h" ? { closed: false, all_day: true, shifts: [] } : open(d.open && d.close ? [{ open: d.open, close: d.close }] : undefined); }
  return s;
}
export function toLegacy(s: WeekSchedule): Partial<Record<string, DayHours>> {
  return Object.fromEntries(DAY_KEYS.map(k => { const d = s.days[k]; return [k, d.closed ? { mode: "closed" } : d.all_day ? { mode: "24h" } : { mode: "open", ...(d.shifts[0] ? { open: d.shifts[0].open, close: d.shifts[d.shifts.length - 1]!.close } : {}) }] as [string, DayHours]; }));
}
/** Inline validation: end ≠ start and no overlapping shifts (overnight shifts run past midnight). */
export function dayProblem(d: DaySchedule): "same" | "overlap" | "empty" | null {
  if (d.closed || d.all_day) return null;
  if (!d.shifts.length) return "empty";
  if (d.shifts.some(s => s.open === s.close)) return "same";
  const r = d.shifts.map(s => [mins(s.open), isOvernight(s) ? mins(s.close) + 1440 : mins(s.close)] as const).sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < r.length; i++) if (r[i]![0] < r[i - 1]![1]) return "overlap";
  return null;
}
export const scheduleValid = (s: WeekSchedule) => DAY_KEYS.every(k => !dayProblem(s.days[k]));
/** 24h in Vietnamese; 12h only for English. */
export function formatTime(t: string, en: boolean) { if (!en) return t; const h = Number(t.slice(0, 2)); return `${h % 12 || 12}:${t.slice(3)} ${h < 12 ? "AM" : "PM"}`; }
function localParts(now: Date, tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now).map(x => [x.type, x.value]));
  return { day: (p["weekday"] ?? "Mon").toLowerCase().slice(0, 3) as DayKey, min: Number(p["hour"]) * 60 + Number(p["minute"]), date: `${p["year"]}-${p["month"]}-${p["day"]}` };
}
const addDays = (date: string, n: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export type OpenStatus = { open: boolean; closesAt?: string; opensAt?: string; opensIn?: number; allDay?: boolean };
/** Open-now status in the business timezone; opensIn = days ahead (0 today, 1 tomorrow…). */
export function openStatus(s: WeekSchedule, now = new Date()): OpenStatus {
  const { day, min, date } = localParts(now, s.tz), idx = DAY_KEYS.indexOf(day);
  const at = (i: number) => s.days[DAY_KEYS[((idx + i) % 7 + 7) % 7]!];
  const isHoliday = (i: number) => s.holidays.includes(addDays(date, i));
  const today = at(0), yday = at(-1);
  if (!isHoliday(0) && !today.closed && today.all_day) return { open: true, allDay: true };
  if (!isHoliday(-1) && !yday.closed && !yday.all_day) for (const sh of yday.shifts) if (isOvernight(sh) && min < mins(sh.close)) return { open: true, closesAt: sh.close };
  if (!isHoliday(0) && !today.closed) for (const sh of today.shifts) if (min >= mins(sh.open) && (isOvernight(sh) || min < mins(sh.close))) return { open: true, closesAt: sh.close };
  for (let i = 0; i < 8; i++) { const d = at(i); if (isHoliday(i) || d.closed) continue; if (d.all_day) return { open: false, opensAt: "00:00", opensIn: i };
    const next = d.shifts.map(x => x.open).sort().find(o => i > 0 || mins(o) > min); if (next) return { open: false, opensAt: next, opensIn: i }; }
  return { open: false };
}
export function browserTimeZone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Ho_Chi_Minh"; } catch { return "Asia/Ho_Chi_Minh"; } }
