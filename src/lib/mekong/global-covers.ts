export type GlobalCover = {
  code: string; file: string; country_en: string; country_vi: string;
  landmark_en: string | null; landmark_vi: string | null; place_en: string;
  author: string; license: string; license_url: string; source: string;
};
export type OfficialPlacePhoto = GlobalCover & { place_vi: string; width: number; height: number; lat: number; lon: number; wikidata: string };

/** Only explicitly listed, local WebP files enter discovery; no directory enumeration. */
export function parseOfficialPlaces(input: unknown): OfficialPlacePhoto[] {
  if (!Array.isArray(input)) throw new Error("Official photo manifest unavailable");
  return input.flatMap((row: unknown) => {
    if (!row || typeof row !== "object") return [];
    const r = row as Record<string, unknown>;
    const fields = ["code", "file", "country_en", "country_vi", "place_en", "place_vi", "author", "license", "license_url", "source", "wikidata"];
    if (!fields.every(key => typeof r[key] === "string") || !/^[A-Z]{2}$/.test(String(r['code'])) || !/^\/places\/[a-z]{2}-\d+\.webp$/.test(String(r['file']))) return [];
    if (!["width", "height", "lat", "lon"].every(key => typeof r[key] === "number" && Number.isFinite(r[key]))) return [];
    return [{ ...r, landmark_en: r['place_en'], landmark_vi: r['place_vi'] } as OfficialPlacePhoto];
  });
}

export async function loadOfficialPlaces(): Promise<OfficialPlacePhoto[]> {
  const response = await fetch("/places/places.json");
  if (!response.ok) throw new Error("Official photo manifest unavailable");
  return parseOfficialPlaces(await response.json());
}
export async function loadRotationPhotos(): Promise<GlobalCover[]> {
  const [covers, places] = await Promise.all([loadGlobalCovers(), loadOfficialPlaces().catch(() => [])]);
  return [...new Map([...covers, ...places].map(photo => [photo.file, photo])).values()];
}

export const GLOBAL_COVER_INTERVAL = 5000;
export const REDUCED_COVER_INTERVAL = 8000;
export const GLOBAL_COVER_FADE = 600;
export function isCoverSwipe(pointerType: string, deltaX: number, deltaY: number) {
  return (pointerType === "touch" || pointerType === "pen") && Math.abs(deltaX) >= 40 && Math.abs(deltaX) > Math.abs(deltaY);
}

// Cached Vietnamese translations of fallback place captions; the source manifest stays untouched.
const PLACE_VI: Record<string, string> = {
  AI: "Nhà Wallblake, The Valley", AL: "Tirana nhìn từ phía nam", AW: "Cảng Oranjestad, Aruba", BB: "Barbados",
  BF: "Đài tưởng niệm các anh hùng dân tộc, Ouagadougou", BL: "Toàn cảnh Saint Barth vào tháng 10", BM: "Bermuda nhìn từ trạm ISS",
  BN: "Thánh đường Jame Asr Hassanil, Bandar Seri Begawan", BR: "Thành phố kỳ diệu", BS: "Cầu Atlantis, đảo Paradise, Nassau",
  BZ: "Tòa nhà Quốc hội Belmopan", CF: "Trung tâm Bangui", CI: "INPHB tại Yamoussoukro (Bosson)", CV: "Cảng Praia",
  CW: "Những mặt tiền Handelskade, Willemstad, Curaçao", CZ: "Quang cảnh từ tháp Petřín", DM: "Dominica nhìn từ trạm ISS",
  EC: "Mặt tiền tòa nhà Quốc hội, Quito", FR: "Paris nhìn từ Khải Hoàn Môn", GB: "Cung điện Westminster nhìn từ mái vòm Methodist Central Hall",
  GI: "Gibraltar nhìn từ trên cao về phía tây bắc", GP: "Mũi Petite Tortue", GQ: "Xây dựng đường cao tốc tại Oyala",
  GW: "Đài tưởng niệm các anh hùng độc lập", GY: "Nhà thờ St George", HN: "Tượng điêu khắc Copán",
  IL: "Vòm Đá nhìn từ Núi Ôliu", JO: "Biển Chết", KI: "Nam Tarawa nhìn từ trên cao", KP: "Toàn cảnh từ tháp Juche",
  KR: "Mùa thu tại cung điện Deoksugung", KY: "Quần đảo Cayman nhìn từ trạm ISS", KZ: "Chuyến đi Astana",
  LI: "Quang cảnh Vaduz", MD: "Khải Hoàn Môn, Chișinău, Moldova", MF: "Marigot", MK: "Cầu Đá, Skopje",
  MN: "Trung tâm Ulaanbaatar", MO: "Toàn cảnh bán đảo Ma Cao", MV: "Toàn cảnh Malé", MY: "Đường chân trời Kuala Lumpur về đêm",
  NC: "New Caledonia sau bão Niran", PM: "Saint-Pierre và Miquelon nhìn từ trạm ISS", RU: "Điện Kremlin, Moskva",
  SA: "Đường chân trời Riyadh", SD: "Western Deffufa, Kerma", SM: "Quang cảnh núi Titano, San Marino", ST: "Org 4cd8129a56d8fa1d",
  TC: "Quần đảo Turks và Caicos", TD: "Quảng trường Quốc gia, Tchad", TO: "Cung điện Hoàng gia, Nukuʻalofa",
  TW: "Đường chân trời Đài Bắc về đêm nhìn từ Hongludi", VC: "Quần đảo Tiểu Antilles nhìn từ trạm ISS", VE: "Hồ chứa La Vueltosa",
  VG: "Quần đảo Virgin thuộc Anh", VN: "Văn Miếu, Hà Nội", WF: "Mata Utu nhìn từ trên cao, Wallis và Futuna",
  WS: "Bãi biển trên đảo Upolu, Samoa", YT: "Mamoudzou", CY: "Vịnh Amphitheatre sau bão, bán đảo Akamas, Síp",
  IO: "Đảo san hô Salomons, quần đảo Chagos", MP: "Bãi biển Landing", SB: "Honiara",
  SC: "Đá granit trên bờ đảo Curieuse, Seychelles", SE: "Phong cảnh Thụy Điển gần Björnlunda", SO: "Bargal, Bari, Puntland, Somalia",
  TL: "Bãi biển Cristo Rei, Dili", UM: "Khu bảo tồn thiên nhiên đảo Howland", ZW: "Vách đá Chilojo, Gonarezhou, Zimbabwe",
};

export function coverLabel(cover: GlobalCover, language: string) {
  return language === "vi" ? cover.landmark_vi || PLACE_VI[cover.code] || cover.place_en : cover.landmark_en || cover.place_en;
}
export function shuffledCovers(covers: GlobalCover[], selected: string | null, random: () => number = Math.random) {
  const first = covers.find(c => c.code === selected?.toUpperCase());
  const rest = covers.filter(c => c !== first);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1)), a = rest[i], b = rest[j];
    if (a && b) { rest[i] = b; rest[j] = a; }
  }
  return first ? [first, ...rest] : rest;
}
export async function loadGlobalCovers(): Promise<GlobalCover[]> {
  const response = await fetch("/covers/covers.json");
  if (!response.ok) throw new Error("Country cover manifest unavailable");
  return response.json();
}