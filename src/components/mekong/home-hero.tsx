import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { getHomeCovers } from "@/lib/mekong/home-covers.functions";
import { CONTINENT_PHOTOS } from "@/lib/mekong/continent-imagery";
import { continentOf } from "@/lib/mekong/continents";
import { CountryCoverCredit, GlobalCoverBadge, GlobalCoverImage, GlobalCoverLink, useGlobalCover } from "./global-cover";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { landmarkForCountry } from "@/lib/mekong/home-landmarks";
import type { HomePosition } from "@/lib/mekong/home-discovery";
import { countryLandmarksQuery } from "@/lib/mekong/knowledge.queries";
import { useMekong } from "./context";
import { countryName } from "@/lib/mekong/countries";

export function HomeHero({ country, point, city = "", locality = "" }: { city?: string; locality?: string; country: string | null; point: HomePosition | null }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en";
  const global = useGlobalCover(country ?? "VN", true);
  const useFallback = global.failed;
  const fallbackCountry=global.cover?.code??country??(point?null:"VN");
  const getCovers=useServerFn(getHomeCovers);
  const candidates=useQuery({queryKey:["home-covers",country,city,locality,point?.latitude.toFixed(2),point?.longitude.toFixed(2)],queryFn:()=>getCovers({data:{country:country??"VN",city,locality,...(point?{latitude:point.latitude,longitude:point.longitude}:{})}}),enabled:useFallback&&!!country,staleTime:60000,refetchInterval:120000,refetchIntervalInBackground:false,retry:false});
  const fallback=landmarkForCountry(fallbackCountry),continent=continentOf(fallbackCountry??"VN"),continentPhoto=continent?CONTINENT_PHOTOS[continent]:null;
  const landmark=useQuery({...countryLandmarksQuery(fallbackCountry?[fallbackCountry]:[],language==="vi"?"vi":"en"),enabled:useFallback}).data?.[fallbackCountry??""]??null;
  const external=[...(landmark?[{url:landmark.url,label:landmark.label,author:landmark.author,source:landmark.source,license:landmark.license,licenseUrl:landmark.licenseUrl,title:landmark.label}]:[]),fallback,continentPhoto].flatMap(p=>p?[{...p,description:p.label,id:p.url,kind:"external" as const}]:[]).filter((p,i,all)=>all.findIndex(v=>v.url===p.url)===i);
  const internal=(candidates.data??[]).map(p=>({...p,description:p.label,title:p.label,license:p.kind==="landmark"?p.license:(en?uiCopy.u_1ac4dc98ae:uiCopy.u_1ac4dc98ae)}));
  // Country/continent imagery is the last resort, only when no local or nearby photo exists.
  const pool=internal.length?internal:candidates.isPending&&!!country?[]:external;
  const photo=useFallback ? pool[0]??null : null;
  const fallbackBadge = photo ? {
    code: fallbackCountry ?? "VN", file: photo.url,
    country_en: countryName(fallbackCountry ?? "VN", "en"), country_vi: countryName(fallbackCountry ?? "VN", "vi"),
    landmark_en: photo.label, landmark_vi: photo.label, place_en: photo.label,
    author: photo.author, license: photo.license, license_url: photo.licenseUrl,
    source: photo.source || (photo.kind === "place" ? `/places/${photo.id}` : `/gallery?photo=${photo.id}`),
  } : null;
  return <section className="adaptive-hero global-cover-home" {...global.gestures} aria-label={en ? "Global country covers" : "Ảnh bìa thế giới"}>
    {global.cover && !useFallback && <GlobalCoverImage cover={global.cover} language={language} reduced={global.reduced} className="adaptive-hero-image" onError={global.onError}/>}
    {photo && <img className="adaptive-hero-image" src={photo.url} alt={photo.description} fetchPriority="high" />}
    {global.cover && !useFallback && <GlobalCoverLink cover={global.cover} language={language}/>}
    {fallbackBadge && <GlobalCoverLink cover={fallbackBadge} language={language}/>}
    {global.cover && !useFallback && <GlobalCoverBadge cover={global.cover} language={language}/>}
    {fallbackBadge && <GlobalCoverBadge cover={fallbackBadge} language={language}/>}
    {global.cover && !useFallback && <CountryCoverCredit cover={global.cover} language={language}/>}
    {fallbackBadge && <CountryCoverCredit cover={fallbackBadge} language={language}/>}
  </section>;
}