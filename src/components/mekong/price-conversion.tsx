import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getExchangeRates, refreshExchangeRates } from "@/lib/mekong/pricing.functions";
import { conversionStatus, convertPrice, parseRates } from "@/lib/mekong/pricing";
import { FIAT_CODES, originalPrice } from "@/lib/mekong/place-validation";
import { useMekong } from "./context";
export function PriceConversion({amount,currency}:{amount:number;currency:string}) {
  const {user,language,localCurrency:target,setLocalCurrency}=useMekong();const en=language==="en";
  const refresh=useServerFn(refreshExchangeRates);
  const rates=useQuery({queryKey:["exchange-rates",user?.id??"public"],queryFn:async()=>{if(user){try{await refresh();}catch{/* Public last-good cache remains available. */}}return getExchangeRates();},staleTime:60000,refetchInterval:60000});
  const snapshot=rates.data;const fiat=parseRates(snapshot?.fiat);
  const value=convertPrice(amount,currency,target,fiat,snapshot?.pi_usd??null);
  const piValue=convertPrice(amount,currency,"PI",fiat,snapshot?.pi_usd??null);
  const dates = snapshot?.fiat_dates && typeof snapshot.fiat_dates==="object" && !Array.isArray(snapshot.fiat_dates) ? snapshot.fiat_dates : {};
  const {sourceAt,targetAt,fiatStale,piStale}=conversionStatus(currency,target,dates,snapshot?.fiat_at??null,snapshot?.pi_at??null);
  const dateText=(at:string|null)=>at?new Date(at).toLocaleString(language==="vi"?"vi-VN":"en-US",{timeZone:"UTC"})+" UTC":"—";
  return <div className="price-conversion">
    <select className="field-select" aria-label={en?"Local fiat currency":"Tiền tệ địa phương"} value={target} onChange={e=>setLocalCurrency(e.target.value)}>
      {[...new Set(["VND","USD","CAD","EUR",...FIAT_CODES])].map(c=><option key={c}>{c}</option>)}
    </select>
    <span className="conversion-value">{value===null?(en?"Fiat rate unavailable":"Chưa có tỷ giá tiền"):`≈ ${originalPrice(value,target,language)}`}{value!==null&&fiatStale&&<em>{en?"Stale fiat rate":"Tỷ giá tiền cũ"}</em>}</span>
    <span className="conversion-value">{piValue===null?(en?"Pi quote unavailable":"Chưa có giá Pi"):`≈ ${originalPrice(piValue,"PI",language)}`}{piValue!==null&&piStale&&<em>{en?"Stale Pi equivalent":"Giá Pi quy đổi cũ"}</em>}</span>
    <details className="conversion-source"><summary>{en?"Reference FX · Frankfurter / Pi market · CoinGecko":"Tiền tham khảo · Frankfurter / Giá thị trường Pi · CoinGecko"}</summary>
      <small>{currency}: {dateText(sourceAt)} · {target}: {dateText(targetAt)}<br/>Pi/USD: {dateText(snapshot?.pi_at??null)}<br/>{en?"Checked":"Kiểm tra"}: {dateText(snapshot?.checked_at??null)}<br/>{en?"Indicative estimates · No payment":"Quy đổi tham khảo · Không thanh toán"}</small>
    </details>
    {(rates.isError||snapshot?.fiat_error||snapshot?.pi_error)&&<small role="status">{en?"Refresh unavailable; last available quotes shown where available":"Chưa cập nhật được; hiển thị tỷ giá gần nhất nếu có"}</small>}
  </div>;
}
