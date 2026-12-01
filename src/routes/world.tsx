import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { HomeCountrySearch } from "@/components/mekong/home-country-search";
import { CONTINENT_PHOTOS } from "@/lib/mekong/continent-imagery";
import { CountryFlag } from "@/components/mekong/country-flag";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Globe2, MapPin, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { supabase } from "@/integrations/supabase/client";
import { COUNTRY_CODES, countryFlag, countryFromProfile, countryName, searchCountries } from "@/lib/mekong/countries";
import { detectForumCountry } from "@/lib/mekong/forum.functions";
import { pageHead } from "@/lib/mekong/content";
import { worldDirectoryQuery } from "@/lib/mekong/world-directory.queries";
import { countryLandmarksQuery } from "@/lib/mekong/knowledge.queries";
import { CONTINENTS, continentName, continentOf, sortedCountries, topPhotoCountries } from "@/lib/mekong/continents";
export const Route = createFileRoute("/world")({ head: () => pageHead("MEKONG ❤️ WORLD Forum", "Explore public country and territory forums: authentic photos, local life and respectful global stories."), loader: ({context}) => context.queryClient.ensureQueryData(worldDirectoryQuery), component: World });
function World() {
 const uiCopy = useUiCopy();

  const { user, language, preferredLanguage, t } = useMekong(), en = language === "en";
  const search = "", [consent, setConsent] = useState(false), [locating, setLocating] = useState(false), [detected, setDetected] = useState<string | null>(null);
  const profile = useQuery({ queryKey: ["private", "currency-country", user?.id], enabled: !!user, queryFn: async () => { if (!user) return null; const r = await supabase.from("profiles").select("country").eq("id", user.id).single(); return r.data?.country ?? null; } });
  const suggested = detected ?? countryFromProfile(profile.data ?? "");
  const locate = useServerFn(detectForumCountry);
  function detect() {
    if (!consent) return;
    if (!navigator.geolocation) { toast.error(en ? uiCopy.u_be05a3068c : uiCopy.u_be05a3068c); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async p => {
      try { const c = await locate({ data: { latitude: p.coords.latitude, longitude: p.coords.longitude, consent: true, language } }); setDetected(c); if (!c) toast(en ? uiCopy.u_fb2ae6cb1e : uiCopy.u_fb2ae6cb1e); }
      catch { toast.error(en ? uiCopy.u_b5a16ba99d : uiCopy.u_b5a16ba99d); }
      finally { setLocating(false); }
    }, () => { setLocating(false); toast.error(en ? uiCopy.u_153936db82 : uiCopy.u_153936db82); }, { timeout: 10000, maximumAge: 300000 });
  }
  const { data: counts } = useSuspenseQuery(worldDirectoryQuery);
  const thumbs = useQuery(countryLandmarksQuery([...COUNTRY_CODES], preferredLanguage)).data ?? {};
  const thumb = (c: string) => { const p = thumbs[c]; return p ? <img className="country-thumb" src={p.url} alt={`${p.label} – ${countryName(c, language)}`} title={`${p.author} · ${p.license}`} loading="lazy" decoding="async" /> : null; };
  const codes = sortedCountries(searchCountries(search, language), counts, language);
  const top = topPhotoCountries(counts, language);
  const count = (code: string) => Number(counts.find(r=>r.country_code===code)?.photo_count ?? 0);
  return <div className="page-width forum-page fade-in"><header className="forum-heading"><p className="section-eyebrow">{en ? uiCopy.u_d91460196a : uiCopy.u_d91460196a}</p><h1>{uiCopy.u_72a61c3465}<span className="text-lotus">❤️</span>{uiCopy.u_1a5db92679}</h1><p>{en ? uiCopy.u_eb4f59cfe1 : uiCopy.u_eb4f59cfe1}</p><Globe2 className="text-gold" size={36}/></header>
    <section className="forum-discovery"><div className="forum-suggestion">{suggested && <Button asChild variant="secondary"><Link to="/world/$country" params={{ country: suggested }}><CountryFlag code={suggested} language={language}/> {countryName(suggested, language)} <span className="text-muted-foreground">· {en ? uiCopy.u_769bfe0482 : uiCopy.u_769bfe0482}</span><ArrowUpRight/></Link></Button>}<details><summary>{en ? uiCopy.u_8e5efa4aa1 : uiCopy.u_8e5efa4aa1}</summary><label className="evidence-row"><input type="checkbox" checked={consent} onChange={e => { setConsent(e.target.checked); if (!e.target.checked) setDetected(null); }}/>{en ? uiCopy.u_69e50d3b25 : uiCopy.u_69e50d3b25}</label><Button variant="outline" disabled={!consent || locating} onClick={detect}><MapPin/>{locating ? t.loading : (en ? uiCopy.u_4dd67f9dd4 : uiCopy.u_4dd67f9dd4)}</Button><small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">{uiCopy.u_fa78a333f9}</a></small></details></div></section>
    {!search && <section className="world-top-countries"><div className="forum-directory-heading"><h2>{en ? uiCopy.u_ca69fc6b56 : uiCopy.u_ca69fc6b56}</h2></div>{top.length ? <div className="world-top-list">{top.map((c,index)=><Button asChild variant="ghost" key={c}><Link to="/world/$country" params={{country:c}}><small>{index+1}</small><span className="country-flag"><CountryFlag code={c} language={language}/></span><strong>{countryName(c,language)}</strong><span>{count(c)} {en?uiCopy.u_df5b421217:uiCopy.u_df5b421217}</span></Link></Button>)}</div> : <p className="text-sm text-muted-foreground py-4">{en ? uiCopy.u_23f3d039cd : uiCopy.u_23f3d039cd}</p>}</section>}
    <div className="forum-directory-heading"><h2>{en ? uiCopy.u_035a37c3a5 : uiCopy.u_035a37c3a5}</h2><span>{codes.length}</span></div>
    <section className="world-continents" aria-label={en ? uiCopy.u_4664a3c131 : uiCopy.u_4664a3c131}>
      {CONTINENTS.map(continent => {
        const members = codes.filter(c => continentOf(c) === continent);
        const territoryCount = COUNTRY_CODES.filter(c => continentOf(c) === continent).length;
        const photo = CONTINENT_PHOTOS[continent];
        return <details key={continent} open={!!search && members.length > 0} className="world-continent">
          <summary className="world-continent-card">
            <img src={photo.url} alt={photo.label} loading="lazy" className="world-continent-image"/>
            <div className="world-continent-title"><strong>{continentName(continent, preferredLanguage)}</strong><span aria-label={en ? formatUi(uiCopy.u_350c37a447, [territoryCount]) : formatUi(uiCopy.u_350c37a447, [territoryCount])}>{territoryCount}</span></div>
          </summary>
          <div className="world-continent-content">
            <div className="country-grid" aria-label={`${continentName(continent, preferredLanguage)} country forums`}>
              {members.map(c => <Button asChild variant="ghost" className="country-link" key={c}><Link to="/world/$country" params={{country:c}}>{thumb(c)}<span className="country-flag" role="img" aria-label={countryName(c,language)}><CountryFlag code={c} language={language}/></span><span><strong>{countryName(c,language)}</strong><small>{count(c)} {en?uiCopy.u_132ad710f4:uiCopy.u_132ad710f4}</small></span><ArrowUpRight size={15}/></Link></Button>)}
            </div>
            <details className="world-continent-credit"><summary>{en ? uiCopy.u_5df0dc3d21 : uiCopy.u_5df0dc3d21}</summary><p><a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.author} · {photo.label}</a> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a> · {en ? uiCopy.u_bbea506ed6 : uiCopy.u_bbea506ed6}</p></details>
          </div>
        </details>;
      })}
    </section>
    <section className="world-search-list" aria-label={en ? uiCopy.u_3b5e29de03 : uiCopy.u_3b5e29de03}><HomeCountrySearch/></section>
    <div className="simple-community-links"><Link to="/gallery">{uiCopy.u_37857fa551}</Link><Link to="/create">{en?uiCopy.u_f4365b90d5:uiCopy.u_f4365b90d5}</Link></div>
    <details className="text-xs text-muted-foreground mt-6"><summary>{en?uiCopy.u_9daadab877:uiCopy.u_9daadab877}</summary><p><a href="https://github.com/mledoze/countries" target="_blank" rel="noopener noreferrer">{uiCopy.u_b3902b5efd}</a> · <a href="https://github.com/lipis/flag-icons" target="_blank" rel="noopener noreferrer">{uiCopy.u_79c79e8989}</a></p></details>
  </div>;
}