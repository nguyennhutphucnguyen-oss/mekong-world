import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { countryName } from "@/lib/mekong/countries";
import { countryGuideQuery } from "@/lib/mekong/knowledge.queries";
import { CARE_SOURCES, CARE_TOPICS, DESTINATION_ENTRY, NATIONAL_ADVICE, fcdoEntryUrl, type CareTopic, type TextBlock } from "@/lib/mekong/knowledge";
import { useMekong } from "./context";

const TITLES: Record<CareTopic, [string, string]> = { visa: ["Visa & entry", "Thị thực & nhập cảnh"], transport: ["Transportation", "Di chuyển"], weather: ["Weather", "Thời tiết"], accommodation: ["Accommodation", "Lưu trú"], currency: ["Currency", "Tiền tệ"], language: ["Language", "Ngôn ngữ"], customs: ["Customs & etiquette", "Phong tục"], internet: ["Internet & SIM", "Internet & SIM"], safety: ["Safety & health", "An toàn & sức khỏe"], luggage: ["Luggage", "Hành lý"] };
type Official = { name: string; url: string };
function Source({ b }: { b: TextBlock }) { return <small className="care-source"><a href={b.source.url} target="_blank" rel="noopener noreferrer">{b.source.name} · {b.heading}</a> · {b.source.license}</small>; }

/** Travel Care personalised by nationality, destination and dates. Community guides are labelled; official links are marked separately. */
export function TravelCareGuide({ country, nationality, start, end }: { country: string; nationality: string | null; start: string; end: string }) {
  const { language, preferredLanguage } = useMekong(), en = language === "en";
  const q = useQuery(countryGuideQuery(country, preferredLanguage, "care")), g = q.data?.guide;
  const care = g?.sections["care"] ?? [];
  const pick = (heads: string[]) => heads.flatMap(h => care.filter(b => (b.original_heading ?? b.heading) === h)).slice(0, 2);
  const official: Partial<Record<CareTopic, Official[]>> = {
    visa: [...(DESTINATION_ENTRY[country] ? [DESTINATION_ENTRY[country]] : []), ...(nationality === "GB" ? [{ name: "GOV.UK entry requirements", url: fcdoEntryUrl(countryName(country, "en")) }] : []), ...(nationality && nationality !== "GB" && NATIONAL_ADVICE[nationality] ? [NATIONAL_ADVICE[nationality]] : [])],
    safety: nationality && NATIONAL_ADVICE[nationality] ? [NATIONAL_ADVICE[nationality]] : [],
  };
  const month = new Date(start + "T00:00:00Z").toLocaleDateString(language, { month: "long", timeZone: "UTC" });
  return <details className="travel-care-guide"><summary><ShieldCheck size={16} />{en ? "Travel Care" : "Hỗ trợ chuyến đi"} · {countryName(country, language)}{nationality ? ` · ${en ? "for" : "cho"} ${countryName(nationality, language)}` : ""}</summary>
    {q.isPending ? <p aria-busy="true">{en ? "Loading sourced guidance…" : "Đang tải hướng dẫn…"}</p> : !g ? <p role="status">{en ? "Guidance sources are unavailable right now." : "Chưa tải được nguồn hướng dẫn."}</p> : <>
      <p className="muted-note text-xs">{en ? "Community travel guides (Wikivoyage) are not legal advice. Always confirm visa, immigration and safety rules with the official sources marked ✓." : "Hướng dẫn cộng đồng (Wikivoyage) không phải tư vấn pháp lý. Luôn xác nhận thị thực, nhập cảnh và an toàn với nguồn chính thức có dấu ✓."} {en ? "Trip" : "Chuyến đi"}: {start} → {end}.</p>
      {CARE_TOPICS.map(t => {
        const blocks = t === "weather" ? pick(["Climate"]) : t === "luggage" ? [] : pick(CARE_SOURCES[t]);
        const links = official[t] ?? [];
        return <section key={t} className="care-topic"><h4>{TITLES[t][en ? 0 : 1]}</h4>
          {t === "visa" && nationality === country && <p>{en ? "You are travelling to your own country of nationality." : "Bạn đang đi trong quốc gia mình mang quốc tịch."}</p>}
          {t === "visa" && !nationality && <p className="muted-note">{en ? "Add your nationality above for personalised entry links." : "Thêm quốc tịch phía trên để có liên kết nhập cảnh phù hợp."}</p>}
          {t === "currency" && g.facts.currencies.length > 0 && <p>{en ? "Official currency" : "Tiền tệ chính thức"}: <strong>{g.facts.currencies.join(", ")}</strong> · {en ? "Fiat / ≈ π estimates use live market rates in your itinerary." : "Ước tính Fiat / ≈ π dùng tỷ giá thị trường trong lịch trình."}</p>}
          {t === "language" && g.facts.languages.length > 0 && <p>{en ? "Official languages" : "Ngôn ngữ chính thức"}: <strong>{g.facts.languages.join(", ")}</strong> · <Link to="/translate">{en ? "Open Translate" : "Mở Dịch"}</Link></p>}
          {t === "weather" && <p>{en ? `Typical conditions for ${month}:` : `Điều kiện thường gặp tháng ${month}:`} <Link to="/weather">{en ? "Live forecast & official alerts" : "Dự báo & cảnh báo chính thức"}</Link></p>}
          {t === "luggage" && <p className="muted-note">{en ? "No independent sourced luggage rules are available. Check your airline's official baggage page and the destination customs authority before packing." : "Chưa có quy định hành lý có nguồn độc lập. Kiểm tra trang hành lý chính thức của hãng bay và hải quan điểm đến."}</p>}
          {t === "safety" && <p>{en ? "Official safety alerts (GDACS, FCDO) arrive in your notifications." : "Cảnh báo an toàn chính thức (GDACS, FCDO) được gửi vào mục thông báo."}</p>}
          {links.map(l => <p key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer">✓ {l.name} <ExternalLink size={12} className="inline" /></a></p>)}
          {blocks.map(b => <div key={b.heading}><p className="care-text">{b.text}</p><Source b={b} /></div>)}
          {!blocks.length && !links.length && !["luggage", "weather", "safety", "currency", "language"].includes(t) && <p className="muted-note">{en ? "Unavailable for this destination." : "Chưa có cho điểm đến này."}</p>}
        </section>;
      })}
      <small className="muted-note">{en ? "Checked" : "Kiểm tra"}: {new Date(g.checked_at).toLocaleString(language)}{g.unavailable.length ? ` · ${en ? "Unavailable" : "Không khả dụng"}: ${g.unavailable.join(", ")}` : ""}</small>
    </>}
  </details>;
}
