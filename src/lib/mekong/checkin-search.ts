/** Client-safe check-in search rules: query normalisation, ranking, short labels and popular cities. */
export type CheckinKind = "app" | "city" | "region" | "landmark" | "food" | "lodging" | "poi" | "address";
export type CheckinRow = { name: string; region: string; country: string; latitude: number; longitude: number; kind: CheckinKind; placeId?: string | null };
/** "Hồ Chí Minh" ≈ "hochiminh", "New York" ≈ "newyork". */
export function normalizeQuery(s: string) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, ""); }
export function looksLikeAddress(q: string) { return /\d/.test(q) && q.trim().split(/\s+/).length >= 2; }
/** Maps Nominatim class/type/addresstype to a display kind. */
export function osmKind(cls: string, type: string, addresstype = ""): CheckinKind {
  if (["city", "town", "village", "municipality", "hamlet", "suburb", "quarter", "neighbourhood", "city_district", "borough"].includes(addresstype) || cls === "place" && ["city", "town", "village", "suburb", "quarter", "neighbourhood", "hamlet"].includes(type)) return "city";
  if (["state", "province", "region", "county", "district"].includes(addresstype) || cls === "boundary" && type === "administrative") return "region";
  if (["tourism", "historic", "natural", "leisure", "heritage"].includes(cls) || ["attraction", "museum", "monument", "viewpoint", "castle", "temple", "park"].includes(type)) return "landmark";
  if (cls === "amenity" && ["restaurant", "cafe", "bar", "pub", "fast_food", "food_court"].includes(type)) return "food";
  if (cls === "tourism" && ["hotel", "hostel", "guest_house", "motel"].includes(type)) return "lodging";
  if (["highway", "building"].includes(cls) || ["house", "street", "road", "residential"].includes(addresstype) || cls === "place" && type === "house") return "address";
  return "poi";
}
const RANK: Record<CheckinKind, number> = { app: 0, city: 1, region: 1, landmark: 2, food: 3, lodging: 3, poi: 4, address: 5 };
/** App places → cities/provinces → landmarks → other POIs; shops/streets/houses hidden unless an address was typed. */
export function rankCheckinRows(rows: CheckinRow[], q: string, country: string) {
  const nq = normalizeQuery(q), addr = looksLikeAddress(q), seen = new Set<string>();
  return rows.filter(r => r.country === country && (addr || r.kind === "app" || r.kind === "city" || r.kind === "region" || r.kind === "landmark"))
    .map((r, i) => ({ r, i, s: RANK[r.kind] * 10 + (normalizeQuery(r.name) === nq ? 0 : normalizeQuery(r.name).startsWith(nq) ? 1 : 3) }))
    .sort((a, b) => a.s - b.s || a.i - b.i).map(x => x.r)
    .filter(r => { const k = `${normalizeQuery(r.name)}|${normalizeQuery(r.region)}`; if (seen.has(k)) return false; seen.add(k); return true; });
}
const STRIP = /^(phường|xã|thị trấn|quận|huyện|thị xã|thành phố|tỉnh|tp\.?|ward|commune|district|province|city of)\s+/i;
/** "Phường Ninh Kiều" → "Ninh Kiều"; "Thành phố Cần Thơ" → "Cần Thơ". */
export function shortPlaceName(s: string) { let v = s.trim(); for (let i = 0; i < 2; i++) v = v.replace(STRIP, ""); return v; }
/** Short public label: "Ninh Kiều, Cần Thơ", "New York, Hoa Kỳ" — never a street address. */
export function shortCheckinLabel(name: string, region: string, countryLabel: string) {
  const n = shortPlaceName(name), r = shortPlaceName(region);
  return [n, r && normalizeQuery(r) !== normalizeQuery(n) ? r : countryLabel].filter(Boolean).join(", ");
}
type City = readonly [string, string, number, number];
/** Popular cities/provinces shown before typing (name, region, lat, lon). Countries not listed use server lookup. */
export const POPULAR_CITIES: Record<string, readonly City[]> = {
  VN: [["Hồ Chí Minh", "Hồ Chí Minh", 10.776, 106.701], ["Hà Nội", "Hà Nội", 21.028, 105.854], ["Đà Nẵng", "Đà Nẵng", 16.054, 108.202], ["Cần Thơ", "Cần Thơ", 10.045, 105.746], ["Hội An", "Quảng Nam", 15.880, 108.338], ["Đà Lạt", "Lâm Đồng", 11.940, 108.458], ["Nha Trang", "Khánh Hòa", 12.238, 109.196], ["Phú Quốc", "Kiên Giang", 10.289, 103.984], ["Sa Đéc", "Đồng Tháp", 10.293, 105.757], ["Huế", "Thừa Thiên Huế", 16.463, 107.590]],
  US: [["New York", "New York", 40.713, -74.006], ["Los Angeles", "California", 34.052, -118.244], ["San Francisco", "California", 37.775, -122.419], ["Chicago", "Illinois", 41.878, -87.630], ["Las Vegas", "Nevada", 36.170, -115.140], ["Miami", "Florida", 25.762, -80.192], ["Washington", "District of Columbia", 38.907, -77.037], ["Seattle", "Washington", 47.606, -122.332], ["Honolulu", "Hawaii", 21.307, -157.858]],
  JP: [["Tokyo", "Tokyo", 35.676, 139.650], ["Kyoto", "Kyoto", 35.012, 135.768], ["Osaka", "Osaka", 34.694, 135.502], ["Sapporo", "Hokkaido", 43.062, 141.354], ["Nara", "Nara", 34.685, 135.805], ["Fukuoka", "Fukuoka", 33.590, 130.402], ["Hiroshima", "Hiroshima", 34.385, 132.455], ["Okinawa", "Okinawa", 26.212, 127.681]],
  KR: [["Seoul", "Seoul", 37.567, 126.978], ["Busan", "Busan", 35.180, 129.075], ["Jeju", "Jeju", 33.499, 126.531], ["Incheon", "Incheon", 37.456, 126.705], ["Gyeongju", "Gyeongsangbuk-do", 35.856, 129.225]],
  TH: [["Bangkok", "Bangkok", 13.756, 100.502], ["Chiang Mai", "Chiang Mai", 18.788, 98.985], ["Phuket", "Phuket", 7.880, 98.392], ["Pattaya", "Chonburi", 12.927, 100.877], ["Krabi", "Krabi", 8.086, 98.906]],
  FR: [["Paris", "Île-de-France", 48.857, 2.352], ["Nice", "Provence-Alpes-Côte d'Azur", 43.710, 7.262], ["Lyon", "Auvergne-Rhône-Alpes", 45.764, 4.836], ["Marseille", "Provence-Alpes-Côte d'Azur", 43.296, 5.370], ["Bordeaux", "Nouvelle-Aquitaine", 44.838, -0.579]],
  CN: [["Beijing", "Beijing", 39.904, 116.407], ["Shanghai", "Shanghai", 31.230, 121.474], ["Guangzhou", "Guangdong", 23.129, 113.264], ["Chengdu", "Sichuan", 30.573, 104.066], ["Xi'an", "Shaanxi", 34.341, 108.940]],
  KH: [["Phnom Penh", "Phnom Penh", 11.556, 104.928], ["Siem Reap", "Siem Reap", 13.362, 103.860], ["Sihanoukville", "Preah Sihanouk", 10.627, 103.522]],
  LA: [["Vientiane", "Vientiane", 17.975, 102.633], ["Luang Prabang", "Luang Prabang", 19.885, 102.135]],
  SG: [["Singapore", "Singapore", 1.352, 103.820]],
  MY: [["Kuala Lumpur", "Kuala Lumpur", 3.139, 101.687], ["Penang", "Penang", 5.414, 100.329], ["Malacca", "Malacca", 2.189, 102.250]],
  ID: [["Bali", "Bali", -8.340, 115.092], ["Jakarta", "Jakarta", -6.209, 106.846], ["Yogyakarta", "Yogyakarta", -7.797, 110.371]],
  GB: [["London", "England", 51.507, -0.128], ["Edinburgh", "Scotland", 55.953, -3.188], ["Manchester", "England", 53.481, -2.243]],
  IT: [["Rome", "Lazio", 41.903, 12.496], ["Venice", "Veneto", 45.441, 12.316], ["Florence", "Tuscany", 43.770, 11.256], ["Milan", "Lombardy", 45.464, 9.190]],
  DE: [["Berlin", "Berlin", 52.520, 13.405], ["Munich", "Bavaria", 48.135, 11.582], ["Hamburg", "Hamburg", 53.551, 9.994]],
  AU: [["Sydney", "New South Wales", -33.869, 151.209], ["Melbourne", "Victoria", -37.814, 144.963], ["Brisbane", "Queensland", -27.470, 153.026]],
  BE: [["Brussels", "Brussels", 50.850, 4.352], ["Bruges", "West Flanders", 51.209, 3.225], ["Antwerp", "Antwerp", 51.219, 4.402]],
  CZ: [["Prague", "Prague", 50.076, 14.438], ["Český Krumlov", "South Bohemia", 48.811, 14.315], ["Brno", "South Moravia", 49.195, 16.607]],
  ES: [["Barcelona", "Catalonia", 41.385, 2.173], ["Madrid", "Madrid", 40.417, -3.704], ["Seville", "Andalusia", 37.389, -5.984]],
  TW: [["Taipei", "Taipei", 25.033, 121.565], ["Kaohsiung", "Kaohsiung", 22.627, 120.301]],
  PH: [["Manila", "Metro Manila", 14.600, 120.984], ["Cebu", "Cebu", 10.316, 123.885], ["Boracay", "Aklan", 11.967, 121.925]],
  IN: [["New Delhi", "Delhi", 28.614, 77.209], ["Mumbai", "Maharashtra", 19.076, 72.878], ["Agra", "Uttar Pradesh", 27.177, 78.008]],
  AE: [["Dubai", "Dubai", 25.205, 55.271], ["Abu Dhabi", "Abu Dhabi", 24.453, 54.377]],
  EG: [["Cairo", "Cairo", 30.044, 31.236], ["Luxor", "Luxor", 25.687, 32.640]],
};
export function popularCityRows(country: string): CheckinRow[] {
  return (POPULAR_CITIES[country] ?? []).map(([name, region, latitude, longitude]) => ({ name, region, country, latitude, longitude, kind: "city" as const }));
}
/** Same-country popular matches first ("newyork" in US → New York City). */
export function popularMatches(q: string, country: string) {
  const nq = normalizeQuery(q); if (nq.length < 2) return [];
  return popularCityRows(country).filter(c => normalizeQuery(c.name).startsWith(nq) || normalizeQuery(c.name) === nq);
}
/** A well-known place elsewhere when the chosen country has no match ("Có phải bạn tìm New York, Hoa Kỳ?"). */
export function crossCountryHint(q: string, country: string): CheckinRow | null {
  const nq = normalizeQuery(q); if (nq.length < 4) return null;
  for (const code of Object.keys(POPULAR_CITIES)) if (code !== country) { const m = popularCityRows(code).find(c => normalizeQuery(c.name) === nq || normalizeQuery(c.name).startsWith(nq) && nq.length >= 5); if (m) return m; }
  return null;
}
export const CHECKIN_COPY = {
  vi: { country: "Quốc gia", local: "Địa phương", popular: "Thành phố phổ biến", near: "Gần bạn", search: "Tìm thành phố, địa danh…", didYouMean: "Có phải bạn tìm {0}?", switchCountry: "Đổi quốc gia", noResults: "Không tìm thấy trong quốc gia này", error: "Tìm kiếm tạm thời không khả dụng. Thử lại sau.", osm: "Dữ liệu © OpenStreetMap", inApp: "Trên MEKONG", searching: "Đang tìm…" },
  en: { country: "Country", local: "Place", popular: "Popular cities", near: "Near you", search: "Search cities, landmarks…", didYouMean: "Did you mean {0}?", switchCountry: "Switch country", noResults: "No match in this country", error: "Search is temporarily unavailable. Try again later.", osm: "Data © OpenStreetMap", inApp: "On MEKONG", searching: "Searching…" },
} as const;
