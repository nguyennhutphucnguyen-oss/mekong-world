/** Live Home weather chip helpers (MET Norway symbol codes). */
export const CONDITIONS = ["sunny", "few_clouds", "cloudy", "rain", "showers", "storm", "fog", "snow"] as const;
export type Condition = typeof CONDITIONS[number];
export const CONDITION_LABEL: Record<Condition, [string, string]> = {
  sunny: ["Sunny", "Nắng"], few_clouds: ["Partly cloudy", "Ít mây"], cloudy: ["Cloudy", "Nhiều mây"], rain: ["Rain", "Mưa"],
  showers: ["Showers", "Mưa rào"], storm: ["Thunderstorm", "Dông/Bão"], fog: ["Fog", "Sương mù"], snow: ["Snow", "Tuyết"],
};
export function conditionOf(symbol: string): Condition {
  const s = symbol.toLowerCase().replace(/_(day|night|polartwilight)$/, "");
  if (s.includes("thunder")) return "storm";
  if (/snow|sleet/.test(s)) return "snow";
  if (s.includes("showers")) return "showers";
  if (s.includes("rain")) return "rain";
  if (s === "fog") return "fog";
  if (s === "clearsky") return "sunny";
  if (s === "fair" || s === "partlycloudy") return "few_clouds";
  return "cloudy";
}
export function isSevere(symbol: string) { const s = symbol.toLowerCase(); return s.includes("thunder") || s.startsWith("heavyrain"); }
export const REFRESH_MS = 30 * 60000, MOVE_KM = 5, MAX_AGE_MS = 3 * 3600000;
export function distanceKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const r = Math.PI / 180, dLat = (b.latitude - a.latitude) * r, dLon = (b.longitude - a.longitude) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
/** Keep the weather anchor unless the person moved more than 5 km; anchors are rounded to ~0.1° so nearby users share one cached call. */
export function nextAnchor(anchor: { latitude: number; longitude: number } | null, point: { latitude: number; longitude: number } | null) {
  if (!point) return null;
  if (anchor && distanceKm(anchor, point) <= MOVE_KM) return anchor;
  return { latitude: Math.round(point.latitude * 10) / 10, longitude: Math.round(point.longitude * 10) / 10 };
}
/** Hide values older than three hours (by check time or the forecast hour chosen as "now"). */
export function freshEnough(checkedAt: string | null | undefined, currentTime: string | null | undefined, now = Date.now()) {
  const c = checkedAt ? Date.parse(checkedAt) : NaN, t = currentTime ? Date.parse(currentTime) : NaN;
  return Number.isFinite(c) && Number.isFinite(t) && now - c <= MAX_AGE_MS && Math.abs(now - t) <= MAX_AGE_MS;
}
export function formatTemp(celsius: number, locale: string) {
  return /-US$/i.test(locale) ? `${Math.round(celsius * 9 / 5 + 32)}°F` : `${Math.round(celsius)}°C`;
}
