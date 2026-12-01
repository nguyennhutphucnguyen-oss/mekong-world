import { UI_COPY, formatUi, translateUiValue } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { countryName } from "@/lib/mekong/countries";
import { countryGuideQuery } from "@/lib/mekong/knowledge.queries";
import { CARE_SOURCES, CARE_TOPICS, DESTINATION_ENTRY, NATIONAL_ADVICE, fcdoEntryUrl, type CareTopic, type TextBlock } from "@/lib/mekong/knowledge";
import { useMekong } from "./context";

const TITLES: Record<CareTopic, [string, string]> = { visa: [UI_COPY.en.u_aedc0ed1a7, UI_COPY.vi.u_aedc0ed1a7], transport: [UI_COPY.en.u_df434ae067, UI_COPY.vi.u_df434ae067], weather: [UI_COPY.en.u_a517b7a201, UI_COPY.vi.u_a517b7a201], accommodation: [UI_COPY.en.u_0d3967bec1, UI_COPY.vi.u_0d3967bec1], currency: [UI_COPY.en.u_42d00a8fe2, UI_COPY.vi.u_42d00a8fe2], language: [UI_COPY.en.u_65074a8565, UI_COPY.vi.u_65074a8565], customs: [UI_COPY.en.u_be9c054ec3, UI_COPY.vi.u_be9c054ec3], internet: ["Internet & SIM", "Internet & SIM"], safety: [UI_COPY.en.u_78695786ab, UI_COPY.vi.u_78695786ab], luggage: [UI_COPY.en.u_486c17cdab, UI_COPY.vi.u_486c17cdab] };
type Official = { name: string; url: string };
function Source({ b }: { b: TextBlock }) { return <small className="care-source"><a href={b.source.url} target="_blank" rel="noopener noreferrer">{b.source.name} · {b.heading}</a> · {b.source.license}</small>; }

/** Travel Care personalised by nationality, destination and dates. Community guides are labelled; official links are marked separately. */
export function TravelCareGuide({ country, nationality, start, end }: { country: string; nationality: string | null; start: string; end: string }) {
 const uiCopy = useUiCopy();

  const { language, preferredLanguage } = useMekong(), en = language === "en";
  const q = useQuery(countryGuideQuery(country, preferredLanguage, "care")), g = q.data?.guide;
  const care = g?.sections["care"] ?? [];
  const pick = (heads: string[]) => heads.flatMap(h => care.filter(b => (b.original_heading ?? b.heading) === h)).slice(0, 2);
  const official: Partial<Record<CareTopic, Official[]>> = {
    visa: [...(DESTINATION_ENTRY[country] ? [DESTINATION_ENTRY[country]] : []), ...(nationality === "GB" ? [{ name: "GOV.UK entry requirements", url: fcdoEntryUrl(countryName(country, "en")) }] : []), ...(nationality && nationality !== "GB" && NATIONAL_ADVICE[nationality] ? [NATIONAL_ADVICE[nationality]] : [])],
    safety: nationality && NATIONAL_ADVICE[nationality] ? [NATIONAL_ADVICE[nationality]] : [],
  };
  const month = new Date(start + "T00:00:00Z").toLocaleDateString(uiCopy.locale, { month: "long", timeZone: "UTC" });
  return <details className="travel-care-guide"><summary><ShieldCheck size={16} />{en ? uiCopy.u_0846503cd3 : uiCopy.u_0846503cd3} · {countryName(country, language)}{nationality ? ` · ${en ? "for" : "cho"} ${countryName(nationality, language)}` : ""}</summary>
    {q.isPending ? <p aria-busy="true">{en ? uiCopy.u_b39f5723fa : uiCopy.u_b39f5723fa}</p> : !g ? <p role="status">{en ? uiCopy.u_6e83534cf4 : uiCopy.u_6e83534cf4}</p> : <>
      <p className="muted-note text-xs">{en ? uiCopy.u_dda1fac1a9 : uiCopy.u_dda1fac1a9} {en ? uiCopy.u_28198a6582 : uiCopy.u_28198a6582}: {start} → {end}.</p>
      {CARE_TOPICS.map(t => {
        const blocks = t === "weather" ? pick(["Climate"]) : t === "luggage" ? [] : pick(CARE_SOURCES[t]);
        const links = official[t] ?? [];
        return <section key={t} className="care-topic"><h4>{translateUiValue(TITLES[t][en ? 0 : 1], uiCopy.locale)}</h4>
          {t === "visa" && nationality === country && <p>{en ? uiCopy.u_d0203491d5 : uiCopy.u_d0203491d5}</p>}
          {t === "visa" && !nationality && <p className="muted-note">{en ? uiCopy.u_a8bd5d77b2 : uiCopy.u_a8bd5d77b2}</p>}
          {t === "currency" && g.facts.currencies.length > 0 && <p>{en ? uiCopy.u_c66a198668 : uiCopy.u_c66a198668}: <strong>{g.facts.currencies.join(", ")}</strong> · {en ? uiCopy.u_d68e137d34 : uiCopy.u_d68e137d34}</p>}
          {t === "language" && g.facts.languages.length > 0 && <p>{en ? uiCopy.u_92c3f1e43b : uiCopy.u_92c3f1e43b}: <strong>{g.facts.languages.join(", ")}</strong> · <Link to="/translate">{en ? uiCopy.u_ed50e514ef : uiCopy.u_ed50e514ef}</Link></p>}
          {t === "weather" && <p>{en ? formatUi(uiCopy.u_81978c7828, [month]) : formatUi(uiCopy.u_81978c7828, [month])} <Link to="/weather">{en ? uiCopy.u_708b02929c : uiCopy.u_708b02929c}</Link></p>}
          {t === "luggage" && <p className="muted-note">{en ? uiCopy.u_60e3d7e669 : uiCopy.u_60e3d7e669}</p>}
          {t === "safety" && <p>{en ? uiCopy.u_2d93242a2d : uiCopy.u_2d93242a2d}</p>}
          {links.map(l => <p key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer">✓ {l.name} <ExternalLink size={12} className="inline" /></a></p>)}
          {blocks.map(b => <div key={b.heading}><p className="care-text">{b.text}</p><Source b={b} /></div>)}
          {!blocks.length && !links.length && !["luggage", "weather", "safety", "currency", "language"].includes(t) && <p className="muted-note">{en ? uiCopy.u_f83764ca18 : uiCopy.u_f83764ca18}</p>}
        </section>;
      })}
      <small className="muted-note">{en ? uiCopy.u_6449afb133 : uiCopy.u_6449afb133}: {new Date(g.checked_at).toLocaleString(uiCopy.locale)}{g.unavailable.length ? ` · ${en ? uiCopy.u_592acb11ae : uiCopy.u_592acb11ae}: ${g.unavailable.join(", ")}` : ""}</small>
    </>}
  </details>;
}
