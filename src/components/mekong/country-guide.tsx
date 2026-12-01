import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plane } from "lucide-react";
import { Button } from "@/components/ui/button";
import { countryGuideQuery, countryLandmarksQuery } from "@/lib/mekong/knowledge.queries";
import { COUNTRY_GUIDE_TABS, type CountryGuide, type CountryGuideTab } from "@/lib/mekong/knowledge";
import { countryName } from "@/lib/mekong/countries";
import { useMekong } from "./context";
import { sceneryRecords } from "@/lib/mekong/knowledge-quality";

const LABELS: Record<CountryGuideTab, [string, string]> = { community: ["Community", "Cộng đồng"], scenery: ["Scenery", "Cảnh quan"], heritage: ["Heritage", "Di sản"] };
type Photo = CountryGuide["photos"][number];

/** Prefer a real landscape photo (first scenery place with a photo), then the stored cover. */
export function pickCountryCover(g: CountryGuide): Photo | null {
  for (const place of sceneryRecords(g.attractions, g.heritage)) {
    const photo = g.photos.find(p => p.entity_id === place.id);
    if (photo) return { ...photo, label: place.name };
  }
  return g.cover ?? g.photos.find(p => p.entity_id === g.facts.wikidata) ?? null;
}

/** Short credit shown on the photo: author name only, max 24 chars. */
function shortCredit(author: string) {
  const clean = author.replace(/<[^>]*>/g, "").trim();
  return clean.length > 24 ? `${clean.slice(0, 23)}…` : clean;
}

/** Country page body: intro, share, cover, 2×2 facts, visit button, tabs. */
export function CountryGuidePanel({ country, section, onSection }: { country: string; section: CountryGuideTab; onSection: (s: CountryGuideTab) => void }) {
  const { preferredLanguage: language } = useMekong(), en = language !== "vi";
  const q = useQuery(countryGuideQuery(country, language, section, false, true));
  const g = q.data?.guide;
  const records = g ? (section === "heritage" ? g.heritage.map(r => ({ ...r, url: r.unesco_url ?? r.url })) : section === "scenery" ? sceneryRecords(g.attractions, g.heritage).map(a => ({ id: a.id, name: a.name, url: a.source_url })) : []) : [];
  const landmark = useQuery(countryLandmarksQuery([country], language)).data?.[country] ?? null;
  const cover = landmark ?? (g ? pickCountryCover(g) : null);
  const nf = new Intl.NumberFormat(en ? "en-US" : "vi-VN");
  const name = countryName(country, language);
  return <section className="country-guide" aria-label={en ? "Country guide" : "Cẩm nang quốc gia"}>
    {cover && <figure className="country-guide-cover">
      <div className="country-cover-frame">
        <img src={cover.url} alt={cover.label} width={cover.width} height={cover.height} loading="eager" fetchPriority="high" />
        {cover.author && <a className="country-cover-credit" href={cover.source} target="_blank" rel="noopener noreferrer" title={`${cover.author} · ${cover.license}`}>{shortCredit(cover.author)}</a>}
      </div>
      <figcaption>{cover.label} – {name} <a href={cover.licenseUrl} target="_blank" rel="noopener noreferrer" className="country-cover-license">{cover.license}</a></figcaption>
    </figure>}
    {g && <dl className="country-facts">
      {g.facts.capital && <div><dt>{en ? "Capital" : "Thủ đô"}</dt><dd>{g.facts.capital}</dd></div>}
      {g.facts.population !== null && <div><dt>{en ? "Population" : "Dân số"}</dt><dd>{nf.format(g.facts.population)}</dd></div>}
      {g.facts.area_km2 !== null && <div><dt>{en ? "Area" : "Diện tích"}</dt><dd>{nf.format(Math.round(g.facts.area_km2))} km²</dd></div>}
      {g.facts.currencies.length > 0 && <div><dt>{en ? "Currency" : "Tiền tệ"}</dt><dd>{g.facts.currencies.join(", ")}</dd></div>}
    </dl>}
    <Button asChild size="lg" className="country-visit"><Link to="/journey" search={{ country }}><Plane />{en ? "Visit this country" : "Đến quốc gia này"}</Link></Button>
    <nav className="country-guide-tabs" aria-label={en ? "Guide sections" : "Mục cẩm nang"}>{COUNTRY_GUIDE_TABS.map(s => <Button key={s} variant="ghost" aria-pressed={section === s} onClick={() => onSection(s)}>{LABELS[s][en ? 0 : 1]}</Button>)}</nav>
    {section !== "community" && (q.isPending ? <p aria-busy="true" className="muted-note">{en ? "Loading…" : "Đang tải…"}</p> : !g ? <p role="status">{en ? "Sources are unavailable right now." : "Chưa tải được nguồn."}</p> : <div className="country-guide-body">
      {records.length > 0 ? <div className="country-entity-grid">{records.map(r => <GuideEntity key={r.id} record={r} guide={g} />)}</div> : <p className="muted-note">{en ? "No sourced places available yet." : "Chưa có địa điểm có nguồn."}</p>}
    </div>)}
  </section>;
}

/** Intro under the country title: Wikipedia summary in the reader's language, else a generic line. */
export function CountryIntro({ country }: { country: string }) {
  const { preferredLanguage: language } = useMekong(), en = language !== "vi";
  const q = useQuery(countryGuideQuery(country, language, "community", false, true));
  const summary = q.data?.guide?.summary;
  return <p className="country-intro">{summary || (en ? "Culture, people and stories from everyday life." : "Văn hóa, con người và câu chuyện đời thường.")}</p>;
}

function GuideEntity({ record, guide }: { record: { id: string; name: string; url: string }; guide: CountryGuide }) {
  const photo = guide.photos.find(p => p.entity_id === record.id);
  return <figure className="country-entity"><a href={record.url} target="_blank" rel="noopener noreferrer">{photo && <img src={photo.url} alt={record.name} loading="lazy" />}<h3>{record.name}</h3></a>{photo && <figcaption><a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.author}</a> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a></figcaption>}</figure>;
}
