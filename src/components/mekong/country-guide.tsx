import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ExternalLink, Plane } from "lucide-react";
import { Button } from "@/components/ui/button";
import { countryGuideQuery } from "@/lib/mekong/knowledge.queries";
import { GUIDE_SECTIONS, type CountryGuide, type GuideSection } from "@/lib/mekong/knowledge";
import { useMekong } from "./context";
import { eventStatus, sceneryRecords, type EventStatus } from "@/lib/mekong/knowledge-quality";

const LABELS: Record<GuideSection, [string, string]> = { overview: ["Overview", "Tổng quan"], scenery: ["Scenery", "Cảnh quan"], heritage: ["Heritage", "Di sản"], people: ["People", "Con người"], culture: ["Culture", "Văn hóa"], cuisine: ["Cuisine", "Ẩm thực"], festivals: ["Festivals", "Lễ hội"], travel: ["Travel Guide", "Cẩm nang"], community: ["Community", "Cộng đồng"] };

/** Sourced nine-section country guide. Browsing a country never touches actual GPS. */
export function CountryGuidePanel({ country, section, onSection }: { country: string; section: GuideSection; onSection: (s: GuideSection) => void }) {
  const { preferredLanguage: language } = useMekong(), en = language !== "vi";
  const basic = useQuery(countryGuideQuery(country, "en", "overview", true));
  const full = useQuery({ ...countryGuideQuery(country), enabled: basic.isFetched });
  // Automatic for every reader: native source first, then the bounded shared AI translation cache.
  const localized = useQuery({ ...countryGuideQuery(country, language, section), enabled: language !== "en" && !!full.data?.guide && section !== "community" });
  // The original stays readable while the reader's-language version is prepared.
  const q = language === "en" || !localized.data ? full : localized;
  const g = localized.data?.guide ?? full.data?.guide ?? basic.data?.guide;
  const records = g ? (section === "heritage" ? g.heritage.map(r => ({ ...r, url: r.unesco_url ?? r.url })) : section === "scenery" ? sceneryRecords(g.attractions, g.heritage).map(a => ({id:a.id,name:a.name,url:a.source_url})) : section === "cuisine" ? g.dishes : []) : [];
  const cover = g?.cover ?? g?.photos.find(p => p.entity_id === g.facts.wikidata) ?? null;
  const blocks = g?.sections[section] ?? [];
  const nf = new Intl.NumberFormat(language);
  return <section className="country-guide" aria-label={en ? "Country guide" : "Cẩm nang quốc gia"}>
    {cover && <figure className="country-guide-cover"><img src={cover.url} alt={cover.label} width={cover.width} height={cover.height} loading="eager" fetchPriority="high" /><figcaption><a href={cover.source} target="_blank" rel="noopener noreferrer">{cover.label} · {cover.author}</a> · <a href={cover.licenseUrl} target="_blank" rel="noopener noreferrer">{cover.license}</a></figcaption></figure>}
    {g && <dl className="country-facts">
      {g.facts.capital && <div><dt>{en ? "Capital" : "Thủ đô"}</dt><dd>{g.facts.capital}</dd></div>}
      {g.facts.population !== null && <div><dt>{en ? "Population" : "Dân số"}</dt><dd>{nf.format(g.facts.population)}</dd></div>}
      {g.facts.area_km2 !== null && <div><dt>{en ? "Area" : "Diện tích"}</dt><dd>{nf.format(g.facts.area_km2)} km²</dd></div>}
      {g.facts.currencies.length > 0 && <div><dt>{en ? "Currency" : "Tiền tệ"}</dt><dd>{g.facts.currencies.join(", ")}</dd></div>}
      {g.facts.languages.length > 0 && <div><dt>{en ? "National languages" : "Ngôn ngữ quốc gia"}</dt><dd>{g.facts.languages.join(", ")}</dd></div>}
      {g.facts.regional_languages.length > 0 && <div><dt>{en ? "Regional & recognised languages" : "Ngôn ngữ vùng & được công nhận"}</dt><dd>{g.facts.regional_languages.join(", ")}</dd></div>}
      {g.facts.calling_code && <div><dt>{en ? "Calling code" : "Mã gọi"}</dt><dd>{g.facts.calling_code}</dd></div>}
      {g.facts.driving_side && <div><dt>{en ? "Driving side" : "Lái xe bên"}</dt><dd>{g.facts.driving_side}</dd></div>}
    </dl>}
    <Button asChild className="country-visit"><Link to="/journey" search={{ country }}><Plane />{en ? "Visit this country" : "Đến quốc gia này"}</Link></Button>
    <nav className="country-guide-tabs" aria-label={en ? "Guide sections" : "Mục cẩm nang"}>{GUIDE_SECTIONS.map(s => <Button key={s} variant="ghost" size="sm" aria-pressed={section === s} onClick={() => onSection(s)}>{LABELS[s][en ? 0 : 1]}</Button>)}</nav>
    {section !== "community" && (q.isPending ? <p aria-busy="true" className="muted-note">{en ? "Loading sourced guide… the first visit can take a moment." : "Đang tải cẩm nang có nguồn… lần đầu có thể mất chút thời gian."}</p> : !g ? <p role="status">{en ? "Guide sources are unavailable right now. Please try again later." : "Chưa tải được nguồn cẩm nang. Vui lòng thử lại sau."}</p> : <div className="country-guide-body">
      {records.length > 0 && <div className="country-entity-grid">{records.map(r => <GuideEntity key={r.id} record={r} guide={g} />)}</div>}
      {language !== "en" && <small className="muted-note">{g.language === language && g.translation_status === "localized" ? "Localized source" : g.language === language && g.translation_status === "ai" ? "AI translation · original source linked" : (localized.isFetching ? "Translating…" : "Original English · translation pending")}</small>}
      {section === "people" && g.facts.ethnic_groups.length > 0 && <p className="country-identity"><strong>{en ? "Peoples & communities" : "Các dân tộc & cộng đồng"}</strong> {g.facts.ethnic_groups.join(" · ")} <small><a href={`https://www.wikidata.org/wiki/${g.facts.wikidata}`} target="_blank" rel="noopener noreferrer">Wikidata</a> · CC0</small></p>}
      {section === "festivals" && g.festivals.length > 0 && <div className="country-entity-grid">{g.festivals.map(f => <GuideEvent key={f.id} event={f} guide={g} language={language} en={en} />)}</div>}
      {blocks.map((b, i) => <article key={`${b.heading}-${i}`} className="country-guide-block"><h3>{b.heading}</h3>{b.text.split(/\n+/).filter(Boolean).slice(0, 6).map((t, k) => <p key={k}>{t}</p>)}<small><a href={b.source.url} target="_blank" rel="noopener noreferrer">{b.source.name} <ExternalLink size={11} className="inline" /></a> · {b.source.license}</small></article>)}
      {!blocks.length && !records.length && !(section === "festivals" && g.festivals.length) && <p className="muted-note">{en ? "No sourced content is available for this section yet." : "Chưa có nội dung có nguồn cho mục này."}</p>}
      <small className="muted-note">{en ? "Checked" : "Kiểm tra"} {new Date(g.checked_at).toLocaleDateString(language)}{g.unavailable.length ? ` · ${en ? "Unavailable" : "Không khả dụng"}: ${g.unavailable.join(", ")}` : ""}</small>
    </div>)}
  </section>;
}

