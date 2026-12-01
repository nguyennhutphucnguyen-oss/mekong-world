import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { CountrySelect } from "@/components/mekong/country-select";
import { useSecureUpload } from "./use-secure-upload";
import { customerCurrency } from "@/lib/mekong/pricing";
import { lazy, Suspense, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link, ClientOnly } from "@tanstack/react-router";
import { MapPin, Camera, Plus, X, Save, ArrowLeft, ArrowRight, Image, Utensils, CreditCard, ChartNoAxesCombined, Plane, Inbox } from "lucide-react";
import { AgentProfileEditor, AgentQuoteInbox } from "./flight-agents-ui";
import { FLIGHT_AGENT_CATEGORY } from "@/lib/mekong/flight-agents";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { getMyConnectPlaces, saveConnectPlace, lookupGlobalLocation } from "@/lib/mekong/global-places.functions";
import { COUNTRY_CODES, countryName } from "@/lib/mekong/countries";
import { connectPlaceSchema } from "@/lib/mekong/global-places";
import { PAYMENT_METHODS } from "@/lib/mekong/feedback-validation";
import { discoveryQuery } from "@/lib/mekong/queries";
import { offersDelivery, offersRooms, storedDeliveryLinks, type Point } from "@/lib/mekong/place-links";
import { CRYPTO_CHOICES, registrationPhotoLimit, reorderBusinessPhotos, businessServiceLinksSchema } from "@/lib/mekong/business-registration";
import { AdminPlaceCatalog } from "./admin-place-catalog";
import { BusinessPayments } from "./business-payments";
import { useMekong } from "./context";
const PinMap = lazy(() => import("./business-pin-map"));
type OwnedPlace = Awaited<ReturnType<typeof getMyConnectPlaces>>[number];
export function ConnectPlaceEditor({ place, onDone, initialCategory, initialView }: { place: OwnedPlace | null; onDone: () => void; initialCategory?: string; initialView?: string }) {
 const uiCopy = useUiCopy();

 const uploadFile = useSecureUpload(), { user, language } = useMekong(), en = language === "en", client = useQueryClient();
 const { data: discovery } = useQuery(discoveryQuery);
 const approved = !!place?.verified && place.owner_id === user?.id;
 const [view, setView] = useState(initialView ?? "details"), [country, setCountry] = useState(place?.country_code ?? "");
 const [city, setCity] = useState(place?.city ?? ""), [address, setAddress] = useState(place?.address ?? ""), [region, setRegion] = useState(place?.province ?? ""), [locality, setLocality] = useState(place?.locality ?? "");
 const [point, setPoint] = useState<Point | null>(place?.latitude != null && place.longitude != null ? { latitude: place.latitude, longitude: place.longitude } : null);
 const [confirmed, setConfirmed] = useState(!!point), [consent, setConsent] = useState(false), [busy, setBusy] = useState(false);
 const [paths, setPaths] = useState<string[]>([...(place?.cover_path ? [place.cover_path] : []), ...(place?.gallery_paths ?? [])].filter((p, i, a) => a.indexOf(p) === i));
 const [previews, setPreviews] = useState<Record<string, string>>(place?.photo_urls ?? {});
 const [categoryId, setCategoryId] = useState(place?.category_id ?? (initialCategory ? discovery?.categories.find(c => c.slug === initialCategory)?.id ?? "" : "")), [delivery, setDelivery] = useState(storedDeliveryLinks(place?.delivery_links).map(l => l.url));
 const [cryptos, setCryptos] = useState<string[]>(place?.accepted_cryptocurrencies ?? []);
 const [cryptoLawful, setCryptoLawful] = useState(false), [currency, setCurrency] = useState(place?.currency_code ?? customerCurrency(country, []) ?? "USD");
 const [hoursMode, setHoursMode] = useState(place?.opening_hours ? "existing" : "times");
 const services = businessServiceLinksSchema.safeParse(place?.service_links);
 const save = useServerFn(saveConnectPlace), lookup = useServerFn(lookupGlobalLocation);
 const categorySlug = discovery?.categories.find(c => c.id === categoryId)?.slug ?? "";
 const m = useMutation({ mutationFn: (f: FormData) => {
   const str = (key: string) => String(f.get(key) ?? "");
   if (!paths.length) throw new Error(en ? uiCopy.u_98740aa878 : uiCopy.u_98740aa878);
   if (!point || !confirmed) throw new Error(en ? uiCopy.u_e3a33f6719 : uiCopy.u_e3a33f6719);
   const opening = hoursMode === "existing" ? place?.opening_hours ?? "" : str("open") && str("close") ? `${str("open")}–${str("close")}` : "";
   return save({ data: connectPlaceSchema.parse({
     id: place?.id ?? null, revision: place?.listing_revision ?? 0, name: str("name"), name_vi: place?.name_vi ?? "", description: str("description"), description_vi: place?.description_vi ?? "", translations: place?.translations ?? {},
     country_code: country, province: region, city, locality, address, category_id: categoryId, currency_code: currency,
     contact: str("phone"), opening_hours: opening, is_business: place?.is_business ?? true,
     latitude: point.latitude, longitude: point.longitude, coordinate_source: "manual", pin_confirmed: confirmed,
     cover_path: paths[0] ?? null, gallery_paths: paths.slice(1), rights_confirmed: f.get("rights") === "on",
     payment_methods: approved ? place.payment_methods : f.getAll("payment_methods"),
     accepted_cryptocurrencies: cryptos, crypto_lawful: !cryptos.length || cryptoLawful,
     vegetarian: approved ? f.get("vegetarian") === "on" : place?.vegetarian ?? false, serves_beer: approved ? f.get("serves_beer") === "on" : place?.serves_beer ?? false, business_status: str("business_status") || place?.business_status || "unknown", status_as_of: place?.status_as_of ?? null, season_months: place?.season_months ?? [],
     delivery_links: offersDelivery(categorySlug) ? delivery.filter(Boolean) : place?.delivery_links ?? [], room_booking_url: offersRooms(categorySlug) ? str("room_booking_url") : place?.room_booking_url ?? "",
     service_links: { ordering: str("ordering"), transport: str("transport") },
   }) });
 }, onSuccess: () => { void client.invalidateQueries(); }, onError: e => toast.error(e.message) });
 async function locate() {
   if (!consent || !navigator.geolocation) return;
   setBusy(true);
   navigator.geolocation.getCurrentPosition(async position => {
     const value = { latitude: position.coords.latitude, longitude: position.coords.longitude };
     setPoint(value); setConfirmed(false);
     try { const result = await lookup({ data: { ...value, consent: true, language } });
       if (result) { setCountry(result.country); setRegion(result.region); setCity(result.city); setLocality(result.locality); if (result.address) setAddress(result.address); if (!place) setCurrency(customerCurrency(result.country, []) ?? "USD"); }
       else toast(en ? uiCopy.u_a2cea6dcaf : uiCopy.u_a2cea6dcaf);
     } catch { toast.error(en ? uiCopy.u_b70bdaf0e4 : uiCopy.u_b70bdaf0e4); } finally { setBusy(false); }
   }, () => { setBusy(false); toast.error(en ? uiCopy.u_be05a3068c : uiCopy.u_be05a3068c); }, { timeout: 10000, maximumAge: 0 });
 }
 async function upload(files: FileList | null) {
   if (!user || !files) return;
   if (paths.length + files.length > registrationPhotoLimit(!!place)) { toast.error(en ? formatUi(uiCopy.u_a12e662d1e, [registrationPhotoLimit(!!place)]) : formatUi(uiCopy.u_a12e662d1e, [registrationPhotoLimit(!!place)])); return; }
   setBusy(true);
   try { for (const file of Array.from(files)) {
     const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>)[file.type];
     if (!extension || file.size > 10 * 1024 * 1024) throw new Error(uiCopy.u_9d80320c0b);
     const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
     const result = await uploadFile("place-media", path, file, { contentType: file.type }); if (result.error) throw new Error(result.error.message);
     const preview = await supabase.storage.from("place-media").createSignedUrl(path, 300);
     setPaths(a => [...a, path]); if (preview.data) setPreviews(a => ({ ...a, [path]: preview.data.signedUrl }));
   }} catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed"); } finally { setBusy(false); }
 }
 if (m.data) return <section className="connect-result"><span className="status-pill">{m.data.decision}</span><h2 className="section-title mt-4">{en ? uiCopy.u_adeb43e599 : uiCopy.u_adeb43e599}</h2><p className="my-4">{m.data.reason}</p><Button variant="outline" onClick={onDone}>{en ? uiCopy.u_41d22746e0 : uiCopy.u_41d22746e0}</Button></section>;
 return <>
 {approved && <nav className="flex flex-wrap gap-2 border-b border-border pb-4 mb-5" aria-label={en ? uiCopy.u_c50d25de42 : uiCopy.u_c50d25de42}>{([['details', MapPin, en ? uiCopy.u_05fe70b53d : uiCopy.u_05fe70b53d], ['catalog', Utensils, en ? uiCopy.u_6d320fdc8d : uiCopy.u_6d320fdc8d], ['payments', CreditCard, en ? uiCopy.u_b235c210ef : uiCopy.u_b235c210ef], ...(categorySlug === FLIGHT_AGENT_CATEGORY ? [[uiCopy.u_66f484733a, Plane, en ? uiCopy.u_69d4cb39fb : uiCopy.u_69d4cb39fb], ["quotes", Inbox, en ? uiCopy.u_d8c7e58b99 : uiCopy.u_d8c7e58b99]] as const : [])] as const).map(([id, Icon, text]) => <Button key={id} variant={view === id ? "secondary" : "ghost"} onClick={() => setView(id)}><Icon/>{text}</Button>)}<Button asChild variant="ghost"><Link to="/insights/$id" params={{id:place.id}}><ChartNoAxesCombined/>{en ? uiCopy.u_3d94a4fee9 : uiCopy.u_3d94a4fee9}</Link></Button></nav>}
 {approved && view === uiCopy.u_66f484733a ? <AgentProfileEditor placeId={place.id}/> : approved && view === "quotes" ? <AgentQuoteInbox placeId={place.id}/> : approved && view === 'catalog' ? <AdminPlaceCatalog placeId={place.id}/> : approved && view === 'payments' ? <BusinessPayments place={place}/> :
 <form className="connect-form" onSubmit={e => { e.preventDefault(); m.mutate(new FormData(e.currentTarget)); }}>
 <section className="connect-section"><h2>{en ? uiCopy.u_b231442eca : uiCopy.u_b231442eca}</h2><div className="connect-photo-grid">{paths.map((path, i) => <figure key={path}>{previews[path] ? <img src={previews[path]} alt={en ? uiCopy.u_b231442eca : uiCopy.u_b231442eca}/> : place?.cover_path === path && 'cover_url' in place ? <img src={String(place.cover_url)} alt={place.name}/> : <Image className="text-muted-foreground m-5"/>}<figcaption><Button size="sm" type="button" variant={i === 0 ? "secondary" : "ghost"} onClick={() => setPaths(a => reorderBusinessPhotos(a, i, 0))}>{i === 0 ? (en ? uiCopy.u_7a6b971b70 : uiCopy.u_7a6b971b70) : (en ? uiCopy.u_355084306e : uiCopy.u_355084306e)}</Button><div className="flex gap-1"><Button type="button" variant="ghost" size="icon" disabled={i===0} aria-label={`Move photo ${i+1} earlier`} onClick={() => setPaths(a => reorderBusinessPhotos(a,i,i-1))}><ArrowLeft/></Button><Button type="button" variant="ghost" size="icon" disabled={i===paths.length-1} aria-label={`Move photo ${i+1} later`} onClick={() => setPaths(a => reorderBusinessPhotos(a,i,i+1))}><ArrowRight/></Button><Button type="button" variant="ghost" size="icon" aria-label={`Remove photo ${i+1}`} onClick={() => setPaths(a => a.filter(p => p !== path))}><X/></Button></div></figcaption></figure>)}</div><label className="place-upload-label"><Camera/>{en ? (place ? uiCopy.u_0f74781e9d : uiCopy.u_d748381e75) : (place ? uiCopy.u_0f74781e9d : uiCopy.u_d748381e75)}<input aria-label={en ? uiCopy.u_6146e29dc5 : uiCopy.u_6146e29dc5} type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { void upload(e.target.files); e.target.value=''; }}/></label></section>
 <label className="field">{en ? uiCopy.u_e74cd33649 : uiCopy.u_e74cd33649}<CountrySelect value={country} onChange={value=>{setCountry(value);setConfirmed(false);if(!place)setCurrency(customerCurrency(value,[])??"USD");}} language={language} detectDefault={!place} required label={en?uiCopy.u_77e9610ae1:uiCopy.u_77e9610ae1}/></label>
 <label className="field">{en?uiCopy.u_b489fdde4e:uiCopy.u_b489fdde4e}<Input name="name" defaultValue={place?.name ?? ''} required maxLength={120}/></label>
 <label className="field">{en?uiCopy.u_463cf3e073:uiCopy.u_463cf3e073}<Textarea name="description" rows={2} defaultValue={place?.description ?? ''} maxLength={5000}/></label>
 <label className="field">{en?uiCopy.u_4a5808302f:uiCopy.u_4a5808302f}<select name="category_id" className="field-select" required value={categoryId} onChange={e => setCategoryId(e.target.value)}><option value="">{en?uiCopy.u_a9f572973c:uiCopy.u_a9f572973c}</option>{discovery?.categories.map(c=><option key={c.id} value={c.id}>{en?c.name:c.name_vi}</option>)}</select></label>
 <label className="field">{en?uiCopy.u_bc2f1b8969:uiCopy.u_bc2f1b8969}<Input aria-label={en?uiCopy.u_bc2f1b8969:uiCopy.u_bc2f1b8969} value={city} onChange={e => setCity(e.target.value)} required maxLength={100}/></label>
 <label className="field">{en?uiCopy.u_8778e61cfe:uiCopy.u_8778e61cfe}<Input value={address} aria-label={en?uiCopy.u_8778e61cfe:uiCopy.u_8778e61cfe} onChange={e => setAddress(e.target.value)} required minLength={3} maxLength={500}/></label>
 <section className="connect-section"><h2>{en?uiCopy.u_ef400720fa:uiCopy.u_ef400720fa}</h2><label className="evidence-row"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/>{en?uiCopy.u_ec7d062b12:uiCopy.u_ec7d062b12}</label><Button type="button" variant="outline" disabled={!consent || busy} onClick={() => void locate()}><MapPin/>{en?uiCopy.u_26af8b25ff:uiCopy.u_26af8b25ff}</Button><div className="mt-3"><ClientOnly fallback={<div className="h-64 bg-muted"/>}><Suspense fallback={<div className="h-64 bg-muted"/>}><PinMap point={point} onChange={p => { setPoint(p); setConfirmed(false); }}/></Suspense></ClientOnly></div><label className="evidence-row mt-3"><input type="checkbox" checked={confirmed} disabled={!point} onChange={e => setConfirmed(e.target.checked)}/>{en?uiCopy.u_583a0b1467:uiCopy.u_583a0b1467}</label></section>
 <label className="field">{en?uiCopy.u_a1c034ed27:uiCopy.u_a1c034ed27}<Input name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={place?.contact ?? ''} required={!place} maxLength={500}/></label>
 <section className="connect-section"><h2>{en?uiCopy.u_111e7622f8:uiCopy.u_111e7622f8}</h2>{hoursMode==='existing'?<><p>{place?.opening_hours}</p><Button type="button" variant="ghost" onClick={() => setHoursMode('times')}>{en?uiCopy.u_2dca5080be:uiCopy.u_2dca5080be}</Button></>:<div className="field-row"><label className="field">{en?uiCopy.u_c606dc9a72:uiCopy.u_c606dc9a72}<Input type="time" name="open"/></label><label className="field">{en?uiCopy.u_8e506751bf:uiCopy.u_8e506751bf}<Input type="time" name="close"/></label></div>}</section>
 {!approved && <section className="connect-section"><h2>{en?uiCopy.u_5f7a077223:uiCopy.u_5f7a077223}</h2><div className="payment-options">{PAYMENT_METHODS.map(method=><label key={method}><input type="checkbox" name="payment_methods" value={method} defaultChecked={place?.payment_methods.includes(method) ?? false}/>{method.replaceAll('_',' ')}</label>)}</div></section>}
 <section className="connect-section"><h2>{en?uiCopy.u_7802f57b15:uiCopy.u_7802f57b15}</h2><div className="payment-options">{CRYPTO_CHOICES.map(code=><label key={code}><input type="checkbox" checked={cryptos.includes(code)} onChange={e=>setCryptos(a=>e.target.checked?[...a,code]:a.filter(c=>c!==code))}/>{code==='PI'?uiCopy.u_a13438854a:code}</label>)}</div>{cryptos.length>0 && <label className="evidence-row"><input type="checkbox" checked={cryptoLawful} onChange={e=>setCryptoLawful(e.target.checked)} required/>{en?uiCopy.u_a20f812f5c:uiCopy.u_a20f812f5c}</label>}</section>
 <section className="connect-section"><h2>{en?uiCopy.u_0dc7aa8026:uiCopy.u_0dc7aa8026}</h2><label className="field">{en?uiCopy.u_0feb4d112a:uiCopy.u_0feb4d112a}<Input name="ordering" type="url" pattern="https://.+" defaultValue={services.success?services.data.ordering:''} maxLength={500}/></label>{offersDelivery(categorySlug) && <div className="grid gap-2">{delivery.map((url,i)=><div className="flex gap-2" key={i}><Input aria-label={`Delivery link ${i+1}`} type="url" value={url} maxLength={500} onChange={e=>setDelivery(a=>a.map((v,n)=>n===i?e.target.value:v))}/><Button type="button" variant="ghost" size="icon" aria-label={uiCopy.u_865b512c31} onClick={()=>setDelivery(a=>a.filter((_,n)=>n!==i))}><X/></Button></div>)}{delivery.length<6 && <Button type="button" variant="outline" size="sm" onClick={()=>setDelivery(a=>[...a,''])}><Plus/>{en?uiCopy.u_f4f96db615:uiCopy.u_f4f96db615}</Button>}</div>}{offersRooms(categorySlug) && <label className="field">{en?uiCopy.u_15e6a1907c:uiCopy.u_15e6a1907c}<Input name="room_booking_url" type="url" pattern="https://.+" defaultValue={place?.room_booking_url ?? ''} maxLength={500}/></label>}<label className="field">{en?uiCopy.u_df434ae067:uiCopy.u_df434ae067}<Input name="transport" type="url" pattern="https://.+" defaultValue={services.success?services.data.transport:''} maxLength={500}/></label></section>
 {approved && <section className="connect-section"><h2>{en?uiCopy.u_edf49a4b62:uiCopy.u_edf49a4b62}</h2><select name="business_status" className="field-select" defaultValue={place.business_status}>{['unknown','operating','temporarily_closed','permanently_closed','seasonal'].map(value=><option key={value} value={value}>{value.replaceAll('_',' ')}</option>)}</select><label className="evidence-row"><input type="checkbox" name="vegetarian" defaultChecked={place.vegetarian}/>{en?uiCopy.u_d384e6ffd1:uiCopy.u_d384e6ffd1}</label><label className="evidence-row"><input type="checkbox" name="serves_beer" defaultChecked={place.serves_beer}/>{en?uiCopy.u_3c030af779:uiCopy.u_3c030af779}</label></section>}
 <label className="evidence-row"><input name="rights" type="checkbox" required/>{en?uiCopy.u_e88a177673:uiCopy.u_e88a177673}</label>
 {!place && <label className="evidence-row"><input type="checkbox" required/><Link to="/policies" search={{group:'business'}} target="_blank" className="text-primary underline">{en?uiCopy.u_1769a2f898:uiCopy.u_1769a2f898}</Link></label>}
 <div className="flex flex-wrap gap-3"><Button disabled={m.isPending || busy}><Save/>{m.isPending?(en?uiCopy.u_05a0307a9e:uiCopy.u_05a0307a9e):(en?uiCopy.u_7c83f981a6:uiCopy.u_7c83f981a6)}</Button><Button type="button" variant="outline" onClick={onDone}>{en?uiCopy.u_34ca764caf:uiCopy.u_34ca764caf}</Button></div>{m.isError && <p role="alert" className="form-errors">{m.error.message}</p>}
 </form>}
 </>;
}
