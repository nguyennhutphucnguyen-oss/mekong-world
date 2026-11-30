import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Globe2, Search, MapPin, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMekong } from "@/components/mekong/context";
import { supabase } from "@/integrations/supabase/client";
import { countryFlag, countryFromProfile, countryName, searchCountries } from "@/lib/mekong/countries";
import { detectForumCountry } from "@/lib/mekong/forum.functions";
import { pageHead } from "@/lib/mekong/content";
import { worldDirectoryQuery } from "@/lib/mekong/world-directory.queries";
import { CONTINENTS, CONTINENT_NAMES, continentOf, sortedCountries, topPhotoCountries } from "@/lib/mekong/continents";
export const Route = createFileRoute("/world")({ head: () => pageHead("MEKONG ❤️ WORLD Forum", "Explore public country and territory forums: authentic photos, local life and respectful global stories."), loader: ({context}) => context.queryClient.ensureQueryData(worldDirectoryQuery), component: World });
function World() {
  const { user, language, t } = useMekong(), en = language === "en";
  const [search, setSearch] = useState(""), [consent, setConsent] = useState(false), [locating, setLocating] = useState(false), [detected, setDetected] = useState<string | null>(null);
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
  const codes = sortedCountries(searchCountries(search, language), counts, language);
  const top = topPhotoCountries(counts, language);
  const count = (code: string) => Number(counts.find(r=>r.country_code===code)?.photo_count ?? 0);
  return <div className="page-width forum-page fade-in"><header className="forum-heading"><p className="section-eyebrow">{en ? "LOCAL STORIES. GLOBAL CONNECTIONS." : "CÂU CHUYỆN ĐỊA PHƯƠNG. KẾT NỐI TOÀN CẦU."}</p><h1>MEKONG <span className="text-lotus">❤️</span> WORLD</h1><p>{en ? "People, culture and everyday life. Across borders, together." : "Con người, văn hóa và cuộc sống. Kết nối vượt biên giới."}</p><Globe2 className="text-gold" size={36}/></header>
    <section className="forum-discovery"><div className="forum-search"><Search size={19}/><Input aria-label={en ? "Search countries and territories" : "Tìm quốc gia và vùng lãnh thổ"} placeholder={en ? "Search countries and territories" : "Tìm quốc gia và vùng lãnh thổ"} maxLength={100} value={search} onChange={e => setSearch(e.target.value)}/></div>
    <div className="forum-suggestion">{suggested && <Button asChild variant="secondary"><Link to="/world/$country" params={{ country: suggested }}>{countryFlag(suggested)} {countryName(suggested, language)} <span className="text-muted-foreground">· {en ? "Suggested" : "Đề xuất"}</span><ArrowUpRight/></Link></Button>}<details><summary>{en ? "Suggest from my location" : "Đề xuất từ vị trí của tôi"}</summary><label className="evidence-row"><input type="checkbox" checked={consent} onChange={e => { setConsent(e.target.checked); if (!e.target.checked) setDetected(null); }}/>{en ? "Share coordinates with OpenStreetMap for a country suggestion only" : "Chia sẻ tọa độ với OpenStreetMap chỉ để đề xuất quốc gia"}</label><Button variant="outline" disabled={!consent || locating} onClick={detect}><MapPin/>{locating ? t.loading : (en ? "Use my location" : "Dùng vị trí của tôi")}</Button><small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a></small></details></div></section>
    {!search && <section className="world-top-countries"><div className="forum-directory-heading"><h2>{en ? "Most photographed" : "Nhiều ảnh nhất"}</h2></div>{top.length ? <div className="world-top-list">{top.map((c,index)=><Button asChild variant="ghost" key={c}><Link to="/world/$country" params={{country:c}}><small>{index+1}</small><span className="country-flag">{countryFlag(c)}</span><strong>{countryName(c,language)}</strong><span>{count(c)} {en?"photos":"ảnh"}</span></Link></Button>)}</div> : <p className="text-sm text-muted-foreground py-4">{en ? "No eligible public photos yet." : "Chưa có ảnh công khai đủ điều kiện."}</p>}</section>}
    <div className="forum-directory-heading"><h2>{en ? "Countries & territories" : "Quốc gia & vùng lãnh thổ"}</h2><span>{codes.length}</span></div>
    <section className="world-continents" aria-label={en ? "Seven continents" : "Bảy châu lục"}>{CONTINENTS.map(continent=>{const members=codes.filter(c=>continentOf(c)===continent);return <details key={continent} open={!!search} className="world-continent"><summary><strong>{en ? continent : CONTINENT_NAMES[continent]}</strong><span>{members.length}</span></summary><div className="country-grid" aria-label={`${continent} country forums`}>{members.map(c=><Button asChild variant="ghost" className="country-link" key={c}><Link to="/world/$country" params={{country:c}}><span className="country-flag" role="img" aria-label={countryName(c,language)}>{countryFlag(c)}</span><span><strong>{countryName(c,language)}</strong><small>{count(c)} {en?"public photos":"ảnh công khai"}</small></span><ArrowUpRight size={15}/></Link></Button>)}</div></details>;})}</section>
    {!codes.length && <p className="gallery-empty">{en ? "No countries match your search." : "Không tìm thấy quốc gia."}</p>}
    <div className="simple-community-links"><Link to="/gallery">Mekong Beauty</Link><Link to="/gallery" search={{mystery:true}}>Mekong Mystery</Link><Link to="/create">{en?"Share a moment":"Chia sẻ khoảnh khắc"}</Link></div>
    <p className="text-xs text-muted-foreground mt-6"><a href="https://github.com/mledoze/countries" target="_blank" rel="noopener noreferrer">world-countries 5.1.0 · ODbL</a> · {en?"Geographic directory assignments; transcontinental entries appear once.":"Phân nhóm địa lý; mỗi quốc gia liên châu lục xuất hiện một lần."}</p>
  </div>;
}