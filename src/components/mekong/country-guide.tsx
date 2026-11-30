import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ExternalLink, Plane } from "lucide-react";
import { Button } from "@/components/ui/button";
import { countryGuideQuery } from "@/lib/mekong/knowledge.queries";
import { GUIDE_SECTIONS, type GuideSection } from "@/lib/mekong/knowledge";
import { useMekong } from "./context";

const LABELS: Record<GuideSection, [string, string]> = { overview: ["Overview", "Tổng quan"], scenery: ["Scenery", "Cảnh quan"], heritage: ["Heritage", "Di sản"], people: ["People", "Con người"], culture: ["Culture", "Văn hóa"], cuisine: ["Cuisine", "Ẩm thực"], festivals: ["Festivals", "Lễ hội"], travel: ["Travel Guide", "Cẩm nang"], community: ["Community", "Cộng đồng"] };

/** Sourced nine-section country guide. Browsing a country never touches actual GPS. */
export function CountryGuidePanel({ country, section, onSection }: { country: string; section: GuideSection; onSection: (s: GuideSection) => void }) {
  const { language } = useMekong(), en = language === "en";
  const q = useQuery(countryGuideQuery(country)), g = q.data?.guide;
  const blocks = g?.sections[section] ?? [];
  const nf = new Intl.NumberFormat(language);
  return <section className="country-guide" aria-label={en ? "Country guide" : "Cẩm nang quốc gia"}>
    {g && g.photos.length > 0 && <div className="country-guide-photos">{g.photos.slice(0, 6).map((p, i) => <figure key={p.url}><img src={p.url} alt={p.label} loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} /><figcaption><a href={p.source} target="_blank" rel="noopener noreferrer">{p.label} · {p.author}</a> · <a href={p.licenseUrl} target="_blank" rel="noopener noreferrer">{p.license}</a></figcaption></figure>)}</div>}
    {g && <dl className="country-facts">
      {g.facts.capital && <div><dt>{en ? "Capital" : "Thủ đô"}</dt><dd>{g.facts.capital}</dd></div>}
      {g.facts.population !== null && <div><dt>{en ? "Population" : "Dân số"}</dt><dd>{nf.format(g.facts.population)}</dd></div>}
      {g.facts.area_km2 !== null && <div><dt>{en ? "Area" : "Diện tích"}</dt><dd>{nf.format(g.facts.area_km2)} km²</dd></div>}
      {g.facts.currencies.length > 0 && <div><dt>{en ? "Currency" : "Tiền tệ"}</dt><dd>{g.facts.currencies.join(", ")}</dd></div>}
      {g.facts.languages.length > 0 && <div><dt>{en ? "Languages" : "Ngôn ngữ"}</dt><dd>{g.facts.languages.join(", ")}</dd></div>}
      {g.facts.calling_code && <div><dt>{en ? "Calling code" : "Mã gọi"}</dt><dd>{g.facts.calling_code}</dd></div>}
      {g.facts.driving_side && <div><dt>{en ? "Driving side" : "Lái xe bên"}</dt><dd>{g.facts.driving_side}</dd></div>}
    </dl>}
    <Button asChild className="country-visit"><Link to="/journey" search={{ country }}><Plane />{en ? "Visit this country" : "Đến quốc gia này"}</Link></Button>
    <nav className="country-guide-tabs" aria-label={en ? "Guide sections" : "Mục cẩm nang"}>{GUIDE_SECTIONS.map(s => <Button key={s} variant="ghost" size="sm" aria-pressed={section === s} onClick={() => onSection(s)}>{LABELS[s][en ? 0 : 1]}</Button>)}</nav>
    {section !== "community" && (q.isPending ? <p aria-busy="true" className="muted-note">{en ? "Loading sourced guide… the first visit can take a moment." : "Đang tải cẩm nang có nguồn… lần đầu có thể mất chút thời gian."}</p> : !g ? <p role="status">{en ? "Guide sources are unavailable right now. Please try again later." : "Chưa tải được nguồn cẩm nang. Vui lòng thử lại sau."}</p> : <div className="country-guide-body">
      {section === "heritage" && g.heritage.length > 0 && <div><h3>{en ? "UNESCO World Heritage" : "Di sản Thế giới UNESCO"}</h3><ul className="country-heritage">{g.heritage.map(h => <li key={h.id}><a href={h.url} target="_blank" rel="noopener noreferrer">{h.name}</a></li>)}</ul><small className="muted-note">{en ? "Listing via Wikidata (CC0)" : "Danh sách qua Wikidata (CC0)"}</small></div>}
      {section === "scenery" && g.attractions.filter(a => a.kind === "nature").length > 0 && <ul className="country-heritage">{g.attractions.filter(a => a.kind === "nature").map(a => <li key={a.id}><a href={a.source_url} target="_blank" rel="noopener noreferrer">{a.name}</a></li>)}</ul>}
      {blocks.map((b, i) => <article key={`${b.heading}-${i}`} className="country-guide-block"><h3>{b.heading}</h3>{b.text.split(/\n+/).filter(Boolean).slice(0, 6).map((t, k) => <p key={k}>{t}</p>)}<small><a href={b.source.url} target="_blank" rel="noopener noreferrer">{b.source.name} <ExternalLink size={11} className="inline" /></a> · {b.source.license}{language !== "en" ? (en ? "" : " · nội dung gốc tiếng Anh") : ""}</small></article>)}
      {!blocks.length && !(section === "heritage" && g.heritage.length) && <p className="muted-note">{en ? "No sourced content is available for this section yet." : "Chưa có nội dung có nguồn cho mục này."}</p>}
      <small className="muted-note">{en ? "Checked" : "Kiểm tra"} {new Date(g.checked_at).toLocaleDateString(language)}{g.unavailable.length ? ` · ${en ? "Unavailable" : "Không khả dụng"}: ${g.unavailable.join(", ")}` : ""}</small>
    </div>)}
  </section>;
}
