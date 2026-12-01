import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ExternalLink, Plane } from "lucide-react";
import { Button } from "@/components/ui/button";
import { countryGuideQuery } from "@/lib/mekong/knowledge.queries";
import { GUIDE_SECTIONS, type CountryGuide, type GuideSection } from "@/lib/mekong/knowledge";
import { useMekong } from "./context";
import { sceneryRecords } from "@/lib/mekong/knowledge-quality";
import { getTranslatedCountryGuide } from "@/lib/mekong/knowledge.functions";

const LABELS: Record<GuideSection, [string, string]> = { overview: ["Overview", "Tổng quan"], scenery: ["Scenery", "Cảnh quan"], heritage: ["Heritage", "Di sản"], people: ["People", "Con người"], culture: ["Culture", "Văn hóa"], cuisine: ["Cuisine", "Ẩm thực"], festivals: ["Festivals", "Lễ hội"], travel: ["Travel Guide", "Cẩm nang"], community: ["Community", "Cộng đồng"] };

/** Sourced nine-section country guide. Browsing a country never touches actual GPS. */
export function CountryGuidePanel({ country, section, onSection }: { country: string; section: GuideSection; onSection: (s: GuideSection) => void }) {
  const { preferredLanguage: language, user } = useMekong(), en = language !== "vi";
  const basic = useQuery(countryGuideQuery(country, "en", "overview", true));
  const full = useQuery({ ...countryGuideQuery(country), enabled: basic.isFetched });
  const localizedOptions = countryGuideQuery(country, language, section);
  const localized = useQuery({ ...localizedOptions, enabled: language !== "en" && !!full.data?.guide && section !== "community" });
  const client = useQueryClient(), translate = useServerFn(getTranslatedCountryGuide);
  const translation = useMutation({mutationFn: () => translate({data:{country,language,section}}), onSuccess: result => { if (result.guide) client.setQueryData(localizedOptions.queryKey,result); }});
  const q = language === "en" ? full : localized;
  const g = localized.data?.guide ?? full.data?.guide ?? basic.data?.guide;
  const records = g ? (section === "heritage" ? g.heritage.map(r => ({ ...r, url: r.unesco_url ?? r.url })) : section === "scenery" ? sceneryRecords(g.attractions, g.heritage).map(a => ({id:a.id,name:a.name,url:a.source_url})) : section === "cuisine" ? g.dishes : section === "festivals" ? g.festivals : []) : [];
  const blocks = g?.sections[section] ?? [];
  const nf = new Intl.NumberFormat(language);
  return <section className="country-guide" aria-label={en ? "Country guide" : "Cẩm nang quốc gia"}>
    {g && g.photos.length > 0 && <div className="country-guide-photos">{g.photos.filter(p => p.entity_id === g.facts.wikidata).slice(0, 6).map((p, i) => <figure key={p.url}><img src={p.url} alt={p.label} loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} /><figcaption><a href={p.source} target="_blank" rel="noopener noreferrer">{p.label} · {p.author}</a> · <a href={p.licenseUrl} target="_blank" rel="noopener noreferrer">{p.license}</a></figcaption></figure>)}</div>}
    {g && <dl className="country-facts">
      {g.facts.capital && <div><dt>{en ? "Capital" : "Thủ đô"}</dt><dd>{g.facts.capital}</dd></div>}
      {g.facts.population !== null && <div><dt>{en ? "Population" : "Dân số"}</dt><dd>{nf.format(g.facts.population)}</dd></div>}
      {g.facts.area_km2 !== null && <div><dt>{en ? "Area" : "Diện tích"}</dt><dd>{nf.format(g.facts.area_km2)} km²</dd></div>}
      {g.facts.currencies.length > 0 && <div><dt>{en ? "Currency" : "Tiền tệ"}</dt><dd>{g.facts.currencies.join(", ")}</dd></div>}
      {g.facts.languages.length > 0 && <div><dt>{g.facts.language_scope_verified ? (en ? "Official languages · unqualified claims" : "Ngôn ngữ chính thức · không giới hạn khu vực") : (en ? "Languages · scope unverified" : "Ngôn ngữ · chưa xác minh phạm vi")}</dt><dd>{g.facts.languages.join(", ")}</dd></div>}
      {g.facts.regional_languages.length > 0 && <div><dt>{en ? "Official languages · jurisdiction-qualified" : "Ngôn ngữ chính thức · giới hạn khu vực"}</dt><dd>{g.facts.regional_languages.join(", ")}</dd></div>}
      {g.facts.calling_code && <div><dt>{en ? "Calling code" : "Mã gọi"}</dt><dd>{g.facts.calling_code}</dd></div>}
      {g.facts.driving_side && <div><dt>{en ? "Driving side" : "Lái xe bên"}</dt><dd>{g.facts.driving_side}</dd></div>}
    </dl>}
    <Button asChild className="country-visit"><Link to="/journey" search={{ country }}><Plane />{en ? "Visit this country" : "Đến quốc gia này"}</Link></Button>
    <nav className="country-guide-tabs" aria-label={en ? "Guide sections" : "Mục cẩm nang"}>{GUIDE_SECTIONS.map(s => <Button key={s} variant="ghost" size="sm" aria-pressed={section === s} onClick={() => onSection(s)}>{LABELS[s][en ? 0 : 1]}</Button>)}</nav>
    {section !== "community" && (q.isPending ? <p aria-busy="true" className="muted-note">{en ? "Loading sourced guide… the first visit can take a moment." : "Đang tải cẩm nang có nguồn… lần đầu có thể mất chút thời gian."}</p> : !g ? <p role="status">{en ? "Guide sources are unavailable right now. Please try again later." : "Chưa tải được nguồn cẩm nang. Vui lòng thử lại sau."}</p> : <div className="country-guide-body">
      {records.length > 0 && <div className="country-entity-grid">{records.map(r => <GuideEntity key={r.id} record={r} guide={g} />)}</div>}
      {language !== "en" && <small className="muted-note">{g.language === language && g.translation_status === "localized" ? "Localized source" : g.language === language && g.translation_status === "ai" ? "AI translation · original source linked" : "Original English · translation unavailable or loading"}</small>}
      {user && language !== "en" && g.translation_status === "unavailable" && !localized.isFetching && <Button variant="outline" size="sm" disabled={translation.isPending} onClick={() => translation.mutate()}>{translation.isPending ? (en ? "Translating…" : "Đang dịch…") : (en ? "Translate this section" : "Dịch mục này")}</Button>}
      {translation.isError && <p role="status" className="muted-note">{en ? "Translation unavailable; original retained." : "Chưa dịch được; giữ nguyên nội dung gốc."}</p>}
      {blocks.map((b, i) => <article key={`${b.heading}-${i}`} className="country-guide-block"><h3>{b.heading}</h3>{b.text.split(/\n+/).filter(Boolean).slice(0, 6).map((t, k) => <p key={k}>{t}</p>)}<small><a href={b.source.url} target="_blank" rel="noopener noreferrer">{b.source.name} <ExternalLink size={11} className="inline" /></a> · {b.source.license}</small></article>)}
      {!blocks.length && !(section === "heritage" && g.heritage.length) && <p className="muted-note">{en ? "No sourced content is available for this section yet." : "Chưa có nội dung có nguồn cho mục này."}</p>}
      <small className="muted-note">{en ? "Checked" : "Kiểm tra"} {new Date(g.checked_at).toLocaleDateString(language)}{g.unavailable.length ? ` · ${en ? "Unavailable" : "Không khả dụng"}: ${g.unavailable.join(", ")}` : ""}</small>
    </div>)}
  </section>;
}

function GuideEntity({record, guide}: {record: {id: string; name: string; url: string}; guide: CountryGuide}) {
  const photo = guide.photos.find(p => p.entity_id === record.id);
  return <figure className="country-entity"><a href={record.url} target="_blank" rel="noopener noreferrer">{photo && <img src={photo.url} alt={record.name} loading="lazy" />}<h3>{record.name}</h3></a>{photo && <figcaption><a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.author}</a> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a></figcaption>}</figure>;
}
