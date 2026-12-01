import { CountryFlag } from "@/components/mekong/country-flag";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Search, ArrowRight, Navigation, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { SmartShowcase } from "@/components/mekong/smart-showcase";
import { SmartArrival } from "@/components/mekong/smart-arrival";
import { countryGuideQuery, nearbyReferencesQuery } from "@/lib/mekong/knowledge.queries";
import { RecentMoments } from "@/components/mekong/recent-moments";
import { HomeHero } from "@/components/mekong/home-hero";
import { HomeDestinationPicker } from "@/components/mekong/home-destination-picker";
import { SafetyAlerts } from "@/components/mekong/safety-alerts";
import { useDiscoveryLocation } from "@/components/mekong/discovery-location";
import { discoveryQuery } from "@/lib/mekong/queries";
import { globalExploreQuery } from "@/lib/mekong/global-places.queries";
import { publicSafetyQuery } from "@/lib/mekong/safety.queries";
import { findWeatherLocation, getMySafety } from "@/lib/mekong/safety.functions";
import { lookupGlobalLocation } from "@/lib/mekong/global-places.functions";
import { homeSearchSchema, homeExploreFilters, genuineRecommendations, homeSafetyAlerts, destinationQuery, forecastPointMatches, type HomeSelection } from "@/lib/mekong/home-discovery";
import { countryFromProfile, countryName, searchCountries } from "@/lib/mekong/countries";
import { pageHead } from "@/lib/mekong/content";

