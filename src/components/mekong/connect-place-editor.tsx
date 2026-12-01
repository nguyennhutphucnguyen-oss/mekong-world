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
   if (!paths.length) throw new Error(en ? "Add at least one real business photo" : "Thêm ít nhất một ảnh thật của cơ sở");
   if (!point || !confirmed) throw new Error(en ? "Confirm the business entrance on the map" : "Xác nhận lối vào cơ sở trên bản đồ");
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
       else toast(en ? "Address suggestion unavailable; enter the real address" : "Không có gợi ý; nhập địa chỉ thật");
     } catch { toast.error(en ? "Address suggestion unavailable" : "Không có gợi ý địa chỉ"); } finally { setBusy(false); }
   }, () => { setBusy(false); toast.error(en ? "Location unavailable" : "Không có định vị"); }, { timeout: 10000, maximumAge: 0 });
 }
 async function upload(files: FileList | null) {
   if (!user || !files) return;
   if (paths.length + files.length > registrationPhotoLimit(!!place)) { toast.error(en ? `Maximum ${registrationPhotoLimit(!!place)} photos` : `Tối đa ${registrationPhotoLimit(!!place)} ảnh`); return; }
   setBusy(true);
   try { for (const file of Array.from(files)) {
     const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>)[file.type];
     if (!extension || file.size > 10 * 1024 * 1024) throw new Error("JPEG, PNG or WebP up to 10 MB");
     const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
     const result = await uploadFile("place-media", path, file, { contentType: file.type }); if (result.error) throw new Error(result.error.message);
     const preview = await supabase.storage.from("place-media").createSignedUrl(path, 300);
     setPaths(a => [...a, path]); if (preview.data) setPreviews(a => ({ ...a, [path]: preview.data.signedUrl }));
   }} catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed"); } finally { setBusy(false); }
 }
 if (m.data) return <section className="connect-result"><span className="status-pill">{m.data.decision}</span><h2 className="section-title mt-4">{en ? "Your business is saved" : "Đã lưu cơ sở"}</h2><p className="my-4">{m.data.reason}</p><Button variant="outline" onClick={onDone}>{en ? "My businesses" : "Doanh nghiệp của tôi"}</Button></section>;
 return <>
 {approved && <nav className="flex flex-wrap gap-2 border-b border-border pb-4 mb-5" aria-label={en ? "Business management" : "Quản lý doanh nghiệp"}>{([['details', MapPin, en ? 'Details & photos' : 'Thông tin & ảnh'], ['catalog', Utensils, en ? 'Menu & catalog' : 'Thực đơn & danh mục'], ['payments', CreditCard, en ? 'Fiat payments' : 'Thanh toán pháp định'], ...(categorySlug === FLIGHT_AGENT_CATEGORY ? [['agent', Plane, en ? 'Agent details' : 'Thông tin đại lý'], ['quotes', Inbox, en ? 'Quote requests' : 'Yêu cầu báo giá']] as const : [])] as const).map(([id, Icon, text]) => <Button key={id} variant={view === id ? "secondary" : "ghost"} onClick={() => setView(id)}><Icon/>{text}</Button>)}<Button asChild variant="ghost"><Link to="/insights/$id" params={{id:place.id}}><ChartNoAxesCombined/>{en ? 'Statistics & QR' : 'Thống kê & QR'}</Link></Button></nav>}
 {approved && view === 'agent' ? <AgentProfileEditor placeId={place.id}/> : approved && view === 'quotes' ? <AgentQuoteInbox placeId={place.id}/> : approved && view === 'catalog' ? <AdminPlaceCatalog placeId={place.id}/> : approved && view === 'payments' ? <BusinessPayments place={place}/> :
 <form className="connect-form" onSubmit={e => { e.preventDefault(); m.mutate(new FormData(e.currentTarget)); }}>
 <section className="connect-section"><h2>{en ? "Business photos" : "Ảnh cơ sở"}</h2><div className="connect-photo-grid">{paths.map((path, i) => <figure key={path}>{previews[path] ? <img src={previews[path]} alt={en ? "Business photo" : "Ảnh cơ sở"}/> : place?.cover_path === path && 'cover_url' in place ? <img src={String(place.cover_url)} alt={place.name}/> : <Image className="text-muted-foreground m-5"/>}<figcaption><Button size="sm" type="button" variant={i === 0 ? "secondary" : "ghost"} onClick={() => setPaths(a => reorderBusinessPhotos(a, i, 0))}>{i === 0 ? (en ? 'Cover' : 'Ảnh bìa') : (en ? 'Set cover' : 'Chọn bìa')}</Button><div className="flex gap-1"><Button type="button" variant="ghost" size="icon" disabled={i===0} aria-label={`Move photo ${i+1} earlier`} onClick={() => setPaths(a => reorderBusinessPhotos(a,i,i-1))}><ArrowLeft/></Button><Button type="button" variant="ghost" size="icon" disabled={i===paths.length-1} aria-label={`Move photo ${i+1} later`} onClick={() => setPaths(a => reorderBusinessPhotos(a,i,i+1))}><ArrowRight/></Button><Button type="button" variant="ghost" size="icon" aria-label={`Remove photo ${i+1}`} onClick={() => setPaths(a => a.filter(p => p !== path))}><X/></Button></div></figcaption></figure>)}</div><label className="place-upload-label"><Camera/>{en ? (place ? "Add photos" : "Upload 1–10 photos") : (place ? "Thêm ảnh" : "Tải 1–10 ảnh")}<input aria-label={en ? "Business photos" : "Ảnh doanh nghiệp"} type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { void upload(e.target.files); e.target.value=''; }}/></label></section>
 <label className="field">{en ? 'Country / territory' : 'Quốc gia / vùng lãnh thổ'}<CountrySelect value={country} onChange={value=>{setCountry(value);setConfirmed(false);if(!place)setCurrency(customerCurrency(value,[])??"USD");}} language={language} detectDefault={!place} required label={en?"Listing country":"Quốc gia địa điểm"}/></label>
 <label className="field">{en?'Business name':'Tên cơ sở'}<Input name="name" defaultValue={place?.name ?? ''} required maxLength={120}/></label>
 <label className="field">{en?'Short description · optional':'Mô tả ngắn · tùy chọn'}<Textarea name="description" rows={2} defaultValue={place?.description ?? ''} maxLength={5000}/></label>
 <label className="field">{en?'Business category':'Danh mục cơ sở'}<select name="category_id" className="field-select" required value={categoryId} onChange={e => setCategoryId(e.target.value)}><option value="">{en?'Select category':'Chọn danh mục'}</option>{discovery?.categories.map(c=><option key={c.id} value={c.id}>{en?c.name:c.name_vi}</option>)}</select></label>
 <label className="field">{en?'City':'Thành phố'}<Input aria-label={en?'Listing city':'Thành phố'} value={city} onChange={e => setCity(e.target.value)} required maxLength={100}/></label>
 <label className="field">{en?'Exact address':'Địa chỉ chính xác'}<Input value={address} aria-label={en?'Exact address':'Địa chỉ chính xác'} onChange={e => setAddress(e.target.value)} required minLength={3} maxLength={500}/></label>
 <section className="connect-section"><h2>{en?'Business entrance':'Lối vào cơ sở'}</h2><label className="evidence-row"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/>{en?'Use my GPS for an address suggestion':'Dùng GPS để gợi ý địa chỉ'}</label><Button type="button" variant="outline" disabled={!consent || busy} onClick={() => void locate()}><MapPin/>{en?'Use current location':'Dùng vị trí hiện tại'}</Button><div className="mt-3"><ClientOnly fallback={<div className="h-64 bg-muted"/>}><Suspense fallback={<div className="h-64 bg-muted"/>}><PinMap point={point} onChange={p => { setPoint(p); setConfirmed(false); }}/></Suspense></ClientOnly></div><label className="evidence-row mt-3"><input type="checkbox" checked={confirmed} disabled={!point} onChange={e => setConfirmed(e.target.checked)}/>{en?'The pin marks the actual business entrance':'Ghim đánh dấu đúng lối vào cơ sở'}</label></section>
 <label className="field">{en?'Contact phone':'Điện thoại liên hệ'}<Input name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={place?.contact ?? ''} required={!place} maxLength={500}/></label>
 <section className="connect-section"><h2>{en?'Opening & closing hours · optional':'Giờ mở & đóng cửa · tùy chọn'}</h2>{hoursMode==='existing'?<><p>{place?.opening_hours}</p><Button type="button" variant="ghost" onClick={() => setHoursMode('times')}>{en?'Edit hours':'Sửa giờ'}</Button></>:<div className="field-row"><label className="field">{en?'Opening':'Mở cửa'}<Input type="time" name="open"/></label><label className="field">{en?'Closing':'Đóng cửa'}<Input type="time" name="close"/></label></div>}</section>
 {!approved && <section className="connect-section"><h2>{en?'Accepted local fiat methods · optional':'Thanh toán pháp định địa phương · tùy chọn'}</h2><div className="payment-options">{PAYMENT_METHODS.map(method=><label key={method}><input type="checkbox" name="payment_methods" value={method} defaultChecked={place?.payment_methods.includes(method) ?? false}/>{method.replaceAll('_',' ')}</label>)}</div></section>}
 <section className="connect-section"><h2>{en?'Accepted cryptocurrencies · optional':'Tiền mã hóa được nhận · tùy chọn'}</h2><div className="payment-options">{CRYPTO_CHOICES.map(code=><label key={code}><input type="checkbox" checked={cryptos.includes(code)} onChange={e=>setCryptos(a=>e.target.checked?[...a,code]:a.filter(c=>c!==code))}/>{code==='PI'?'Pi':code}</label>)}</div>{cryptos.length>0 && <label className="evidence-row"><input type="checkbox" checked={cryptoLawful} onChange={e=>setCryptoLawful(e.target.checked)} required/>{en?'This acceptance is lawful locally. No app payment is enabled.':'Việc nhận này hợp pháp tại địa phương. Không bật thanh toán trong ứng dụng.'}</label>}</section>
 <section className="connect-section"><h2>{en?'Official service links · optional':'Liên kết dịch vụ chính thức · tùy chọn'}</h2><label className="field">{en?'Ordering':'Đặt hàng'}<Input name="ordering" type="url" pattern="https://.+" defaultValue={services.success?services.data.ordering:''} maxLength={500}/></label>{offersDelivery(categorySlug) && <div className="grid gap-2">{delivery.map((url,i)=><div className="flex gap-2" key={i}><Input aria-label={`Delivery link ${i+1}`} type="url" value={url} maxLength={500} onChange={e=>setDelivery(a=>a.map((v,n)=>n===i?e.target.value:v))}/><Button type="button" variant="ghost" size="icon" aria-label="Remove delivery link" onClick={()=>setDelivery(a=>a.filter((_,n)=>n!==i))}><X/></Button></div>)}{delivery.length<6 && <Button type="button" variant="outline" size="sm" onClick={()=>setDelivery(a=>[...a,''])}><Plus/>{en?'Add delivery link':'Thêm liên kết giao hàng'}</Button>}</div>}{offersRooms(categorySlug) && <label className="field">{en?'Room booking':'Đặt phòng'}<Input name="room_booking_url" type="url" pattern="https://.+" defaultValue={place?.room_booking_url ?? ''} maxLength={500}/></label>}<label className="field">{en?'Transport':'Di chuyển'}<Input name="transport" type="url" pattern="https://.+" defaultValue={services.success?services.data.transport:''} maxLength={500}/></label></section>
 {approved && <section className="connect-section"><h2>{en?'Availability':'Tình trạng'}</h2><select name="business_status" className="field-select" defaultValue={place.business_status}>{['unknown','operating','temporarily_closed','permanently_closed','seasonal'].map(value=><option key={value} value={value}>{value.replaceAll('_',' ')}</option>)}</select><label className="evidence-row"><input type="checkbox" name="vegetarian" defaultChecked={place.vegetarian}/>{en?'Vegetarian options':'Có món chay'}</label><label className="evidence-row"><input type="checkbox" name="serves_beer" defaultChecked={place.serves_beer}/>{en?'Serves beer':'Có bia'}</label></section>}
 <label className="evidence-row"><input name="rights" type="checkbox" required/>{en?'I have permission to publish these real business photos and details.':'Tôi có quyền đăng ảnh thật và thông tin cơ sở này.'}</label>
 {!place && <label className="evidence-row"><input type="checkbox" required/><Link to="/policies" search={{group:'business'}} target="_blank" className="text-primary underline">{en?'I accept the business policies':'Tôi đồng ý chính sách doanh nghiệp'}</Link></label>}
 <div className="flex flex-wrap gap-3"><Button disabled={m.isPending || busy}><Save/>{m.isPending?(en?'Checking…':'Đang kiểm tra…'):(en?'Save business':'Lưu cơ sở')}</Button><Button type="button" variant="outline" onClick={onDone}>{en?'Cancel':'Hủy'}</Button></div>{m.isError && <p role="alert" className="form-errors">{m.error.message}</p>}
 </form>}
 </>;
}
