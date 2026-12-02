import { HomeFeed, HomeComposerBar } from "@/components/mekong/community-feed";
import { CountryChat } from "@/components/mekong/country-chat";
import { WORLD_CHAT_ROOM } from "@/lib/mekong/world-chat";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMekong } from "@/components/mekong/context";
import { RecentMoments } from "@/components/mekong/recent-moments";
import { HomeCountrySearch } from "@/components/mekong/home-country-search";
import { HomeNearby } from "@/components/mekong/home-nearby";
import { HomeHero } from "@/components/mekong/home-hero";
import { useDiscoveryLocation, useAutomaticHomeLocation } from "@/components/mekong/discovery-location";
import { homeFallbackCountry } from "@/lib/mekong/home-location";
import { supabase } from "@/integrations/supabase/client";
import { discoveryQuery } from "@/lib/mekong/queries";
import { globalExploreQuery } from "@/lib/mekong/global-places.queries";
import { publicSafetyQuery } from "@/lib/mekong/safety.queries";
import { findWeatherLocation } from "@/lib/mekong/safety.functions";
import { lookupGlobalLocation } from "@/lib/mekong/global-places.functions";
import { homeSearchSchema } from "@/lib/mekong/home-discovery";
import { pageHead } from "@/lib/mekong/content";
import { getOnboardingState } from "@/lib/mekong/onboarding.functions";

export const Route = createFileRoute("/")({
  validateSearch: homeSearchSchema,
  head: () => pageHead(UI_COPY.vi.u_1b34623f1c, UI_COPY.en.u_7ddaa6b1c7),
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(discoveryQuery), context.queryClient.ensureQueryData(globalExploreQuery({})), context.queryClient.ensureQueryData(publicSafetyQuery)]);
  },
  component: Home,
});
function Home() {
  const { language, user } = useMekong();
  const selection = Route.useSearch(), navigate = useNavigate(), gps = useDiscoveryLocation();
  const getProfile = useServerFn(getOnboardingState);
  const greeting = useQuery({queryKey:["private","onboarding",user?.id],queryFn:()=>getProfile(),enabled:!!user,retry:false});
  useAutomaticHomeLocation();
  const profileCountry = useQuery({ queryKey: ["private", "interface-language", user?.id], enabled: !!user, retry: false, queryFn: async () => {
    if (!user) return null;
    const result = await supabase.from("profiles").select("country_code,language").eq("id", user.id).single();
    if (result.error) throw result.error;
    return result.data;
  } });
  const find = useServerFn(findWeatherLocation), lookup = useServerFn(lookupGlobalLocation);
  const actualArea = useQuery({ queryKey: ["home-actual-area", gps.position, language, !!user], queryFn: async () => {
    if (!gps.position) return null;
    if (user) return lookup({ data: { ...gps.position, consent: true, language } });
    const result = await find({ data: { q: `${gps.position.latitude.toFixed(4)}, ${gps.position.longitude.toFixed(4)}`, language } });
    const p = result.rows[0];
    return p?.country_code ? { country: p.country_code, city: p.name, locality: "", region: "" } : null;
  }, enabled: !!gps.position, staleTime: 604800000, retry: false });
  const country = gps.position ? actualArea.data?.country ?? homeFallbackCountry(profileCountry.data?.country_code) : homeFallbackCountry(profileCountry.data?.country_code);
  return <div className="adaptive-home fade-in">
    <HomeHero country={country} point={gps.position} city={actualArea.data?.city??""} locality={actualArea.data?.locality??""}/>
    <div className="page-width home-discovery-body">
      <HomeCountrySearch/>
      {user&&greeting.data?.username&&<p className="home-member-greeting">{language==="en"?"Welcome":"Xin chào"}, <strong>{greeting.data.username}</strong>!</p>}
      <HomeComposerBar/>
      <div className="home-content-layout"><main className="home-main-column">
        <HomeFeed mode={selection.feed === "following" ? "following" : "latest"} onMode={feed => void navigate({ to: "/", search: prev => ({ ...prev, feed }), replace: true, resetScroll: false })}/>
        <HomeNearby point={gps.position} approximate={false}/>
        <RecentMoments country={country}/>
      </main><aside className="home-world-square"><CountryChat country={WORLD_CHAT_ROOM}/></aside></div>
    </div>
  </div>;
}
