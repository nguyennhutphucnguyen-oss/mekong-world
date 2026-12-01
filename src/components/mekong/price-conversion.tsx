import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getExchangeRates, refreshExchangeRates } from "@/lib/mekong/pricing.functions";
import { conversionStatus, convertPrice, parseRates } from "@/lib/mekong/pricing";
import { FIAT_CODES, originalPrice } from "@/lib/mekong/place-validation";
import { useMekong } from "./context";
export function PriceConversion({amount,currency}:{amount:number;currency:string}) {
 const uiCopy = useUiCopy();

  const {user,language,localCurrency:target,setLocalCurrency}=useMekong();const en=language==="en";const [open,setOpen]=useState(false);
  const refresh=useServerFn(refreshExchangeRates);
  const rates=useQuery({queryKey:["exchange-rates",user?.id??"public"],queryFn:async()=>{if(user){try{await refresh();}catch{/* Public last-good cache remains available. */}}return getExchangeRates();},staleTime:60000,refetchInterval:60000});
  const snapshot=rates.data;const fiat=parseRates(snapshot?.fiat);
  const value=convertPrice(amount,currency,target,fiat,snapshot?.pi_usd??null);
  const piValue=convertPrice(amount,currency,"PI",fiat,snapshot?.pi_usd??null);
  const dates = snapshot?.fiat_dates && typeof snapshot.fiat_dates==="object" && !Array.isArray(snapshot.fiat_dates) ? snapshot.fiat_dates : {};
  const {sourceAt,targetAt,fiatStale,piStale}=conversionStatus(currency,target,dates,snapshot?.fiat_at??null,snapshot?.pi_at??null);
  const dateText=(at:string|null)=>at?new Date(at).toLocaleString(uiCopy.locale,{timeZone:"UTC"})+" UTC":"—";
  const piText=piValue===null?(en?uiCopy.u_effbc3cbbe:uiCopy.u_effbc3cbbe):`≈ ${originalPrice(piValue,"PI",language)}`;
  return <span className="price-conversion">
    <span aria-hidden="true" className="price-separator">/</span>
    <button type="button" className={`pi-price${piValue!==null&&piStale?" is-stale":""}`} aria-expanded={open} aria-label={`${piText}. ${en?uiCopy.u_6f16080337:uiCopy.u_6f16080337}`} onClick={()=>setOpen(o=>!o)}>{piText}{piValue!==null&&piStale&&<em>{en?uiCopy.u_e4ec80e336:uiCopy.u_e4ec80e336}</em>}</button>
    {open&&<span className="conversion-source" role={uiCopy.u_4b122d5c92} aria-label={en?uiCopy.u_792ba3796c:uiCopy.u_792ba3796c}>
      <span className="conversion-value">{value===null?(en?uiCopy.u_435abf70e7:uiCopy.u_435abf70e7):currency===target?null:`≈ ${originalPrice(value,target,language)}`}{value!==null&&fiatStale&&<em>{en?uiCopy.u_cb03416d3a:uiCopy.u_cb03416d3a}</em>}
        <select className="field-select" aria-label={en?uiCopy.u_38bae2cc32:uiCopy.u_38bae2cc32} value={target} onChange={e=>setLocalCurrency(e.target.value)}>{[...new Set(["VND","USD","CAD","EUR",...FIAT_CODES])].map(c=><option key={c}>{c}</option>)}</select></span>
      <small>{en?uiCopy.u_428d3849ba:uiCopy.u_428d3849ba}{uiCopy.u_5311bdeb44}{dateText(snapshot?.pi_at??null)}<br/>{en?uiCopy.u_038860a1e9:uiCopy.u_038860a1e9}{uiCopy.u_d18043cb8f}{currency} {dateText(sourceAt)}{currency!==target?` · ${target} ${dateText(targetAt)}`:""}<br/>{en?uiCopy.u_6449afb133:uiCopy.u_6449afb133}: {dateText(snapshot?.checked_at??null)}<br/>{piValue===null?(en?uiCopy.u_af1fae41fa:uiCopy.u_af1fae41fa):piStale?(en?uiCopy.u_ebb620b48f:uiCopy.u_ebb620b48f):null}{piValue===null||piStale?<br/>:null}{en?uiCopy.u_db17dac8f8:uiCopy.u_db17dac8f8}</small>
      {(rates.isError||snapshot?.fiat_error||snapshot?.pi_error)&&<small role="status">{en?uiCopy.u_c974fcc490:uiCopy.u_c974fcc490}</small>}
    </span>}
  </span>;
}
