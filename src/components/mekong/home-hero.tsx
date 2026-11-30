import { getHomeCovers } from "@/lib/mekong/home-covers.functions";
import { CONTINENT_PHOTOS } from "@/lib/mekong/continent-imagery";
import { continentOf } from "@/lib/mekong/continents";
import { useCoverRotation } from "./use-cover-rotation";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CloudSun, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getWeather } from "@/lib/mekong/safety.functions";
import { landmarkForCountry } from "@/lib/mekong/home-landmarks";
import type { HomePosition } from "@/lib/mekong/home-discovery";
import { WeatherSymbol } from "./weather-forecast";
import { useMekong } from "./context";

export function HomeHero({ country, point, origin, area, city = "", locality = "" }: { city?: string; locality?: string; country: string | null; point: HomePosition | null; origin: "gps" | "destination"; area: string }) {
  const { language } = useMekong(), en = language === "en";
  const fallbackCountry=country??(point?null:"VN");
  const getCovers=useServerFn(getHomeCovers);
  const candidates=useQuery({queryKey:["home-covers",country,city,locality,point?.latitude.toFixed(2),point?.longitude.toFixed(2)],queryFn:()=>getCovers({data:{country:country??"VN",city,locality,...(point?{latitude:point.latitude,longitude:point.longitude}:{})}}),enabled:!!country,staleTime:60000,refetchInterval:120000,refetchIntervalInBackground:false,retry:false});
  const fallback=landmarkForCountry(fallbackCountry),continent=continentOf(fallbackCountry??"VN"),continentPhoto=continent?CONTINENT_PHOTOS[continent]:null;
  const external=[fallback,continentPhoto].flatMap(p=>p?[{...p,description:p.label,id:p.url,kind:"external" as const}]:[]).filter((p,i,all)=>all.findIndex(v=>v.url===p.url)===i);
  const internal=(candidates.data??[]).map(p=>({...p,description:p.label,title:p.label,license:p.kind==="landmark"?p.license:(en?"Author permission":"Tác giả cho phép")}));
  // Country/continent imagery is the last resort, only when no local or nearby photo exists.
  const pool=internal.length?internal:candidates.isPending&&!!country?[]:external;
  const index=useCoverRotation(pool.length,[country,city,locality,...pool.map(p=>p.id)].join("|"));
  const photo=pool[index]??null;
  const [effects, setEffects] = useState(true);
  useEffect(() => { setEffects(localStorage.getItem("mekong-home-effects") !== "off"); }, []);
  const get = useServerFn(getWeather);
  const weather = useQuery({ queryKey: ["regional-weather", point?.latitude.toFixed(2), point?.longitude.toFixed(2)], queryFn: () => { if (!point) throw new Error("Location required"); return get({ data: { ...point, origin, consent: origin === "gps" } }); }, enabled: !!point, staleTime: 600000, refetchInterval: 1800000, refetchIntervalInBackground: false, retry: false });
  const fresh = weather.data?.view && !weather.data.stale && !weather.data.error ? weather.data.view : null;
  const state = effects && fresh ? fresh.state : "neutral";
  const daylight = effects && fresh ? fresh.daylight : "neutral";
  return <section className="adaptive-hero" data-weather={state} data-daylight={daylight} aria-label={en ? "Destination landmark" : "Danh thắng điểm đến"}>
    {photo && <img className="adaptive-hero-image" src={photo.url} alt={photo.description} fetchPriority="high" />}
    <div className="adaptive-weather-effect" aria-hidden="true" />
    <div className="adaptive-hero-content page-width">
      <p className="adaptive-hero-kicker">{en ? "LOCAL ROOTS. LIMITLESS HORIZONS." : "CỘI NGUỒN BẢN ĐỊA. CHÂN TRỜI RỘNG MỞ."}</p>
      <h1>MEKONG <span>WORLD</span></h1>
      <p className="adaptive-tagline">From Mekong to the World</p>
      <div className="adaptive-hero-bottom">
        <div className="adaptive-photo-place"><MapPin size={14}/><span>{photo ? photo.label : (en ? "Destination photo unavailable" : "Chưa có ảnh điểm đến")}{photo?.kind==="external" ? (en ? " · Licensed inspiration" : " · Ảnh cảm hứng có giấy phép") : ""}</span></div>
        {point && <Link to="/weather" search={{ ...point, name: area, ...(country ? { country } : {}) }} className="adaptive-weather-summary">
          {weather.data?.view ? <><WeatherSymbol state={weather.data.view.state} night={weather.data.view.daylight === "night"} size={17}/><span>{Math.round(weather.data.view.current.temperature)}°C · {fresh ? (en ? "Forecast" : "Dự báo") : (en ? "Outdated forecast" : "Dự báo cũ")}<small>{area}</small></span></> : <><CloudSun size={17}/><span>{weather.isFetching ? (en ? "Checking weather…" : "Đang kiểm tra thời tiết…") : (en ? "Weather unavailable" : "Chưa có thời tiết")}</span></>}
        </Link>}
      </div>
    </div>
    {fresh && <Button variant="ghost" size="icon" className="adaptive-effects-toggle" aria-label={en ? "Weather effects" : "Hiệu ứng thời tiết"} title={en ? "Weather effects" : "Hiệu ứng thời tiết"} aria-pressed={effects} onClick={() => { setEffects(!effects); localStorage.setItem("mekong-home-effects", effects ? "off" : "on"); }}><CloudSun/></Button>}
    <details className="adaptive-photo-credit"><summary>{photo ? (en ? "Photo credit" : "Nguồn ảnh") : (en ? "Weather source" : "Nguồn thời tiết")}</summary><div>{(photo?.kind==="external"||photo?.kind==="landmark") && <><a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.author} · {photo.kind==="landmark"?photo.label:photo.title.replace("File:", "")}</a><a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license} · {en ? "Resized; display crop" : "Thu nhỏ; cắt theo màn hình"}</a><p>{en ? "Landmark photograph, not current conditions." : "Ảnh danh thắng, không phản ánh điều kiện hiện tại."}</p></>}{photo&&photo.kind!=="external"&&photo.kind!=="landmark"&&<><span>{photo.author||photo.label} · {photo.license}</span>{photo.kind==="place"?<Link to="/places/$id" params={{id:photo.id}}>{en?"View place":"Xem địa điểm"}</Link>:<Link to="/gallery" search={{photo:photo.id}}>{en?"Original Beauty photo":"Ảnh Beauty gốc"}</Link>}<p>{en?"Displayed with author permission; not current conditions.":"Hiển thị theo quyền của tác giả; không phản ánh hiện trạng."}</p></>}{point && <><a href="https://api.met.no/weatherapi/locationforecast/2.0/" target="_blank" rel="noopener noreferrer">MET Norway · CC BY 4.0 · {en ? "Model forecast" : "Dự báo mô hình"}</a><p>{en ? "Source issued" : "Nguồn phát hành"}: {weather.data?.forecast?.source_time ? new Date(weather.data.forecast.source_time).toLocaleString(language) : "—"}</p><p>{en ? "Retrieved" : "Lấy dữ liệu"}: {weather.data?.checked_at ? new Date(weather.data.checked_at).toLocaleString(language) : "—"}</p></>}</div></details>
  </section>;
}