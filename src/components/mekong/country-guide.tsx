import { UI_COPY, translateUiValue } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plane } from "lucide-react";
import { Button } from "@/components/ui/button";
import { countryGuideQuery, countryLandmarksQuery } from "@/lib/mekong/knowledge.queries";
import { COUNTRY_GUIDE_TABS, type CountryGuide, type CountryGuideTab } from "@/lib/mekong/knowledge";
import { countryName } from "@/lib/mekong/countries";
import { useMekong } from "./context";
import { sceneryRecords } from "@/lib/mekong/knowledge-quality";
import { CountryCoverCredit, GlobalCoverImage, useGlobalCover } from "./global-cover";

const LABELS: Record<CountryGuideTab, [string, string]> = { community: [UI_COPY.en.u_a0164a17bc, UI_COPY.vi.u_a0164a17bc], scenery: [UI_COPY.en.u_24c3fb90e4, UI_COPY.vi.u_24c3fb90e4], heritage: [UI_COPY.en.u_e7b22b5eab, UI_COPY.vi.u_e7b22b5eab] };
type Photo = CountryGuide["photos"][number];

/** Prefer a real landscape photo (first scenery place with a photo), then the stored cover. */
export function pickCountryCover(g: CountryGuide): Photo | null {
  for (const place of sceneryRecords(g.attractions, g.heritage)) {
    const photo = g.photos.find(p => p.entity_id === place.id);
    if (photo) return { ...photo, label: place.name };
  }
  return g.cover ?? g.photos.find(p => p.entity_id === g.facts.wikidata) ?? null;
}


/** Country page body: intro, share, cover, 2×2 facts, visit button, tabs. */
export function CountryGuidePanel({ country, section, onSection }: { country: string; section: CountryGuideTab; onSection: (s: CountryGuideTab) => void }) {
 const uiCopy = useUiCopy();

  const { preferredLanguage: language, language: uiLanguage } = useMekong(), en = language !== "vi";
  const global = useGlobalCover(country);
  const q = useQuery(countryGuideQuery(country, language, section, false, true));
  const g = q.data?.guide;
  const records = g ? (section === "heritage" ? g.heritage.map(r => ({ ...r, url: r.unesco_url ?? r.url })) : section === "scenery" ? sceneryRecords(g.attractions, g.heritage).map(a => ({ id: a.id, name: a.name, url: a.source_url })) : []) : [];
  const landmark = useQuery({...countryLandmarksQuery([country], language), enabled: global.failed}).data?.[country] ?? null;
  const cover = landmark ?? (g ? pickCountryCover(g) : null);
  const fallbackCover = cover ? { code: country, file: cover.url, country_en: countryName(country, "en"), country_vi: countryName(country, "vi"),
    landmark_en: cover.label, landmark_vi: cover.label, place_en: cover.label, author: cover.author, license: cover.license,
    license_url: cover.licenseUrl, source: cover.source } : null;
  const nf = new Intl.NumberFormat(en ? "en-US" : "vi-VN");
  const name = countryName(country, language);
  return <section className="country-guide" aria-label={en ? uiCopy.u_33f9ad78d7 : uiCopy.u_33f9ad78d7}>
    {global.cover && !global.failed ? <figure className="country-guide-cover"><div className="country-cover-frame global-country-cover">
      <GlobalCoverImage cover={global.cover} language={uiLanguage} reduced className="global-country-image" onError={global.onError}/>
      <CountryCoverCredit cover={global.cover} language={uiLanguage}/>
    </div></figure> : global.failed && fallbackCover && <figure className="country-guide-cover">
      <div className="country-cover-frame global-country-cover">
        <img className="global-country-image" src={fallbackCover.file} alt={fallbackCover.place_en} width={1200} height={500} loading="eager" fetchPriority="high" />
        <CountryCoverCredit cover={fallbackCover} language={uiLanguage}/>
      </div>
    </figure>}
    {g && <dl className="country-facts">
      {g.facts.capital && <div><dt>{en ? uiCopy.u_252065a8da : uiCopy.u_252065a8da}</dt><dd>{g.facts.capital}</dd></div>}
      {g.facts.population !== null && <div><dt>{en ? uiCopy.u_0cd2b57a4f : uiCopy.u_0cd2b57a4f}</dt><dd>{nf.format(g.facts.population)}</dd></div>}
      {g.facts.area_km2 !== null && <div><dt>{en ? uiCopy.u_143224db62 : uiCopy.u_143224db62}</dt><dd>{nf.format(Math.round(g.facts.area_km2))}{uiCopy.u_c69eca6ec1}</dd></div>}
      {g.facts.currencies.length > 0 && <div><dt>{en ? uiCopy.u_42d00a8fe2 : uiCopy.u_42d00a8fe2}</dt><dd>{g.facts.currencies.join(", ")}</dd></div>}
    </dl>}
    <Button asChild size="lg" className="country-visit"><Link to="/journey" search={{ country }}><Plane />{en ? uiCopy.u_59f9ff74b5 : uiCopy.u_59f9ff74b5}</Link></Button>
    <nav className="country-guide-tabs" aria-label={en ? uiCopy.u_88f15ceb5b : uiCopy.u_88f15ceb5b}>{COUNTRY_GUIDE_TABS.map(s => <Button key={s} variant="ghost" aria-pressed={section === s} onClick={() => onSection(s)}>{translateUiValue(LABELS[s][en ? 0 : 1], uiCopy.locale)}</Button>)}</nav>
    {section !== "community" && (q.isPending ? <p aria-busy="true" className="muted-note">{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p> : !g ? <p role="status">{en ? uiCopy.u_033ae6f733 : uiCopy.u_033ae6f733}</p> : <div className="country-guide-body">
      {records.length > 0 ? <div className="country-entity-grid">{records.map(r => <GuideEntity key={r.id} record={r} guide={g} />)}</div> : <p className="muted-note">{en ? uiCopy.u_d80384647f : uiCopy.u_d80384647f}</p>}
    </div>)}
  </section>;
}

/** Intro under the country title: Wikipedia summary in the reader's language, else a generic line. */
export function CountryIntro({ country }: { country: string }) {
 const uiCopy = useUiCopy();

  const { preferredLanguage: language } = useMekong(), en = language !== "vi";
  const q = useQuery(countryGuideQuery(country, language, "community", false, true));
  const summary = q.data?.guide?.summary;
  return <p className="country-intro">{summary || (en ? uiCopy.u_88bf5abd2f : uiCopy.u_88bf5abd2f)}</p>;
}

function GuideEntity({ record, guide }: { record: { id: string; name: string; url: string }; guide: CountryGuide }) {
  const photo = guide.photos.find(p => p.entity_id === record.id);
  return <figure className="country-entity"><a href={record.url} target="_blank" rel="noopener noreferrer">{photo && <img src={photo.url} alt={record.name} loading="lazy" />}<h3>{record.name}</h3></a>{photo && <figcaption><a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.author}</a> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a></figcaption>}</figure>;
}
