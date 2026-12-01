import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plane } from "lucide-react";
import { Button } from "@/components/ui/button";
import { countryGuideQuery } from "@/lib/mekong/knowledge.queries";
import { COUNTRY_GUIDE_TABS, type CountryGuide, type CountryGuideTab } from "@/lib/mekong/knowledge";
import { useMekong } from "./context";
import { sceneryRecords } from "@/lib/mekong/knowledge-quality";

const LABELS: Record<CountryGuideTab, [string, string]> = { community: ["Community", "Cộng đồng"], scenery: ["Scenery", "Cảnh quan"], heritage: ["Heritage", "Di sản"] };

/** One image-first guide for every ISO territory, isolated from full travel-data consumers. */
export function CountryGuidePanel({ country, section, onSection }: { country: string; section: CountryGuideTab; onSection: (s: CountryGuideTab) => void }) {
  const { preferredLanguage: language } = useMekong(), en = language !== "vi";
  const q = useQuery(countryGuideQuery(country, language, section, false, true));
  const g = q.data?.guide;
  const records = g ? (section === "heritage" ? g.heritage.map(r => ({ ...r, url: r.unesco_url ?? r.url })) : section === "scenery" ? sceneryRecords(g.attractions, g.heritage).map(a => ({ id: a.id, name: a.name, url: a.source_url })) : []) : [];
  const cover = g?.cover ?? g?.photos.find(p => p.entity_id === g.facts.wikidata) ?? null;
  const nf = new Intl.NumberFormat(language);
  return <section className="country-guide" aria-label={en ? "Country guide" : "Cẩm nang quốc gia"}>
    {cover && <figure className="country-guide-cover"><img src={cover.url} alt={cover.label} width={cover.width} height={cover.height} loading="eager" fetchPriority="high" /><figcaption><a href={cover.source} target="_blank" rel="noopener noreferrer">{cover.label} · {cover.author}</a> · <a href={cover.licenseUrl} target="_blank" rel="noopener noreferrer">{cover.license}</a></figcaption></figure>}
    {g && <dl className="country-facts">
      {g.facts.capital && <div><dt>{en ? "Capital" : "Thủ đô"}</dt><dd>{g.facts.capital}</dd></div>}
      {g.facts.population !== null && <div><dt>{en ? "Population" : "Dân số"}</dt><dd>{nf.format(g.facts.population)}</dd></div>}
      {g.facts.area_km2 !== null && <div><dt>{en ? "Area" : "Diện tích"}</dt><dd>{nf.format(g.facts.area_km2)} km²</dd></div>}
      {g.facts.currencies.length > 0 && <div><dt>{en ? "Currency" : "Tiền tệ"}</dt><dd>{g.facts.currencies.join(", ")}</dd></div>}
    </dl>}
    <Button asChild className="country-visit"><Link to="/journey" search={{ country }}><Plane />{en ? "Visit this country" : "Đến quốc gia này"}</Link></Button>
    <nav className="country-guide-tabs" aria-label={en ? "Guide sections" : "Mục cẩm nang"}>{COUNTRY_GUIDE_TABS.map(s => <Button key={s} variant="ghost" size="sm" aria-pressed={section === s} onClick={() => onSection(s)}>{LABELS[s][en ? 0 : 1]}</Button>)}</nav>
    {section !== "community" && (q.isPending ? <p aria-busy="true" className="muted-note">{en ? "Loading…" : "Đang tải…"}</p> : !g ? <p role="status">{en ? "Sources are unavailable right now." : "Chưa tải được nguồn."}</p> : <div className="country-guide-body">
      {records.length > 0 ? <div className="country-entity-grid">{records.map(r => <GuideEntity key={r.id} record={r} guide={g} />)}</div> : <p className="muted-note">{en ? "No sourced places available yet." : "Chưa có địa điểm có nguồn."}</p>}
    </div>)}
  </section>;
}

function GuideEntity({ record, guide }: { record: { id: string; name: string; url: string }; guide: CountryGuide }) {
  const photo = guide.photos.find(p => p.entity_id === record.id);
  return <figure className="country-entity"><a href={record.url} target="_blank" rel="noopener noreferrer">{photo && <img src={photo.url} alt={record.name} loading="lazy" />}<h3>{record.name}</h3></a>{photo && <figcaption><a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.author}</a> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a></figcaption>}</figure>;
}
