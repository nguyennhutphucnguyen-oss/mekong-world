import { useEffect, useState } from "react";
import { HOURS_STATUS } from "@/lib/mekong/hours-copy";
import { DAY_KEYS, DAY_NAMES_EN, DAY_NAMES_VI, formatTime, isOvernight, openStatus, type WeekSchedule } from "@/lib/mekong/opening-hours";
/** Public open-now line in the business timezone plus a collapsible weekly table. */
export function OpeningHoursSummary({ schedule, en }: { schedule: WeekSchedule; en: boolean }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(t); }, []);
  const st = now ? openStatus(schedule, now) : null, names = en ? DAY_NAMES_EN : DAY_NAMES_VI, f = (t: string) => formatTime(t, en);
  const c = HOURS_STATUS[en ? "en" : "vi"];
  const when = (i?: number) => !i ? "" : i === 1 ? c.tomorrow : ` ${names[DAY_KEYS[((now ?? new Date()).getDay() + 6 + i) % 7]!]}`;
  const line = !st ? "" : st.open ? (st.allDay ? c.open24 : `${c.closesAt} ${f(st.closesAt!)}`) : st.opensAt ? `${c.opensAt} ${f(st.opensAt)}${when(st.opensIn)}` : c.closed;
  return <details><summary className="cursor-pointer"><span className={st?.open ? "font-semibold text-primary" : "font-semibold text-destructive"}>{line}</span></summary>
    <table className="mt-2 w-full text-sm"><tbody>{DAY_KEYS.map(k => { const d = schedule.days[k]; return <tr key={k} className="border-t border-border"><td className="py-1.5 pr-3">{names[k]}</td><td className="py-1.5 text-right tabular-nums">
      {d.closed ? <span className="text-muted-foreground">{c.rest}</span> : d.all_day ? c.h24 : d.shifts.map(s => `${f(s.open)}–${f(s.close)}${isOvernight(s) ? c.nextDay : ""}`).join(", ")}</td></tr>; })}</tbody></table>
    {!!schedule.holidays.length && <p className="mt-2 text-sm text-muted-foreground">{c.special} {schedule.holidays.join(", ")}</p>}</details>;
}
/** Compact open-now label for headers (client-only time to avoid hydration drift). */
export function OpenNowLine({ schedule, en }: { schedule: WeekSchedule; en: boolean }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); }, []);
  if (!now) return null;
  const st = openStatus(schedule, now), c = HOURS_STATUS[en ? "en" : "vi"];
  return <span className={st.open ? "font-semibold text-primary" : "font-semibold text-destructive"}>{st.open ? (st.allDay ? c.open24 : `${c.closesAt} ${formatTime(st.closesAt!, en)}`) : c.closed}</span>;
}
