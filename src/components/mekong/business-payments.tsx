import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CreditCard, Check, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PAYMENT_METHODS } from "@/lib/mekong/feedback-validation";
import { getPaymentAccess,savePaymentMethods } from "@/lib/mekong/feedback.functions";
import { getExchangeRates, configureRateRefresh } from "@/lib/mekong/pricing.functions";
import { useMekong } from "./context";
const labels:Record<string,string>={cash:"Cash",bank_transfer:"Bank transfer",vietqr:"VietQR",visa:UI_COPY.en.u_3bb4f3b3dd,mastercard:"Mastercard",jcb:"JCB",unionpay:"UnionPay",apple_pay:"Apple Pay",google_pay:"Google Pay",momo:"MoMo",zalopay:"ZaloPay",shopeepay:"ShopeePay",other_wallet:"Other local wallet"};
/** Founder Console rate refresh cycle (app-level setting, never shown on place pages). */
export function RateRefreshSetting(){
 const uiCopy = useUiCopy(); const client=useQueryClient(); const configure=useServerFn(configureRateRefresh);
 const settings=useQuery({queryKey:["exchange-rates","settings"],queryFn:()=>getExchangeRates()});
 return <label className="field">{uiCopy.u_95fadde199}<select className="field-select" value={String(settings.data?.refresh_seconds??60)} onChange={e=>void configure({data:Number(e.target.value)}).then(()=>{void client.invalidateQueries({queryKey:["exchange-rates"]});toast.success(uiCopy.u_d696b79197);}).catch(e=>toast.error(e.message))}><option value="60">{uiCopy.u_5a8c209e47}</option><option value="300">{uiCopy.u_36a462de08}</option><option value="3600">{uiCopy.u_1937949d87}</option><option value="86400">{uiCopy.u_857cde3106}</option></select></label>;
}
/** Read-only for everyone; edit controls render only when the server says this viewer is the verified owner or app owner. */
export function BusinessPayments({place}:{place:{id:string;payment_methods:string[];payment_methods_verified:boolean;payment_methods_note:string}}){
 const uiCopy = useUiCopy();
  const {user,language}=useMekong();const en=language==="en";const client=useQueryClient();
  const [open,setOpen]=useState(false);const [methods,setMethods]=useState<string[]>(place.payment_methods);const [note,setNote]=useState(place.payment_methods_note);
  const accessFn=useServerFn(getPaymentAccess);const save=useServerFn(savePaymentMethods);
  const access=useQuery({queryKey:["private","payment-access",user?.id,place.id],queryFn:()=>accessFn({data:place.id}),enabled:!!user});
  const canManage=access.data?.canManage===true;
  function refresh(){void client.invalidateQueries({queryKey:["private","places-management"]});void client.invalidateQueries({queryKey:["place-detail",place.id]});void client.invalidateQueries({queryKey:["private","payment-access"]});}
  const mutation=useMutation({mutationFn:()=>save({data:{place_id:place.id,methods:methods.filter((m):m is typeof PAYMENT_METHODS[number]=>PAYMENT_METHODS.some(p=>p===m)),note}}),onSuccess:()=>{setOpen(false);refresh();toast.success(en?uiCopy.u_cd96ff744c:uiCopy.u_cd96ff744c);},onError:e=>toast.error(e.message)});
  const empty=!place.payment_methods.length&&!place.payment_methods_note;
  if(empty&&!canManage)return null;
  return <div className="business-payments"><h3 className="flex items-center gap-2"><CreditCard size={16}/>{en?uiCopy.u_c216d32fea:uiCopy.u_c216d32fea}</h3>
    {place.payment_methods_verified&&<p className="muted-note">{en?uiCopy.u_2a9ddd50c8:uiCopy.u_2a9ddd50c8}</p>}
    {place.payment_methods.length>0&&<div className="payment-method-list">{place.payment_methods.map(m=><span key={m}>{labels[m]??m}</span>)}</div>}
    {place.payment_methods_note&&<p>{place.payment_methods_note}</p>}
    {canManage&&<Button variant="outline" size="sm" onClick={()=>setOpen(!open)}><Pencil/>{en?uiCopy.u_320c0d21d7:uiCopy.u_320c0d21d7}</Button>}
    {canManage&&mutation.isError&&<p role="alert" className="form-errors">{mutation.error.message}</p>}
    {canManage&&open&&<form onSubmit={e=>{e.preventDefault();mutation.mutate();}} className="mt-3"><div className="payment-options">{PAYMENT_METHODS.map(m=><label key={m}><input type="checkbox" checked={methods.includes(m)} onChange={e=>setMethods(e.target.checked?[...methods,m]:methods.filter(x=>x!==m))}/>{labels[m]}</label>)}</div><Textarea aria-label={en?uiCopy.u_fbaf9c1282:uiCopy.u_fbaf9c1282} value={note} onChange={e=>setNote(e.target.value)} maxLength={500}/><Button disabled={mutation.isPending} className="mt-2"><Check/>{en?uiCopy.u_bbc4e7f57f:uiCopy.u_bbc4e7f57f}</Button></form>}
  </div>;
}
