import { z } from "zod";
import { exploreSearchSchema, distanceKm } from "./global-places";
import type { SafetyAlert, SafetyPoint } from "./safety";
import { relevantAlerts } from "./safety";

export const HOME_TABS = ["/", "/flow", "/create", "/translate", "/profile"] as const;
export const homeSearchSchema = exploreSearchSchema.pick({ country: true, region: true, city: true, locality: true }).extend({ mode: z.enum(["nearby", "destination"]).optional(), feed: z.enum(["latest", "for_you", "following"]).optional() });
export type HomeSelection = z.infer<typeof homeSearchSchema>;
export type HomePosition = { latitude: number; longitude: number };
export function homeExploreFilters(selection: HomeSelection, actual: HomePosition | null) {
  if (selection.mode !== "destination") return actual ? { ...actual, radius: 10, sort: "reliable" as const } : null;
  if (!selection.country) return null;
  const { mode, ...area } = selection;
  return { ...area, sort: "reliable" as const };
}
type Recommendation = { is_demo: boolean; latitude: number | null; longitude: number | null; reliable_rating: number | null; reliable_rating_count: number; business_status: string; country_code: string; city: string; locality: string; province: string; season_months: number[] };
export function genuineRecommendations<T extends Recommendation>(places: T[], selection: HomeSelection, actual: HomePosition | null, month: number) {
  if (!homeExploreFilters(selection, actual)) return [];
  return places.filter(p => {
    if (p.is_demo || p.business_status === "permanently_closed" || p.business_status === "temporarily_closed") return false;
    if (p.season_months.length && !p.season_months.includes(month)) return false;
    if (selection.mode === "destination") return p.country_code === selection.country && (!selection.region || p.province === selection.region) && (!selection.city || p.city === selection.city) && (!selection.locality || p.locality === selection.locality);
    return actual !== null && p.latitude !== null && p.longitude !== null && distanceKm(actual, { latitude: p.latitude, longitude: p.longitude }) <= 10;
  }).sort((a, b) => (b.reliable_rating ?? -1) - (a.reliable_rating ?? -1) || b.reliable_rating_count - a.reliable_rating_count || (actual && a.latitude !== null && a.longitude !== null && b.latitude !== null && b.longitude !== null ? distanceKm(actual, {latitude:a.latitude,longitude:a.longitude}) - distanceKm(actual, {latitude:b.latitude,longitude:b.longitude}) : 0));
}
export function homeSafetyAlerts(publicRows: SafetyAlert[], actual: HomePosition | null, plannedRows: SafetyAlert[], now = Date.now()) {
  // Merely browsing a country must not make a visitor an affected customer.
  const current = relevantAlerts(publicRows, actual, [], now);
  const seen = new Set<string>();
  return [...current, ...plannedRows].filter(a => {
    if (!a.active || Date.parse(a.expires_at) <= now || Date.parse(a.source_time) > now + 300000 || seen.has(a.source_url)) return false;
    seen.add(a.source_url); return true;
  });
}
export function destinationQuery(selection: HomeSelection, language: string) {
  return [selection.locality, selection.city, selection.region, selection.country ? new Intl.DisplayNames([language], { type: "region" }).of(selection.country) : ""].filter(Boolean).join(", ");
}
export function forecastPointMatches(point: SafetyPoint, selection: HomeSelection) { return selection.mode === "destination" && point.country_code === selection.country; }