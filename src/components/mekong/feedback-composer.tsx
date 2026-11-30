import { useSecureUpload } from "@/components/mekong/use-secure-upload";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Star, Plus, Trash2, MapPin, Save, Send, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { saveFeedback,getEditableFeedback,findFeedbackPlaces } from "@/lib/mekong/feedback.functions";
import { currencyTotals,readItems, type FeedbackInput } from "@/lib/mekong/feedback-validation";
import { FIAT_CODES,normalizedPlaceText,originalPrice } from "@/lib/mekong/place-validation";
import { discoveryQuery } from "@/lib/mekong/queries";
import { useMekong } from "./context";
import { MomentMedia } from "./media";
import { PriceConversion } from "./price-conversion";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
type Editable = Awaited<ReturnType<typeof getEditableFeedback>>;
export function FeedbackComposer({edit,place,name}:{edit?:string|undefined;place?:string|undefined;name?:string|undefined}){
  const {user,t,ready}=useMekong();const fn=useServerFn(getEditableFeedback);
  const query=useQuery({queryKey:["private","edit-feedback",user?.id,edit],queryFn:()=>fn({data:edit??""}),enabled:!!edit&&!!user});
  if(!ready || (edit&&user&&query.isPending))return <div className="page-width py-16">{t.loading}</div>;
  if(!user)return <div className="page-width"><div className="auth-layout"><Camera className="mx-auto text-primary mb-5"/><h1>{t.review}</h1><p>{t.authNeeded}</p><Button asChild><Link to="/auth">{t.signIn}</Link></Button></div></div>;
  if(query.isError)return <div className="page-width py-16" role="alert">{query.error.message}</div>;
  return <FeedbackForm key={edit??"new"} initial={query.data} place={place} name={name}/>;
}
function FeedbackForm({initial,place,name}:{initial:Editable|undefined;place:string|undefined;name:string|undefined}){
  const secureUpload = useSecureUpload();
  const {user,t,language}=useMekong();const en=language==="en";const client=useQueryClient();const fn=useServerFn(saveFeedback);
  const discovery=useQuery(discoveryQuery);
  const [body,setBody]=useState(initial?.body??"");const [business,setBusiness]=useState(initial?.business_name??name??"");
  const [address,setAddress]=useState(initial?.address??"");const [date,setDate]=useState(initial?.visit_date??"");
  const [rating,setRating]=useState(initial?.rating??0);const [placeId,setPlaceId]=useState(initial?.place_id??place??"");
  const [suggest,setSuggest]=useState(initial?.suggested_place??"");const [maps,setMaps]=useState(initial?.google_maps_url??"");
  const [gps,setGps]=useState<{latitude:number|null;longitude:number|null}>({latitude:initial?.latitude??null,longitude:initial?.longitude??null});
  const [consent,setConsent]=useState(initial?.gps_consent??false);const [evidence,setEvidence]=useState(initial?.firsthand_confirmed??false);
  const [items,setItems]=useState(readItems(initial?.review_items));const [attachments,setAttachments]=useState<FeedbackInput['attachments']>(initial?.attachments??[]);
  const [files,setFiles]=useState<File[]>([]);const [previews,setPreviews]=useState<string[]>([]);const [captions,setCaptions]=useState<string[]>([]);
  const [outcome,setOutcome]=useState<{status:string;reason:string}|null>(null);const [revision,setRevision]=useState(initial?.revision??0);const [id,setId]=useState(initial?.id??null);
  const [locating,setLocating]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{const urls=files.map(f=>URL.createObjectURL(f));setPreviews(urls);return()=>urls.forEach(u=>URL.revokeObjectURL(u));},[files]);
  const findPlaces=useServerFn(findFeedbackPlaces);
  const matchedPlaces=useQuery({queryKey:["feedback-place-matches",business.trim(),address.trim()],queryFn:()=>findPlaces({data:{name:business.trim(),address:address.trim()}}),enabled:business.trim().length>=2,staleTime:30000});
  const localMatches=(discovery.data?.places??[]).filter(p=>{const q=normalizedPlaceText(business);return q.length>1&&(normalizedPlaceText(p.name).includes(q)||normalizedPlaceText(p.name_vi).includes(q));}).slice(0,6);
  const matches=[...new Map([...localMatches,...(matchedPlaces.data??[])].map(p=>[p.id,p])).values()];
  const totals=currencyTotals(items);
  function locate(){if(!consent){toast(en?"Consent to share location first":"Vui lòng đồng ý chia sẻ vị trí");return;}setLocating(true);navigator.geolocation.getCurrentPosition(p=>{setGps({latitude:p.coords.latitude,longitude:p.coords.longitude});setLocating(false);},()=>{setLocating(false);toast.error(en?"Location unavailable; you can enter coordinates":"Không lấy được vị trí; hãy nhập tọa độ");},{enableHighAccuracy:true,timeout:10000});}
  const mutation=useMutation({mutationFn:async(draft:boolean)=>{
    setError("");
    if(!user)throw new Error(t.authNeeded);
    let uploaded=[...attachments];
    const extensions:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","video/mp4":"mp4","video/webm":"webm"};
    for(let n=0;n<files.length;n++){
      const file=files[n];if(!file)continue;
      const ext=extensions[file.type];if(!ext||file.size>20*1024*1024)throw new Error(en?"Use JPEG, PNG, WebP, MP4 or WebM, up to 20 MB each":"Dùng JPEG, PNG, WebP, MP4 hoặc WebM tối đa 20 MB");
      const path=`${user.id}/${crypto.randomUUID()}.${ext}`;
      const r=await secureUpload("community-media", path,file,{contentType:file.type});if(r.error)throw new Error(r.error.message);
      uploaded=[...uploaded,{path,type:file.type.startsWith("video/")?"video":"image",caption:captions[n]??""}];
      setAttachments(uploaded);
      setFiles(files.slice(n+1));setCaptions(captions.slice(n+1));
    }
    setFiles([]);setCaptions([]);
    const result=await fn({data:{id,revision,is_draft:draft,body,business_name:business,food_name:items[0]?.name??"",address,rating:rating||null,price_vnd:null,visit_date:date||null,latitude:consent?gps.latitude:null,longitude:consent?gps.longitude:null,gps_consent:consent,media_path:null,media_type:null,place_id:placeId||null,language,evidence,review_items:items,attachments:uploaded,google_maps_url:maps,suggested_place:placeId?"":suggest}});
    setId(result.id);setRevision(result.revision);return result;
  },onSuccess:r=>{setOutcome(r);refreshMomentQueries(client);toast(r.status==="draft"?(en?"Private draft saved":"Đã lưu bản nháp riêng tư"):r.reason);},onError:e=>{setError(e.message);toast.error(e.message);}});
  if(outcome&&outcome.status!=="draft")return <div className="page-width"><div className="auth-layout"><CheckCircle2 className="mx-auto text-primary mb-5"/><h1>{outcome.status==="published"?t.published:outcome.status==="hidden"?(en?"Not published":"Chưa được đăng"):t.pending}</h1><p>{outcome.reason}</p><Button asChild><Link to="/profile">{t.posts}</Link></Button></div></div>;
  return <div className="page-width"><div className="form-layout feedback-layout"><div className="page-heading"><p className="section-eyebrow">MEKONG FEEDBACK</p><h1>{initial?(en?"Edit your experience":"Sửa trải nghiệm"):(en?"Your firsthand experience":"Trải nghiệm của bạn")}</h1></div>
    <form className="form-panel" onSubmit={e=>{e.preventDefault();mutation.mutate(false);}}>
      <fieldset disabled={mutation.isPending} className="feedback-fields">
      <div className="field"><label htmlFor="body">{t.story}</label><Textarea id="body" value={body} onChange={e=>setBody(e.target.value)} minLength={10} maxLength={3000} rows={5} required/></div>
      <div className="field-row"><div className="field"><label htmlFor="business">{t.business}</label><Input id="business" value={business} onChange={e=>{setBusiness(e.target.value);setPlaceId("");}} maxLength={120}/></div><div className="field"><label htmlFor="date">{t.date}</label><Input id="date" type="date" value={date} onChange={e=>setDate(e.target.value)} max={new Date().toISOString().slice(0,10)}/></div></div>
      <div className="field"><label htmlFor="place-match">{en?"Confirm place":"Xác nhận địa điểm"}</label><select id="place-match" className="field-select" value={placeId} onChange={e=>setPlaceId(e.target.value)}><option value="">{en?"No confirmed match":"Chưa xác nhận"}</option>{[...new Map([...(discovery.data?.places??[]).filter(p=>p.id===placeId),...matches].map(p=>[p.id,p])).values()].map(p=><option key={p.id} value={p.id}>{p.name} · {p.address||p.city}</option>)}</select></div>
      {!placeId&&<label className="field">{en?"Suggest a new place for review":"Đề xuất địa điểm mới để xét duyệt"}<Input value={suggest} onChange={e=>setSuggest(e.target.value)} maxLength={120}/></label>}
      <div className="field"><label htmlFor="address">{t.address}</label><Input id="address" value={address} onChange={e=>setAddress(e.target.value)} maxLength={300}/></div>
      <div className="field"><label>{t.rating}</label><div className="rating-control">{[1,2,3,4,5].map(n=><Button key={n} type="button" variant="ghost" size="icon" className={n<=rating?"filled":""} aria-label={`${n} ${en?"stars":"sao"}`} aria-pressed={rating===n} onClick={()=>setRating(n)}><Star/></Button>)}</div></div>
      <div className="feedback-section-heading"><h2>{en?"Photos & videos":"Ảnh và video"}</h2><span>{attachments.length+files.length}/8</span></div>
      <div className="upload-zone"><Camera/><label htmlFor="media">{en?"Add your original captures":"Thêm ảnh/video do bạn chụp"}</label><input id="media" type="file" className="sr-only" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={e=>{const next=Array.from(e.target.files??[]);if(next.length+attachments.length+files.length>8){toast.error(en?"Maximum 8 uploads":"Tối đa 8 tệp");return;}setFiles([...files,...next]);setCaptions([...captions,...next.map(()=>"")]);e.target.value="";}}/><small>{en?"20 MB each · Videos stay unpublished pending video safety":"20 MB/tệp · Video chưa được đăng khi chưa có kiểm tra an toàn"}</small></div>
      <div className="feedback-media-grid">{attachments.map((a,n)=><div key={a.path}><MomentMedia postId={id??""} path={a.path} type={a.type} alt={a.caption} attachmentPath={a.path}/><Input aria-label={`${en?"Caption":"Chú thích"} ${n+1}`} value={a.caption} maxLength={300} onChange={e=>setAttachments(attachments.map((x,i)=>i===n?{...x,caption:e.target.value}:x))}/><Button type="button" variant="ghost" size="icon" aria-label={en?"Remove media":"Bỏ ảnh"} onClick={()=>setAttachments(attachments.filter((_,i)=>i!==n))}><Trash2/></Button></div>)}{files.map((f,n)=><div key={`${f.name}-${n}`}>{f.type.startsWith("video/")?<video src={previews[n]} controls/>:<img src={previews[n]} alt={f.name}/>}<Input aria-label={`${en?"New caption":"Chú thích mới"} ${n+1}`} value={captions[n]??""} maxLength={300} onChange={e=>setCaptions(captions.map((x,i)=>i===n?e.target.value:x))}/><Button type="button" variant="ghost" size="icon" aria-label={en?"Remove media":"Bỏ ảnh"} onClick={()=>{setFiles(files.filter((_,i)=>i!==n));setCaptions(captions.filter((_,i)=>i!==n));}}><Trash2/></Button></div>)}</div>
      <div className="feedback-section-heading"><h2>{en?"Items & original prices":"Món hàng và giá gốc"}</h2><Button variant="outline" size="sm" type="button" disabled={items.length>=30} onClick={()=>setItems([...items,{name:"",kind:"food",amount:0,currency:"VND"}])}><Plus/>{en?"Add item":"Thêm món"}</Button></div>
      {items.map((item,n)=><div className="review-item-input" key={n}><Input aria-label={`${en?"Item name":"Tên món"} ${n+1}`} placeholder={en?"Item name":"Tên món"} value={item.name} required maxLength={120} onChange={e=>setItems(items.map((x,i)=>i===n?{...x,name:e.target.value}:x))}/><select className="field-select" aria-label={`${en?"Item type":"Loại"} ${n+1}`} value={item.kind} onChange={e=>setItems(items.map((x,i)=>i===n?{...x,kind:e.target.value==="product"?"product":e.target.value==="service"?"service":"food"}:x))}>{["food","product","service"].map(k=><option key={k}>{k}</option>)}</select><Input aria-label={`${en?"Original price":"Giá gốc"} ${n+1}`} type="number" min="0" max="999999999999" step="0.0001" value={item.amount} onChange={e=>setItems(items.map((x,i)=>i===n?{...x,amount:Number(e.target.value)}:x))}/><select className="field-select" aria-label={`${en?"Original currency":"Tiền tệ gốc"} ${n+1}`} value={item.currency} onChange={e=>setItems(items.map((x,i)=>i===n?{...x,currency:e.target.value}:x))}>{["VND","USD","CAD","EUR",...FIAT_CODES.filter(c=>!["VND","USD","CAD","EUR"].includes(c))].map(c=><option key={c}>{c}</option>)}</select><Button variant="ghost" size="icon" type="button" aria-label={en?"Remove item":"Bỏ món"} onClick={()=>setItems(items.filter((_,i)=>i!==n))}><Trash2/></Button></div>)}
      {items.map((item,n)=><div key={`conversion-${n}`} className="feedback-total">{item.name}: {originalPrice(item.amount,item.currency,language)}<PriceConversion amount={item.amount} currency={item.currency}/></div>)}
      {Object.entries(totals).map(([currency,amount])=><div className="feedback-total" key={currency}>{en?"Total":"Tổng"}: {originalPrice(amount,currency,language)}<PriceConversion amount={amount} currency={currency}/></div>)}
      <label className="field">Google Maps<Input value={maps} onChange={e=>setMaps(e.target.value)} maxLength={500} type="url"/></label>
      <label className="evidence-row"><input type="checkbox" checked={consent} onChange={e=>{setConsent(e.target.checked);if(!e.target.checked)setGps({latitude:null,longitude:null});}}/>{en?"I consent to sharing these GPS coordinates publicly":"Tôi đồng ý công khai tọa độ GPS này"}</label>
      <Button type="button" variant="outline" disabled={!consent||locating} onClick={locate}><MapPin/>{locating?t.loading:(en?"Use my location":"Dùng vị trí của tôi")}</Button>
      {consent&&<div className="field-row mt-3">{(["latitude","longitude"] as const).map(k=><label className="field" key={k}>{k}<Input type="number" step="any" min={k==="latitude"?-90:-180} max={k==="latitude"?90:180} value={gps[k]??""} onChange={e=>setGps({...gps,[k]:e.target.value?Number(e.target.value):null})}/></label>)}</div>}
      <label className="evidence-row mt-4"><input type="checkbox" checked={evidence} onChange={e=>setEvidence(e.target.checked)}/>{en?"This is my firsthand experience, with photos/videos I captured myself":"Đây là trải nghiệm thực tế với ảnh/video do chính tôi chụp"}</label>
      {outcome?.status==="draft"&&<p className="text-primary" role="status">{en?"Draft saved privately":"Đã lưu bản nháp riêng tư"}</p>}
      </fieldset>
      {error&&<p role="alert" className="form-errors mt-3">{error}</p>}
      <div className="feedback-submit-row"><Button type="button" variant="outline" disabled={mutation.isPending||body.trim().length<10} onClick={()=>mutation.mutate(true)}><Save/>{en?"Save draft":"Lưu bản nháp"}</Button><Button disabled={mutation.isPending}><Send/>{mutation.isPending?(en?"Checking safety…":"Đang kiểm tra…"):(en?"Submit feedback":"Gửi phản hồi")}</Button></div>
    </form></div></div>;
}
