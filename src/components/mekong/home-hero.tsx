import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { Link } from "@tanstack/react-router";
import { getHomeCovers } from "@/lib/mekong/home-covers.functions";
import { CONTINENT_PHOTOS } from "@/lib/mekong/continent-imagery";
import { continentOf } from "@/lib/mekong/continents";
import { useCoverRotation } from "./use-cover-rotation";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CloudSun, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLiveWeather, LiveWeatherChip } from "./live-weather-chip";
import { landmarkForCountry } from "@/lib/mekong/home-landmarks";
import type { HomePosition } from "@/lib/mekong/home-discovery";
import { countryLandmarksQuery } from "@/lib/mekong/knowledge.queries";
import { useMekong } from "./context";

export function HomeHero({ country, point, origin, area, city = "", locality = "" }: { city?: string; locality?: string; country: string | null; point: HomePosition | null; origin: "gps" | "destination"; area: string }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en";
  const fallbackCountry=country??(point?null:"VN");
  const getCovers=useServerFn(getHomeCovers);
  const candidates=useQuery({queryKey:["home-covers",country,city,locality,point?.latitude.toFixed(2),point?.longitude.toFixed(2)],queryFn:()=>getCovers({data:{country:country??"VN",city,locality,...(point?{latitude:point.latitude,longitude:point.longitude}:{})}}),enabled:!!country,staleTime:60000,refetchInterval:120000,refetchIntervalInBackground:false,retry:false});
  const fallback=landmarkForCountry(fallbackCountry),continent=continentOf(fallbackCountry??"VN"),continentPhoto=continent?CONTINENT_PHOTOS[continent]:null;
  const landmark=useQuery(countryLandmarksQuery(fallbackCountry?[fallbackCountry]:[],language==="vi"?"vi":"en")).data?.[fallbackCountry??""]??null;
  const external=[...(landmark?[{url:landmark.url,label:landmark.label,author:landmark.author,source:landmark.source,license:landmark.license,licenseUrl:landmark.licenseUrl,title:landmark.label}]:[]),fallback,continentPhoto].flatMap(p=>p?[{...p,description:p.label,id:p.url,kind:"external" as const}]:[]).filter((p,i,all)=>all.findIndex(v=>v.url===p.url)===i);
  const internal=(candidates.data??[]).map(p=>({...p,description:p.label,title:p.label,license:p.kind==="landmark"?p.license:(en?uiCopy.u_1ac4dc98ae:uiCopy.u_1ac4dc98ae)}));
  // Country/continent imagery is the last resort, only when no local or nearby photo exists.
  const pool=internal.length?internal:candidates.isPending&&!!country?[]:external;
  const index=useCoverRotation(pool.length,[country,city,locality,...pool.map(p=>p.id)].join("|"));
  const photo=pool[index]??null;
  const [effects, setEffects] = useState(true);
  useEffect(() => { setEffects(localStorage.getItem("mekong-home-effects") !== "off"); }, []);
  const live = useLiveWeather(point, origin);
  const fresh = live.view;
  const state = effects && fresh ? fresh.state : "neutral";
  const daylight = effects && fresh ? fresh.daylight : "neutral";
  return <section className="adaptive-hero" data-weather={state} data-daylight={daylight} aria-label={en ? uiCopy.u_e56cdd240b : uiCopy.u_e56cdd240b}>
    {photo && <img className="adaptive-hero-image" src={photo.url} alt={photo.description} fetchPriority="high" />}
    <div className="adaptive-weather-effect" aria-hidden="true" />
    <div className="adaptive-hero-content page-width">
      <h1 className="hero-title">{uiCopy.u_ad6016449d}</h1>
      <p className="adaptive-tagline">{en ? uiCopy.u_f4773263ae : uiCopy.u_f4773263ae}</p>
      <div className="adaptive-hero-bottom">
        <span className="hero-chip"><MapPin size={14}/><span className="truncate">{area}</span></span>
        <LiveWeatherChip live={live} area={area.split(",")[0] ?? area} en={en}/>
      </div>
    </div>
    {fresh && <Button variant="ghost" size="icon" className="adaptive-effects-toggle" aria-label={en ? uiCopy.u_1e5788453b : uiCopy.u_1e5788453b} title={en ? uiCopy.u_1e5788453b : uiCopy.u_1e5788453b} aria-pressed={effects} onClick={() => { setEffects(!effects); localStorage.setItem("mekong-home-effects", effects ? "off" : "on"); }}><CloudSun/></Button>}
    <details className="adaptive-photo-credit"><summary>{photo ? (en ? uiCopy.u_910b953733 : uiCopy.u_910b953733) : (en ? uiCopy.u_6c32da5bbb : uiCopy.u_6c32da5bbb)}</summary><div>{(photo?.kind==="external"||photo?.kind==="landmark") && <><a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.author} · {photo.kind==="landmark"?photo.label:photo.title.replace("File:", "")}</a><a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license} · {en ? uiCopy.u_bbea506ed6 : uiCopy.u_bbea506ed6}</a><p>{en ? uiCopy.u_715783f8e7 : uiCopy.u_715783f8e7}</p></>}{photo&&photo.kind!=="external"&&photo.kind!=="landmark"&&<><span>{photo.author||photo.label} · {photo.license}</span>{photo.kind==="place"?<Link to="/places/$id" params={{id:photo.id}}>{en?uiCopy.u_42857cf789:uiCopy.u_42857cf789}</Link>:<Link to="/gallery" search={{photo:photo.id}}>{en?uiCopy.u_dd8dfffb93:uiCopy.u_dd8dfffb93}</Link>}<p>{en?uiCopy.u_58d80f0ef6:uiCopy.u_58d80f0ef6}</p></>}{point && <><a href="https://api.met.no/weatherapi/locationforecast/2.0/" target="_blank" rel="noopener noreferrer">{uiCopy.u_8518207412}{en ? uiCopy.u_4338ebb55a : uiCopy.u_4338ebb55a}</a><p>{en ? uiCopy.u_31ad300b81 : uiCopy.u_31ad300b81}: {live.data?.forecast?.source_time ? new Date(live.data.forecast.source_time).toLocaleString(uiCopy.locale) : "—"}</p><p>{en ? uiCopy.u_045a5bd83e : uiCopy.u_045a5bd83e}: {live.data?.checked_at ? new Date(live.data.checked_at).toLocaleString(uiCopy.locale) : "—"}</p></>}</div></details>
  </section>;
}