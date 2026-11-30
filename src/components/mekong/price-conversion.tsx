import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getExchangeRates, refreshExchangeRates } from "@/lib/mekong/pricing.functions";
import { conversionStatus, convertPrice, parseRates } from "@/lib/mekong/pricing";
import { FIAT_CODES, originalPrice } from "@/lib/mekong/place-validation";
import { useMekong } from "./context";
export function PriceConversion({amount,currency}:{amount:number;currency:string}) {
  const {user,language,localCurrency:target,setLocalCurrency}=useMekong();const en=language==="en";const [open,setOpen]=useState(false);
  const refresh=useServerFn(refreshExchangeRates);
  const rates=useQuery({queryKey:["exchange-rates",user?.id??"public"],queryFn:async()=>{if(user){try{await refresh();}catch{/* Public last-good cache remains available. */}}return getExchangeRates();},staleTime:60000,refetchInterval:60000});
  const snapshot=rates.data;const fiat=parseRates(snapshot?.fiat);
  const value=convertPrice(amount,currency,target,fiat,snapshot?.pi_usd??null);
  const piValue=convertPrice(amount,currency,"PI",fiat,snapshot?.pi_usd??null);
  const dates = snapshot?.fiat_dates && typeof snapshot.fiat_dates==="object" && !Array.isArray(snapshot.fiat_dates) ? snapshot.fiat_dates : {};
  const {sourceAt,targetAt,fiatStale,piStale}=conversionStatus(currency,target,dates,snapshot?.fiat_at??null,snapshot?.pi_at??null);
  const dateText=(at:string|null)=>at?new Date(at).toLocaleString(language==="vi"?"vi-VN":"en-US",{timeZone:"UTC"})+" UTC":"—";
  const piText=piValue===null?(en?"π unavailable":"Chưa có π"):`≈ ${originalPrice(piValue,"PI",language)}`;
  return <span className="price-conversion">
    <span aria-hidden="true" className="price-separator">/</span>
    <button type="button" className={`pi-price${piValue!==null&&piStale?" is-stale":""}`} aria-expanded={open} aria-label={`${piText}. ${en?"Show rate source and update time":"Xem nguồn và thời gian tỷ giá"}`} onClick={()=>setOpen(o=>!o)}>{piText}{piValue!==null&&piStale&&<em>{en?" · stale":" · cũ"}</em>}</button>
    {open&&<span className="conversion-source" role="region" aria-label={en?"Pi rate details":"Chi tiết tỷ giá Pi"}>
      <span className="conversion-value">{value===null?(en?"Local fiat rate unavailable":"Chưa có tỷ giá tiền địa phương"):currency===target?null:`≈ ${originalPrice(value,target,language)}`}{value!==null&&fiatStale&&<em>{en?"Stale fiat rate":"Tỷ giá tiền cũ"}</em>}
        <select className="field-select" aria-label={en?"Local fiat currency":"Tiền tệ địa phương"} value={target} onChange={e=>setLocalCurrency(e.target.value)}>{[...new Set(["VND","USD","CAD","EUR",...FIAT_CODES])].map(c=><option key={c}>{c}</option>)}</select></span>
      <small>{en?"Pi market price":"Giá thị trường Pi"}: CoinGecko · {dateText(snapshot?.pi_at??null)}<br/>{en?"Fiat reference":"Tỷ giá tham khảo"}: Frankfurter · {currency} {dateText(sourceAt)}{currency!==target?` · ${target} ${dateText(targetAt)}`:""}<br/>{en?"Checked":"Kiểm tra"}: {dateText(snapshot?.checked_at??null)}<br/>{piValue===null?(en?"No current Pi quote is available, so no Pi estimate is shown.":"Chưa có giá Pi hiện tại nên không hiển thị ước tính."):piStale?(en?"This Pi quote is older than expected and may be inaccurate.":"Giá Pi này đã cũ và có thể không chính xác."):null}{piValue===null||piStale?<br/>:null}{en?"Market estimate only. It does not mean this business accepts Pi, and it is separate from the 5000 Points = 1 Pi reward reference.":"Chỉ là ước tính thị trường. Không có nghĩa doanh nghiệp nhận Pi, và tách biệt với mốc thưởng 5000 Điểm = 1 Pi."}</small>
      {(rates.isError||snapshot?.fiat_error||snapshot?.pi_error)&&<small role="status">{en?"Refresh unavailable; last available quotes shown where available":"Chưa cập nhật được; hiển thị tỷ giá gần nhất nếu có"}</small>}
    </span>}
  </span>;
}
