import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
 const uiCopy = useUiCopy();

  const [locale, setLocale] = useState("vi-VN");
  useEffect(() => setLocale(navigator.language || "vi-VN"), []);
  const view = live.view, data = live.data;
  const symbol = view?.current.symbol ?? "", severe = !!view && isSevere(symbol), condition = conditionOf(symbol);
  const label = CONDITION_LABEL[condition][en ? 0 : 1];
  useEffect(() => {
    if (!severe || !view) return;
    const id = `weather:${view.current.time}:${area}`;
    try { localStorage.setItem(SEVERE_WEATHER_KEY, JSON.stringify({ id, title: en ? formatUi(uiCopy.u_21bf3f2c49, [label, area]) : formatUi(uiCopy.u_21bf3f2c49, [label, area]), detail: `${Math.round(view.current.temperature)}°C · MET Norway`, at: Date.now() })); window.dispatchEvent(new Event(SEVERE_WEATHER_KEY)); } catch { /* storage unavailable */ }
  }, [severe, view?.current.time, area]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!view || !data) return null;
  const Icon = ICONS[condition];
  const now = Date.now(), next = (data.forecast?.hours ?? []).filter(h => { const t = Date.parse(h.time); return t >= now - 3600000 && t <= now + 3 * 3600000; });
  const rain = next.reduce((s, h) => s + (h.precipitation_mm ?? 0), 0), hasRain = next.some(h => h.precipitation_mm !== null);
  const updated = data.checked_at ? new Intl.DateTimeFormat(en ? "en-GB" : "vi-VN", { hour: "2-digit", minute: "2-digit" }).format(new Date(data.checked_at)) : "";
  return <Popover><PopoverTrigger asChild>
    <button type="button" className={`hero-chip live-weather-chip ${severe ? uiCopy.u_910a4dd6f3 : ""}`} aria-label={`${formatTemp(view.current.temperature, locale)} · ${label}`}><Icon size={16} aria-hidden="true"/><span>{formatTemp(view.current.temperature, locale)} · {label}</span></button>
  </PopoverTrigger><PopoverContent className="w-64 text-sm" align="start">
    <p className="font-semibold flex items-center gap-2"><Icon size={18}/>{label} · {formatTemp(view.current.temperature, locale)}</p>
    {hasRain && <p className="mt-2">{en ? uiCopy.u_a26d3b3509 : uiCopy.u_a26d3b3509}: {rain.toFixed(1)}{uiCopy.u_b8d09b4d85}</p>}
    <p className="mt-2">{en ? uiCopy.u_9b255896a9 : uiCopy.u_9b255896a9}: {Math.round(view.current.wind_kmh)}{uiCopy.u_010f863354}</p>
    <p className="mt-2 text-xs text-muted-foreground">{en ? formatUi(uiCopy.u_bda0af3e9d, [updated]) : formatUi(uiCopy.u_bda0af3e9d, [updated])}{uiCopy.u_b3039d74c1}</p>
  </PopoverContent></Popover>;
}
