import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getWeather } from "@/lib/mekong/safety.functions";
import { freshEnough, isSevere, nextAnchor, REFRESH_MS } from "@/lib/mekong/live-weather";
export const SEVERE_WEATHER_KEY = "mekong.severe-weather.v1";
type Point = { latitude: number; longitude: number };
/** Retain severe-weather notifications without putting weather controls on cover photos. */
export function useWeatherAlerts(point: Point | null, language: string) {
  const [anchor, setAnchor] = useState<Point | null>(null);
  const get = useServerFn(getWeather);
  useEffect(() => { setAnchor(previous => nextAnchor(previous, point)); }, [point?.latitude, point?.longitude]);
  const weather = useQuery({ queryKey: ["live-weather", anchor?.latitude, anchor?.longitude, "gps"], enabled: !!anchor, staleTime: REFRESH_MS, refetchInterval: REFRESH_MS, refetchIntervalInBackground: false, retry: false,
    queryFn: () => { if (!anchor) throw new Error("Weather location unavailable"); return get({ data: { ...anchor, origin: "gps", consent: true } }); } });
  useEffect(() => {
    const data = weather.data, view = data?.view;
    if (!view || data.error || !isSevere(view.current.symbol) || !freshEnough(data.checked_at, view.current.time)) return;
    const value = { id: `weather:${view.current.time}`, title: language === "vi" ? "Cảnh báo thời tiết" : "Weather alert", detail: `${Math.round(view.current.temperature)}°C · MET Norway`, at: Date.now() };
    try { localStorage.setItem(SEVERE_WEATHER_KEY, JSON.stringify(value)); window.dispatchEvent(new Event(SEVERE_WEATHER_KEY)); } catch { /* storage unavailable */ }
  }, [weather.data, language]);
}