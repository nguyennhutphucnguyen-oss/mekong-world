const PREFIX = /^(phường|xã|thị trấn|thị xã|quận|huyện|thành phố|tỉnh|tp\.?|p\.|q\.|ward|district|city of|city|province|commune)\s+/iu;
const titleCase = (s: string) => s === s.toLowerCase() ? s.replace(/(^|\s)(\p{L})/gu, (_, a, b: string) => a + b.toUpperCase()) : s;
/** Shortest useful place label: "Phường Ninh Kiều, Thành phố Cần Thơ, Việt Nam" → "Ninh Kiều, Cần Thơ". */
export function shortPlaceName(...parts: (string | null | undefined)[]) {
  const out: string[] = [];
  for (const raw of parts.flatMap(p => (p ?? "").split(","))) {
    const v = titleCase(raw.trim().replace(PREFIX, "").replace(PREFIX, "").trim());
    if (v && !out.some(o => o.toLowerCase() === v.toLowerCase())) out.push(v);
  }
  return out.slice(0, 2).join(", ");
}