export const Route = createFileRoute("/")({
  validateSearch: homeSearchSchema,
  head: () => pageHead("From Mekong to the World", "Explore genuine nearby restaurants, cafés and places worldwide with destination discovery, real weather and relevant travel safety updates."),
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(discoveryQuery), context.queryClient.ensureQueryData(globalExploreQuery({})), context.queryClient.ensureQueryData(publicSafetyQuery)]);
  },
  component: Home,
});
function Home() {
  const { language, user, preferredLanguage } = useMekong(), en = language === "en";
  const selection = Route.useSearch(), navigate = useNavigate(), gps = useDiscoveryLocation();
  const { data: base } = useSuspenseQuery(globalExploreQuery({}));
  const { data: safety } = useSuspenseQuery(publicSafetyQuery);
  const [search, setSearch] = useState("");
  const find = useServerFn(findWeatherLocation), lookup = useServerFn(lookupGlobalLocation), mine = useServerFn(getMySafety);
  const isDestination = selection.mode === "destination";
  const filters = homeExploreFilters(selection, gps.position);
  const results = useQuery({ ...globalExploreQuery(filters ?? {}), enabled: filters !== null, retry: false });
  const areaQuery = destinationQuery(selection, language);
  const destination = useQuery({ queryKey: ["weather-location-search", areaQuery, language], queryFn: () => find({ data: { q: areaQuery, language } }), enabled: isDestination && areaQuery.length >= 3, staleTime: 604800000, retry: false });
  const actualArea = useQuery({ queryKey: ["home-actual-area", gps.position, language, !!user], queryFn: async () => {
    if (!gps.position) return null;
    if (user) return lookup({ data: { ...gps.position, consent: true, language } });
    const result = await find({ data: { q: `${gps.position.latitude.toFixed(4)}, ${gps.position.longitude.toFixed(4)}`, language } });
    const p = result.rows[0];
    return p?.country_code ? { country: p.country_code, city: p.name, locality: "", region: "" } : null;
  }, enabled: !!gps.position, staleTime: 604800000, retry: false });
  const forecastLocation = destination.data?.rows.find(p => forecastPointMatches(p, selection)) ?? null;
  const activePoint = isDestination ? forecastLocation : gps.position;
  const country = isDestination ? selection.country ?? null : actualArea.data?.country ?? null;
  const areaName = isDestination ? [selection.locality, selection.city, country ? countryName(country, language) : ""].filter(Boolean).join(", ") : (actualArea.data?.city || (en ? "Actual GPS" : "GPS hiện tại"));
  const privateSafety = useQuery({ queryKey: ["private", "my-safety", user?.id], queryFn: () => mine(), enabled: !!user, staleTime: 60000, refetchInterval: 300000, refetchIntervalInBackground: false, retry: false });
  const alerts = homeSafetyAlerts(safety.rows, gps.position, privateSafety.data?.rows ?? []);
  const recommendations = genuineRecommendations(results.data?.places ?? [], selection, gps.position, new Date().getMonth() + 1);
  const nearbyRefs = useQuery(nearbyReferencesQuery(activePoint ? { latitude: activePoint.latitude, longitude: activePoint.longitude } : null, preferredLanguage));
  // Country-only destinations have no point: fall back to the sourced country guide's attractions.
  const countryRefs = useQuery({ ...countryGuideQuery(country ?? "VN", preferredLanguage), enabled: isDestination && !activePoint && !!country });
  const refs = activePoint ? nearbyRefs : { data: { rows: countryRefs.data?.guide?.attractions ?? [] }, isError: countryRefs.isError, isFetching: countryRefs.isFetching };
  const slugOf = (id: string | null) => (results.data?.categories ?? base.categories).find(c => c.id === id)?.slug;
  const countrySuggestions = search.trim().length >= 2 ? searchCountries(search, language).slice(0, 5) : [];
  function selectArea(area: HomeSelection) { setSearch(""); void navigate({ to: "/", search: area }); }
  function nearMe() { selectArea({ mode: "nearby" }); if (!gps.position) gps.locate(); }
  function submitSearch() {
    const matched = countryFromProfile(search);
    if (matched) { selectArea({ mode: "destination", country: matched }); return; }
    void navigate({ to: "/explore", search: { ...(filters ?? {}), q: search } });
  }
  const exploreArea = filters ?? (isDestination && selection.country ? { country: selection.country } : {});
  return <div className="adaptive-home fade-in">
    <HomeHero country={country} point={activePoint} origin={isDestination ? "destination" : "gps"} area={areaName} city={selection.city??actualArea.data?.city??""} locality={selection.locality??actualArea.data?.locality??""}/>
    <div className="page-width home-discovery-body">
      <HomeDestinationPicker selection={selection} locations={results.data?.locations ?? base.locations} onSelect={selectArea} onNearby={nearMe} onForget={gps.clear} locating={gps.locating} hasGPS={!!gps.position}/>
      <form className="home-search" onSubmit={e => { e.preventDefault(); submitSearch(); }}>
        <Search className="text-primary" size={20}/><input aria-label={en ? "Search countries, cities or places" : "Tìm quốc gia, thành phố hoặc địa điểm"} placeholder={en ? "Find a country, city or a place to chill…" : "Tìm quốc gia bạn muốn chill …."} value={search} maxLength={120} onChange={e => setSearch(e.target.value)}/><Button size="icon" type="submit" aria-label={en ? "Search" : "Tìm kiếm"}><ArrowRight/></Button>
      </form>
      {countrySuggestions.length > 0 && <div className="home-search-suggestions" aria-label={en ? "Matching countries" : "Quốc gia phù hợp"}>{countrySuggestions.map(c => <Button key={c} variant="ghost" onClick={() => selectArea({ mode: "destination", country: c })}><CountryFlag code={c} language={language}/> {countryName(c, language)}</Button>)}</div>}
      <section className="home-recommendations" aria-label={en ? "Local recommendations" : "Gợi ý địa phương"}>
        <div className="home-section-heading"><div><p className="section-eyebrow">{isDestination ? (en ? "YOUR NEXT STOP" : "ĐIỂM ĐẾN TIẾP THEO") : (en ? "A LITTLE CLOSER" : "GẦN BẠN HƠN")}</p><h2>{isDestination ? (en ? "Around your destination" : "Quanh điểm đến của bạn") : (en ? "Good places, close by" : "Chốn hay, ngay gần bạn")}</h2></div><Button asChild variant="ghost" size="icon"><Link to="/explore" search={exploreArea} aria-label={en ? "Explore all categories" : "Khám phá mọi danh mục"}><ArrowRight/></Link></Button></div>
        {filters === null && !activePoint && !(isDestination && country) ? <p className="home-empty-message">{en?"Choose a destination or allow location.":"Chọn điểm đến hoặc cho phép vị trí."} <Button variant="ghost" size="icon" aria-label={en?"Use location once":"Dùng vị trí một lần"} title={en?"Use location once":"Dùng vị trí một lần"} disabled={gps.locating} onClick={nearMe}><MapPin/></Button></p> : results.isError && refs.isError ? <p className="home-empty-message" role="status">{en ? "Places are unavailable right now. Please try again." : "Chưa tải được địa điểm. Vui lòng thử lại."}</p> : <SmartShowcase places={recommendations} slugOf={slugOf} refs={refs.data?.rows ?? []} point={activePoint ? { latitude: activePoint.latitude, longitude: activePoint.longitude } : null} loading={results.isFetching || refs.isFetching}/>}
        <Link className="home-explore-more" to="/explore" search={{ ...exploreArea, sort: "reliable" }}>{en ? "Explore more · ranked by rating" : "Khám phá thêm · xếp theo đánh giá"}<ArrowRight size={14}/></Link>
      </section>
      {alerts.length > 0 && <details className="home-relevant-alerts"><summary>{en ? "Relevant travel updates" : "Cập nhật chuyến đi phù hợp"} · {alerts.length}</summary><SafetyAlerts rows={alerts}/></details>}
      {isDestination && destination.data?.unavailable && <p className="home-service-note" role="status">{en ? "Destination coordinates are unavailable; weather effects are off. Place search still uses your selected area." : "Chưa có tọa độ điểm đến; hiệu ứng thời tiết đã tắt. Tìm địa điểm vẫn theo khu vực đã chọn."}</p>}
      <SmartArrival/>
      <RecentMoments country={country}/>
      <section className="home-community-links"><Link to="/gallery">Mekong Beauty<ArrowRight size={15}/></Link><Link to="/community">{en ? "Local stories" : "Chuyện địa phương"}<ArrowRight size={15}/></Link><Link to="/world">MEKONG ❤️ WORLD<ArrowRight size={15}/></Link></section>
    </div>
  </div>;
}
