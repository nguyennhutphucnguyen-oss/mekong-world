/** Composer check-in: only names (never coordinates) leave the device. */
export type CheckinLevel = "local" | "country" | "none";
export type Checkin = { level: CheckinLevel; name: string; city: string; country: string; placeId: string | null };
export const NO_CHECKIN: Checkin = { level: "none", name: "", city: "", country: "", placeId: null };
export function checkinFields(c: Checkin) {
  if (c.level === "none" || !c.country) return { visibility: "hidden" as const, country: null, locality: "", place_id: null };
  if (c.level === "country") return { visibility: "public" as const, country: c.country, locality: "", place_id: null };
  return { visibility: "public" as const, country: c.country, locality: [c.name, c.city].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ").slice(0, 120), place_id: c.placeId };
}
/** Fields removed from the composer UI keep these stored defaults. */
export const COMPOSER_DEFAULTS = { source: "original" as const, rights_confirmed: true, sensitive: false };