function GuideEntity({record, guide}: {record: {id: string; name: string; url: string}; guide: CountryGuide}) {
  const photo = guide.photos.find(p => p.entity_id === record.id);
  return <figure className="country-entity"><a href={record.url} target="_blank" rel="noopener noreferrer">{photo && <img src={photo.url} alt={record.name} loading="lazy" />}<h3>{record.name}</h3></a>{photo && <figcaption><a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.author}</a> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a></figcaption>}</figure>;
}

const STATUS: Record<EventStatus, [string, string]> = { upcoming: ["Upcoming", "Sắp diễn ra"], ongoing: ["Happening now", "Đang diễn ra"], past: ["Past edition", "Đã diễn ra"], cancelled: ["Cancelled (source)", "Đã hủy (theo nguồn)"], postponed: ["Postponed (source)", "Hoãn (theo nguồn)"], annual: ["Annual", "Hằng năm"], undated: ["Date not in sources", "Nguồn chưa có ngày"] };
function GuideEvent({event, guide, language, en}: {event: CountryGuide["festivals"][number]; guide: CountryGuide; language: string; en: boolean}) {
  const photo = guide.photos.find(p => p.entity_id === event.id), { status, next } = eventStatus(event);
  return <figure className="country-entity"><a href={event.url} target="_blank" rel="noopener noreferrer">{photo && <img src={photo.url} alt={event.name} loading="lazy" />}<h3>{event.name}</h3></a>
    <p className="country-event-meta"><span data-status={status}>{STATUS[status][en ? 0 : 1]}</span>{next && <> · {new Date(next + "T00:00:00Z").toLocaleDateString(language, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</>}{!next && event.recurring && <> · {event.recurring}</>}{event.location && <> · {event.location}</>}</p>
    {photo && <figcaption><a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.author}</a> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a></figcaption>}</figure>;
}
