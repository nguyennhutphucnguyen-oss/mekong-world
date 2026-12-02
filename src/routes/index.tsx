import { CommunityFeed, HomeComposerBar } from "@/components/mekong/community-feed";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { CountryFlag } from "@/components/mekong/country-flag";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Search, ArrowRight, Navigation, MapPin, Globe2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { SmartShowcase } from "@/components/mekong/smart-showcase";
import { countryGuideQuery, nearbyReferencesQuery } from "@/lib/mekong/knowledge.queries";
import { RecentMoments } from "@/components/mekong/recent-moments";
import { HomeCountrySearch } from "@/components/mekong/home-country-search";
import { HomeNearby, useLivePoint } from "@/components/mekong/home-nearby";
import { HomeHero } from "@/components/mekong/home-hero";
import { HomeDestinationPicker } from "@/components/mekong/home-destination-picker";
import { useDiscoveryLocation } from "@/components/mekong/discovery-location";
import { discoveryQuery } from "@/lib/mekong/queries";
import { globalExploreQuery } from "@/lib/mekong/global-places.queries";
import { publicSafetyQuery } from "@/lib/mekong/safety.queries";
import { findWeatherLocation } from "@/lib/mekong/safety.functions";
import { lookupGlobalLocation } from "@/lib/mekong/global-places.functions";
import { homeSearchSchema, homeExploreFilters, genuineRecommendations, destinationQuery, forecastPointMatches, type HomeSelection } from "@/lib/mekong/home-discovery";
import { countryFromProfile, countryName, searchCountries } from "@/lib/mekong/countries";
import { pageHead } from "@/lib/mekong/content";

/** Geocoder names are full addresses; keep "City, Country" (no ward, postcode or street). */
function shortArea(name: string, country: string | null, language: string) {
  const countryLabel = country ? countryName(country, language) : "";
  const all = name.split(",").map(x => x.trim()).filter(Boolean);
  if (country && all.length > 1) all.pop(); // geocoder addresses end with the country name
  const parts = all.filter(x => !/\d/.test(x));
  const city = parts.at(-1) ?? "";
  return [city, countryLabel].filter(Boolean).join(", ");
}
export const Route = createFileRoute("/")({
  validateSearch: homeSearchSchema,
  head: () => pageHead(UI_COPY.vi.u_1b34623f1c, UI_COPY.en.u_7ddaa6b1c7),
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(discoveryQuery), context.queryClient.ensureQueryData(globalExploreQuery({})), context.queryClient.ensureQueryData(publicSafetyQuery)]);
  },
  component: Home,
});
function Home() {
 const uiCopy = useUiCopy();

  const { language, user, preferredLanguage } = useMekong(), en = language === "en";
  const selection = Route.useSearch(), navigate = useNavigate(), gps = useDiscoveryLocation();
  const { data: base } = useSuspenseQuery(globalExploreQuery({}));

  const [search, setSearch] = useState("");
  const find = useServerFn(findWeatherLocation), lookup = useServerFn(lookupGlobalLocation);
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
  const areaName = isDestination ? [selection.locality, selection.city, country ? countryName(country, language) : ""].filter(Boolean).join(", ") : (shortArea(actualArea.data?.city ?? "", country, language) || (en ? uiCopy.u_89c5548a29 : uiCopy.u_89c5548a29));
  const recommendations = genuineRecommendations(results.data?.places ?? [], selection, gps.position, new Date().getMonth() + 1);
  const nearbyRefs = useQuery(nearbyReferencesQuery(activePoint ? { latitude: activePoint.latitude, longitude: activePoint.longitude } : null, preferredLanguage));
  // Country-only destinations have no point: fall back to the sourced country guide's attractions.
  const countryRefs = useQuery({ ...countryGuideQuery(country ?? "VN", preferredLanguage), enabled: isDestination && !activePoint && !!country });
  const refs = activePoint ? nearbyRefs : { data: { rows: countryRefs.data?.guide?.attractions ?? [] }, isError: countryRefs.isError, isFetching: countryRefs.isFetching };
  const slugOf = (id: string | null) => (results.data?.categories ?? base.categories).find(c => c.id === id)?.slug;
  const countrySuggestions = search.trim().length >= 2 ? searchCountries(search, language).slice(0, 5) : [];
  const livePoint = useLivePoint(!!gps.position);
  const nearbyPoint = livePoint ?? gps.position ?? (activePoint ? { latitude: activePoint.latitude, longitude: activePoint.longitude } : null);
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
      <HomeDestinationPicker areaName={areaName} selection={selection} locations={results.data?.locations ?? base.locations} onSelect={selectArea} onNearby={nearMe} onForget={gps.clear} locating={gps.locating} hasGPS={!!gps.position}/>
      <HomeCountrySearch/>
      <HomeComposerBar/>
      <HomeNearby point={nearbyPoint} approximate={!livePoint && !gps.position} onAllow={nearMe} locating={gps.locating}/>
      {isDestination && destination.data?.unavailable && <p className="home-service-note" role="status">{en ? uiCopy.u_89fd4d344f : uiCopy.u_89fd4d344f}</p>}
      <RecentMoments country={country}/>
      <section className="home-shortcuts" aria-label={en ? uiCopy.u_479c88dfde : uiCopy.u_479c88dfde}>
        <button type="button" className="home-shortcut" onClick={() => { const i = document.querySelector<HTMLInputElement>(".home-country-search input"); i?.scrollIntoView({ block: "start", behavior: "smooth" }); i?.focus({ preventScroll: true }); }}><Globe2 size={26} className="text-primary"/><span><strong>{en ? uiCopy.u_d9926a9964 : uiCopy.u_d9926a9964}</strong><small>{en ? uiCopy.u_6f7976d582 : uiCopy.u_6f7976d582}</small></span><ArrowRight size={18}/></button>
      </section>
      <CommunityFeed mode={selection.feed ?? "for_you"} onMode={feed => void navigate({ to: "/", search: prev => ({ ...prev, feed }), replace: true, resetScroll: false })}/>
    </div>
  </div>;
}
