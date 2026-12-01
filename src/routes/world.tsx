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
  const { user, language, preferredLanguage, t } = useMekong(), en = language === "en";
  const search = "", [consent, setConsent] = useState(false), [locating, setLocating] = useState(false), [detected, setDetected] = useState<string | null>(null);
  const profile = useQuery({ queryKey: ["private", "currency-country", user?.id], enabled: !!user, queryFn: async () => { if (!user) return null; const r = await supabase.from("profiles").select("country").eq("id", user.id).single(); return r.data?.country ?? null; } });
  const suggested = detected ?? countryFromProfile(profile.data ?? "");
  const locate = useServerFn(detectForumCountry);
  function detect() {
    if (!consent) return;
    if (!navigator.geolocation) { toast.error(en ? "Location unavailable" : "Không có định vị"); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async p => {
      try { const c = await locate({ data: { latitude: p.coords.latitude, longitude: p.coords.longitude, consent: true, language } }); setDetected(c); if (!c) toast(en ? "Country lookup unavailable; choose any country" : "Không tra được quốc gia; hãy chọn thủ công"); }
      catch { toast.error(en ? "Country lookup unavailable" : "Không tra được quốc gia"); }
      finally { setLocating(false); }
    }, () => { setLocating(false); toast.error(en ? "Location unavailable; choose any country" : "Không có vị trí; chọn quốc gia thủ công"); }, { timeout: 10000, maximumAge: 300000 });
  }
  const { data: counts } = useSuspenseQuery(worldDirectoryQuery);
  const thumbs = useQuery(countryLandmarksQuery([...COUNTRY_CODES], preferredLanguage)).data ?? {};
  const thumb = (c: string) => { const p = thumbs[c]; return p ? <img className="country-thumb" src={p.url} alt={`${p.label} – ${countryName(c, language)}`} title={`${p.author} · ${p.license}`} loading="lazy" decoding="async" /> : null; };
  const codes = sortedCountries(searchCountries(search, language), counts, language);
  const top = topPhotoCountries(counts, language);
  const count = (code: string) => Number(counts.find(r=>r.country_code===code)?.photo_count ?? 0);
  return <div className="page-width forum-page fade-in"><header className="forum-heading"><p className="section-eyebrow">{en ? "LOCAL STORIES. GLOBAL CONNECTIONS." : "CÂU CHUYỆN ĐỊA PHƯƠNG. KẾT NỐI TOÀN CẦU."}</p><h1>MEKONG <span className="text-lotus">❤️</span> WORLD</h1><p>{en ? "People, culture and everyday life. Across borders, together." : "Con người, văn hóa và cuộc sống. Kết nối vượt biên giới."}</p><Globe2 className="text-gold" size={36}/></header>
    <section className="forum-discovery"><div className="forum-suggestion">{suggested && <Button asChild variant="secondary"><Link to="/world/$country" params={{ country: suggested }}><CountryFlag code={suggested} language={language}/> {countryName(suggested, language)} <span className="text-muted-foreground">· {en ? "Suggested" : "Đề xuất"}</span><ArrowUpRight/></Link></Button>}<details><summary>{en ? "Suggest from my location" : "Đề xuất từ vị trí của tôi"}</summary><label className="evidence-row"><input type="checkbox" checked={consent} onChange={e => { setConsent(e.target.checked); if (!e.target.checked) setDetected(null); }}/>{en ? "Share coordinates with OpenStreetMap for a country suggestion only" : "Chia sẻ tọa độ với OpenStreetMap chỉ để đề xuất quốc gia"}</label><Button variant="outline" disabled={!consent || locating} onClick={detect}><MapPin/>{locating ? t.loading : (en ? "Use my location" : "Dùng vị trí của tôi")}</Button><small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a></small></details></div></section>
    {!search && <section className="world-top-countries"><div className="forum-directory-heading"><h2>{en ? "Most photographed" : "Nhiều ảnh nhất"}</h2></div>{top.length ? <div className="world-top-list">{top.map((c,index)=><Button asChild variant="ghost" key={c}><Link to="/world/$country" params={{country:c}}><small>{index+1}</small><span className="country-flag"><CountryFlag code={c} language={language}/></span><strong>{countryName(c,language)}</strong><span>{count(c)} {en?"photos":"ảnh"}</span></Link></Button>)}</div> : <p className="text-sm text-muted-foreground py-4">{en ? "No eligible public photos yet." : "Chưa có ảnh công khai đủ điều kiện."}</p>}</section>}
    <div className="forum-directory-heading"><h2>{en ? "Countries & territories" : "Quốc gia & vùng lãnh thổ"}</h2><span>{codes.length}</span></div>
    <section className="world-continents" aria-label={en ? "Seven continents" : "Bảy châu lục"}>
      {CONTINENTS.map(continent => {
        const members = codes.filter(c => continentOf(c) === continent);
        const territoryCount = COUNTRY_CODES.filter(c => continentOf(c) === continent).length;
        const photo = CONTINENT_PHOTOS[continent];
        return <details key={continent} open={!!search && members.length > 0} className="world-continent">
          <summary className="world-continent-card">
            <img src={photo.url} alt={photo.label} loading="lazy" className="world-continent-image"/>
            <div className="world-continent-title"><strong>{continentName(continent, preferredLanguage)}</strong><span aria-label={en ? `${territoryCount} countries and territories` : `${territoryCount} quốc gia và vùng lãnh thổ`}>{territoryCount}</span></div>
          </summary>
          <div className="world-continent-content">
            <div className="country-grid" aria-label={`${continentName(continent, preferredLanguage)} country forums`}>
              {members.map(c => <Button asChild variant="ghost" className="country-link" key={c}><Link to="/world/$country" params={{country:c}}>{thumb(c)}<span className="country-flag" role="img" aria-label={countryName(c,language)}><CountryFlag code={c} language={language}/></span><span><strong>{countryName(c,language)}</strong><small>{count(c)} {en?"public photos":"ảnh công khai"}</small></span><ArrowUpRight size={15}/></Link></Button>)}
            </div>
            <details className="world-continent-credit"><summary>{en ? "Photo credit" : "Nguồn ảnh"}</summary><p><a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.author} · {photo.label}</a> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a> · {en ? "Resized; display crop" : "Thu nhỏ; cắt theo màn hình"}</p></details>
          </div>
        </details>;
      })}
    </section>
    <section className="world-az" aria-label={en ? "All countries and territories A–Z" : "Tất cả quốc gia và vùng lãnh thổ A–Z"}><div className="forum-directory-heading"><h2>{en ? "Country guides A–Z" : "Cẩm nang quốc gia A–Z"}</h2><span>{codes.length}</span></div>
      <div className="country-grid">{[...codes].sort((a, b) => countryName(a, language).localeCompare(countryName(b, language), language)).map(c => <Button asChild variant="ghost" className="country-link" key={c}><Link to="/world/$country" params={{country:c}}>{thumb(c)}<span className="country-flag" role="img" aria-label={countryName(c,language)}><CountryFlag code={c} language={language}/></span><span><strong>{countryName(c,language)}</strong><small>{count(c)} {en?"public photos":"ảnh công khai"}</small></span><ArrowUpRight size={15}/></Link></Button>)}</div></section>
    <div className="simple-community-links"><Link to="/gallery">Mekong Beauty</Link><Link to="/create">{en?"Share a moment":"Chia sẻ khoảnh khắc"}</Link></div>
    <details className="text-xs text-muted-foreground mt-6"><summary>{en?"Credits":"Ghi công"}</summary><p><a href="https://github.com/mledoze/countries" target="_blank" rel="noopener noreferrer">Country geography · ODbL</a> · <a href="https://github.com/lipis/flag-icons" target="_blank" rel="noopener noreferrer">Flag images · MIT</a></p></details>
  </div>;
}