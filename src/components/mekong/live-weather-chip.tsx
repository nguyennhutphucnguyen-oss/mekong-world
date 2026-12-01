import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sun, CloudSun, Cloud, CloudRain, CloudDrizzle, CloudLightning, CloudFog, Snowflake } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getWeather } from "@/lib/mekong/safety.functions";
import { CONDITION_LABEL, conditionOf, formatTemp, freshEnough, isSevere, nextAnchor, REFRESH_MS, type Condition } from "@/lib/mekong/live-weather";

const ICONS: Record<Condition, typeof Sun> = { sunny: Sun, few_clouds: CloudSun, cloudy: Cloud, rain: CloudRain, showers: CloudDrizzle, storm: CloudLightning, fog: CloudFog, snow: Snowflake };
export const SEVERE_WEATHER_KEY = "mekong.severe-weather.v1";
type Pt = { latitude: number; longitude: number };

/** Shared live weather for the Home hero; anchor moves only after >5 km, refresh every 30 min while visible. */
export function useLiveWeather(point: Pt | null, origin: "gps" | "destination") {
  const [anchor, setAnchor] = useState<Pt | null>(null);
  useEffect(() => { setAnchor(a => nextAnchor(origin === "gps" ? a : null, point)); }, [point?.latitude, point?.longitude, origin]); // eslint-disable-line react-hooks/exhaustive-deps
  const get = useServerFn(getWeather);
  const q = useQuery({ queryKey: ["live-weather", anchor?.latitude, anchor?.longitude, origin], queryFn: () => get({ data: { ...anchor!, origin, consent: origin === "gps" } }),
    enabled: !!anchor, staleTime: REFRESH_MS, refetchInterval: REFRESH_MS, refetchIntervalInBackground: false, retry: false });
  const view = q.data?.view && !q.data.error && freshEnough(q.data.checked_at, q.data.view.current.time) ? q.data.view : null;
  return { view, data: view ? q.data : null };
}

export function LiveWeatherChip({ live, area, en }: { live: ReturnType<typeof useLiveWeather>; area: string; en: boolean }) {
  const [locale, setLocale] = useState("vi-VN");
  useEffect(() => setLocale(navigator.language || "vi-VN"), []);
  const view = live.view, data = live.data;
  const symbol = view?.current.symbol ?? "", severe = !!view && isSevere(symbol), condition = conditionOf(symbol);
  const label = CONDITION_LABEL[condition][en ? 0 : 1];
  useEffect(() => {
    if (!severe || !view) return;
    const id = `weather:${view.current.time}:${area}`;
    try { localStorage.setItem(SEVERE_WEATHER_KEY, JSON.stringify({ id, title: en ? `${label} near ${area}` : `${label} tại ${area}`, detail: `${Math.round(view.current.temperature)}°C · MET Norway`, at: Date.now() })); window.dispatchEvent(new Event(SEVERE_WEATHER_KEY)); } catch { /* storage unavailable */ }
  }, [severe, view?.current.time, area]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!view || !data) return null;
  const Icon = ICONS[condition];
  const now = Date.now(), next = (data.forecast?.hours ?? []).filter(h => { const t = Date.parse(h.time); return t >= now - 3600000 && t <= now + 3 * 3600000; });
  const rain = next.reduce((s, h) => s + (h.precipitation_mm ?? 0), 0), hasRain = next.some(h => h.precipitation_mm !== null);
  const updated = data.checked_at ? new Intl.DateTimeFormat(en ? "en-GB" : "vi-VN", { hour: "2-digit", minute: "2-digit" }).format(new Date(data.checked_at)) : "";
  return <Popover><PopoverTrigger asChild>
    <button type="button" className={`hero-chip live-weather-chip ${severe ? "severe" : ""}`} aria-label={`${formatTemp(view.current.temperature, locale)} · ${label}`}><Icon size={16} aria-hidden="true"/><span>{formatTemp(view.current.temperature, locale)} · {label}</span></button>
  </PopoverTrigger><PopoverContent className="w-64 text-sm" align="start">
    <p className="font-semibold flex items-center gap-2"><Icon size={18}/>{label} · {formatTemp(view.current.temperature, locale)}</p>
    {hasRain && <p className="mt-2">{en ? "Rain next 3 hours" : "Mưa 3 giờ tới"}: {rain.toFixed(1)} mm</p>}
    <p className="mt-2">{en ? "Wind" : "Gió"}: {Math.round(view.current.wind_kmh)} km/h</p>
    <p className="mt-2 text-xs text-muted-foreground">{en ? `Updated at ${updated}` : `Cập nhật lúc ${updated}`} · MET Norway</p>
  </PopoverContent></Popover>;
}
