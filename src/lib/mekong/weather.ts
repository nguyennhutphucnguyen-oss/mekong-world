import { z } from "zod";
import { getPosition } from "suncalc";
import tzLookup from "tz-lookup";

export const coordinatesSchema = z.object({ latitude: z.number().finite().min(-90).max(90), longitude: z.number().finite().min(-180).max(180) });
export const weatherRequestSchema = coordinatesSchema.extend({ origin: z.enum(["gps", "destination"]), consent: z.boolean().default(false) }).refine(v => v.origin !== "gps" || v.consent, "Current GPS needs consent");
export const WEATHER_STATES = ["sunny", "cloudy", "rain", "snow"] as const;
export type WeatherState = typeof WEATHER_STATES[number];
export function weatherState(symbol: string): WeatherState {
  if (/snow|sleet/.test(symbol)) return "snow";
  if (/rain|showers|thunder/.test(symbol)) return "rain";
  if (/clearsky|fair/.test(symbol)) return "sunny";
  return "cloudy";
}
const period = z.object({ summary: z.object({ symbol_code: z.string() }), details: z.object({ precipitation_amount: z.number().min(0).optional() }).optional() });
export const metForecastSchema = z.object({ properties: z.object({ meta: z.object({ updated_at: z.iso.datetime({ offset: true }) }), timeseries: z.array(z.object({ time: z.iso.datetime({ offset: true }), data: z.object({ instant: z.object({ details: z.object({ air_temperature: z.number().min(-100).max(70), wind_speed: z.number().min(0).max(150), cloud_area_fraction: z.number().min(0).max(100).optional() }) }), next_1_hours: period.optional(), next_6_hours: period.optional(), next_12_hours: period.optional() }) })).min(1).max(300) }) });
export const forecastSchema = z.object({ source_time: z.string(), timezone: z.string(), last_modified: z.string().optional(), hours: z.array(z.object({ time: z.string(), temperature: z.number(), wind_kmh: z.number(), symbol: z.string(), precipitation_mm: z.number().nullable() })).min(1).max(300) });
export type Forecast = z.infer<typeof forecastSchema>;
export function normalizeForecast(raw: unknown, latitude: number, longitude: number, now = Date.now()): Forecast {
  const parsed = metForecastSchema.parse(raw);
  const source = Date.parse(parsed.properties.meta.updated_at);
  if (source > now + 300000 || source < now - 48 * 3600000) throw new Error("Weather source timestamp unavailable or outdated");
  const hours = parsed.properties.timeseries.map(t => ({ time: t.time, temperature: t.data.instant.details.air_temperature, wind_kmh: t.data.instant.details.wind_speed * 3.6, symbol: (t.data.next_1_hours ?? t.data.next_6_hours ?? t.data.next_12_hours)?.summary.symbol_code ?? (t.data.instant.details.cloud_area_fraction === 0 ? "clearsky" : "cloudy"), precipitation_mm: t.data.next_1_hours?.details?.precipitation_amount ?? null }));
  if (!hours.some(h => Date.parse(h.time) >= now)) throw new Error("Forecast has no future data");
  return { source_time: parsed.properties.meta.updated_at, timezone: tzLookup(latitude, longitude), hours };
}
export function regionalWeatherKey(latitude: number, longitude: number) { return `${latitude.toFixed(2)}:${longitude.toFixed(2)}`; }
export function localDayNight(latitude: number, longitude: number, time = Date.now()) { return getPosition(new Date(time), latitude, longitude).altitude > 0 ? "day" as const : "night" as const; }
export function forecastView(f: Forecast, latitude: number, longitude: number, now = Date.now()) {
  const current = f.hours.reduce((a, b) => Math.abs(Date.parse(b.time) - now) < Math.abs(Date.parse(a.time) - now) ? b : a);
  const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: f.timezone, year: "numeric", month: "2-digit", day: "2-digit" });
  const date = (time: string) => formatter.format(new Date(time));
  const days = new Map<string, Forecast["hours"]>();
  for (const h of f.hours) { if (Date.parse(h.time) < now - 3600000) continue; const day = date(h.time); days.set(day, [...(days.get(day) ?? []), h]); }
  return { current, state: weatherState(current.symbol), daylight: localDayNight(latitude, longitude, now), days: [...days].slice(0, 7).map(([day, hours]) => ({ day, min: Math.min(...hours.map(h => h.temperature)), max: Math.max(...hours.map(h => h.temperature)), state: weatherState(hours[Math.floor(hours.length / 2)]?.symbol ?? "cloudy") })) };
}
export function weatherSuggestion(state: WeatherState, language: string) {
  const tips = { sunny: ["Consider outdoor experiences; confirm local conditions before departure.", "Có thể cân nhắc trải nghiệm ngoài trời; kiểm tra điều kiện thực tế trước khi đi."], cloudy: ["Check the hourly forecast before choosing outdoor activities.", "Kiểm tra dự báo theo giờ trước khi chọn hoạt động ngoài trời."], rain: ["Consider indoor alternatives and check official flood or storm advice before travel.", "Cân nhắc hoạt động trong nhà và kiểm tra cảnh báo lũ, bão chính thức trước khi đi."], snow: ["Check road and transport conditions; consider indoor alternatives.", "Kiểm tra đường sá và giao thông; cân nhắc hoạt động trong nhà."] };
  return tips[state][language === "vi" ? 1 : 0];
}
export function nextWeatherFetch(expires: string | null, now = Date.now()) { const parsed = expires ? Date.parse(expires) : NaN; return new Date(Math.max(now + 3600000, Number.isFinite(parsed) ? parsed : 0)).toISOString(); }