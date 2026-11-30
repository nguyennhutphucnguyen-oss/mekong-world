import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getExchangeRates, refreshExchangeRates } from "@/lib/mekong/pricing.functions";
import { convertPrice, parseRates, rateIsStale } from "@/lib/mekong/pricing";
import { originalPrice } from "@/lib/mekong/place-validation";
import { useMekong } from "./context";
export function PriceConversion({amount,currency}:{amount:number;currency:string}) {
  const {user,language}=useMekong();const en=language==="en";
  const [target,setTarget]=useState("USD");
  const refresh=useServerFn(refreshExchangeRates);
  const rates=useQuery({queryKey:["exchange-rates",user?.id??"public"],queryFn:async()=>{if(user){try{await refresh();}catch{/* Public last-good cache remains available. */}}return getExchangeRates();},staleTime:60000,refetchInterval:60000});
  const snapshot=rates.data;const fiat=parseRates(snapshot?.fiat);
  const value=convertPrice(amount,currency,target,fiat,snapshot?.pi_usd??null);
  const dates = snapshot?.fiat_dates && typeof snapshot.fiat_dates==="object" && !Array.isArray(snapshot.fiat_dates) ? snapshot.fiat_dates : {};
  const sourceAt = typeof dates[currency]==="string" ? dates[currency] : snapshot?.fiat_at??null;
  const targetAt = typeof dates[target]==="string" ? dates[target] : snapshot?.fiat_at??null;
  const stale=rateIsStale(sourceAt,"fiat") || (target!=="PI"&&rateIsStale(targetAt,"fiat")) || (target==="PI"&&rateIsStale(snapshot?.pi_at??null,"pi"));
  const unavailable=!!snapshot?.fiat_error || (target==="PI"&&!!snapshot?.pi_error);
  return <div className="price-conversion">
    <select className="field-select" aria-label={en?"Display currency":"Tiền tệ hiển thị"} value={target} onChange={e=>setTarget(e.target.value)}>
      {[...new Set(["VND","USD","CAD","EUR",...Object.keys(fiat).sort(),"PI"])].map(c=><option key={c}>{c}</option>)}
    </select>
    <span>{value===null?(en?"Rate unavailable":"Chưa có tỷ giá"):`≈ ${originalPrice(value,target,language)}`}</span>
    <small>{target==="PI"?(en?"Indicative Pi only · CoinGecko":"Pi tham khảo · CoinGecko"):(en?"Reference FX · Frankfurter":"Tỷ giá tham khảo · Frankfurter")}
      {stale&&` · ${en?"Stale rate":"Tỷ giá cũ"}`}{unavailable&&` · ${en?"Refresh unavailable":"Chưa cập nhật được"}`}
      {snapshot&&<><br/>{en?"Source":"Nguồn"}: {target==="PI"?snapshot.pi_at:`${sourceAt??"—"} / ${targetAt??"—"}`}<br/>{en?"Checked":"Kiểm tra"}: {snapshot.checked_at??"—"}</>}
    </small>
  </div>;
}
