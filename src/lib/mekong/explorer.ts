export const explorerRanks = [
  { key: "junior", min: 0, en: "Explorer Junior", vi: "Tân Thám Hiểm", description: "Bắt đầu hành trình khám phá", descriptionEn: "Begin your exploration journey" },
  { key: "traveler", min: 10, en: "Explorer Traveler", vi: "Lữ Hành Khám Phá", description: "Tích lũy trải nghiệm đầu tiên", descriptionEn: "Gather your first experiences" },
  { key: "advanced", min: 30, en: "Explorer Advanced", vi: "Nhà Thám Hiểm Ưu Tú", description: "Khám phá nhiều điểm đến mới", descriptionEn: "Discover more new destinations" },
  { key: "professional", min: 50, en: "Explorer Professional", vi: "Nhà Thám Hiểm Chuyên Nghiệp", description: "Chia sẻ hành trình và truyền cảm hứng cho cộng đồng", descriptionEn: "Share journeys and inspire the community" },
  { key: "international", min: 100, en: "Explorer International", vi: "Nhà Thám Hiểm Quốc Tế", description: "Khám phá đa dạng quốc gia và văn hóa", descriptionEn: "Explore diverse countries and cultures" },
  { key: "global", min: 200, en: "Explorer Global", vi: "Nhà Thám Hiểm Toàn Cầu", description: "Dẫn dắt xu hướng du lịch, kết nối cộng đồng quốc tế", descriptionEn: "Lead travel trends and connect international communities" },
  { key: "ambassador", min: 300, en: "Explorer Ambassador", vi: "Đại Sứ Khám Phá", description: "Đại diện hình ảnh du lịch văn hóa MEKONG WORLD", descriptionEn: "Represent MEKONG WORLD cultural travel" },
  { key: "legend", min: 500, en: "Explorer Legend", vi: "Huyền Thoại Thám Hiểm", description: "Biểu tượng đỉnh cao của nhà thám hiểm toàn cầu", descriptionEn: "The pinnacle of global exploration" },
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
