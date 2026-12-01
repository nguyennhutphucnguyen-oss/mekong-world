import { distanceKm } from "./global-places";
type P = { latitude: number; longitude: number };
export const NEARBY_RADIUS_KM = 20, NEARBY_WIDE_KM = 50, NEARBY_LIMIT = 12, NEARBY_MIN = 4;
export const MOVE_REFRESH_M = 500, TIME_REFRESH_MS = 5 * 60_000;
/** Live location: refresh the nearby list only after moving > 500 m or every 5 minutes. */
export function shouldRefreshNearby(last: { point: P; at: number } | null, next: P, now: number) {
  if (!last) return true;
  return distanceKm(last.point, next) * 1000 > MOVE_REFRESH_M || now - last.at >= TIME_REFRESH_MS;
}
type Row = { latitude: number | null; longitude: number | null; business_status: string; is_demo: boolean; deleted_at: string | null; opening_hours?: string | null };
/** Real distance order, 20 km (50 km when fewer than 4), max 12; closed, demo and deleted places excluded. */
export function rankNearby<T extends Row>(rows: T[], from: P): (T & { distance_km: number })[] {
  const open = rows.flatMap(r => r.latitude === null || r.longitude === null || r.is_demo || r.deleted_at || r.business_status === "permanently_closed" || r.business_status === "temporarily_closed" ? [] : [{ ...r, distance_km: distanceKm(from, { latitude: r.latitude, longitude: r.longitude }) }])
    .sort((a, b) => a.distance_km - b.distance_km);
  const near = open.filter(r => r.distance_km <= NEARBY_RADIUS_KM);
  return (near.length >= NEARBY_MIN ? near : open.filter(r => r.distance_km <= NEARBY_WIDE_KM)).slice(0, NEARBY_LIMIT);
}
/** Rough bounding box (degrees) for the database pre-filter. */
export function boundingBox(p: P, km: number) {
  const dLat = km / 111, dLon = km / (111 * Math.max(0.1, Math.cos(p.latitude * Math.PI / 180)));
  return { minLat: p.latitude - dLat, maxLat: p.latitude + dLat, minLon: p.longitude - dLon, maxLon: p.longitude + dLon };
}
