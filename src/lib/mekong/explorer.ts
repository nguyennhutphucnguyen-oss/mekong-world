export const explorerRanks = [
  { min: 0, en: "Explorer", vi: "Nhà thám hiểm" },
  { min: 10, en: "Traveler", vi: "Lữ khách" },
  { min: 30, en: "Adventurer", vi: "Nhà phiêu lưu" },
  { min: 50, en: "Voyager", vi: "Người du hành" },
  { min: 100, en: "World Explorer", vi: "Nhà thám hiểm thế giới" },
  { min: 200, en: "Global Voyager", vi: "Người du hành toàn cầu" },
  { min: 300, en: "Legendary Explorer", vi: "Nhà thám hiểm huyền thoại" },
] as const;
export function explorerRank(count: number) {
  const n = Math.max(0, Math.floor(count));
  const rank = [...explorerRanks].reverse().find((r) => n >= r.min) ?? explorerRanks[0];
  const next = explorerRanks.find((r) => r.min > n);
  return { rank, next, remaining: next ? next.min - n : 0, percent: next ? ((n - rank.min) / (next.min - rank.min)) * 100 : 100 };
}
type Checkin = { place_id: string | null; canonical_key?: string; status: string; country_code: string; locality: string };
/** Counts only verified check-ins, each place once; stamps are separate from place achievements. */
export function explorerSummary(rows: Checkin[]) {
  const verified = rows.filter((r) => r.status === "verified");
  const places = new Set(verified.map((r) => r.canonical_key ?? r.place_id));
  return {
    places: places.size,
    countries: new Set(verified.map((r) => r.country_code).filter(Boolean)).size,
    localities: new Set(verified.filter((r) => r.locality).map((r) => `${r.country_code}:${r.locality.toLowerCase()}`)).size,
  };
}
