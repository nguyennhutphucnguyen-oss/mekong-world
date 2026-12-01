import { siteOrigin } from "@/lib/mekong/site-url";
import { CountryFlag } from "@/components/mekong/country-flag";
import { CountrySelect } from "@/components/mekong/country-select";
import { AUDIENCE_LABELS, audienceSchema, type ContentPrivacy } from "@/lib/mekong/content-privacy";
import { getContentPrivacy } from "@/lib/mekong/content-privacy.functions";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Globe, Users, Lock } from "lucide-react";
import { getMemberDownload } from "@/lib/mekong/media.functions";
import { getMyReusePreferences } from "@/lib/mekong/reuse.functions";
import { getMyBeautyFlow, saveBeautyFlow } from "@/lib/mekong/flow.functions";
import { useSecureUpload } from "@/components/mekong/use-secure-upload";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, ImagePlus, MapPin, Send, Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { COUNTRY_CODES, countryName } from "@/lib/mekong/countries";
import { getEditableSimpleMoment, saveSimpleMoment, detectMomentLocation } from "@/lib/mekong/simple-moment.functions";
import { locationPromptNeeded, simpleMomentSchema, type SimpleMomentInput } from "@/lib/mekong/simple-moment";
import { readProvenance } from "@/lib/mekong/gallery-validation";
import { findFeedbackPlaces } from "@/lib/mekong/feedback.functions";
import { useMekong } from "./context";
import { CheckinPicker } from "./checkin-picker";
import { checkinFields, COMPOSER_DEFAULTS, NO_CHECKIN, type Checkin } from "@/lib/mekong/checkin";
import { PiSignInButton } from "./pi-signin";
import { MomentCamera } from "./moment-camera";
import { MomentMedia } from "./media";
import { QuickRating } from "./quick-rating";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
type Editable = Awaited<ReturnType<typeof getEditableSimpleMoment>>;
export function SimpleMomentComposer({ edit, photoOnly = false, repost }: { edit?: string | undefined; photoOnly?: boolean; repost?: string | undefined }) {
  const { user, ready, language, t } = useMekong(), get = useServerFn(getEditableSimpleMoment);
  const q = useQuery({ queryKey: ["private", "simple-moment", user?.id, edit], queryFn: () => get({ data: edit ?? "" }), enabled: !!user && !!edit });
  if (!ready || (edit && user && q.isPending)) return <p className="page-width py-12">{t.loading}</p>;
  if (!user) return <div className="page-width simple-create-page"><Camera className="text-primary" size={32}/><h1>{language === "en" ? "Share a moment" : "Chia sẻ khoảnh khắc"}</h1><div className="mt-6"><PiSignInButton/></div><CommunityLinks/></div>;
  if (q.isError) return <p className="page-width py-12" role="alert">{q.error.message}</p>;
  return <MomentForm key={edit ?? repost ?? "new"} initial={q.data} photoOnly={photoOnly} repost={repost}/>;
}
function CommunityLinks() { return <nav className="simple-community-links" aria-label="Community spaces"><Link to="/gallery">Mekong Beauty</Link><Link to="/world">World Forum</Link></nav>; }
function MomentForm({ initial, photoOnly, repost }: { initial?: Editable | undefined; photoOnly: boolean; repost?:string|undefined }) {
  const secureUpload = useSecureUpload();
  const { user, language, t } = useMekong(), en = language === "en", post = initial?.post, p = readProvenance(post?.photo_provenance);
  const [file, setFile] = useState<File | null>(null), [preview, setPreview] = useState(""), [body, setBody] = useState(post?.body ?? "");
  const [country, setCountry] = useState(initial?.location?.country_code ?? post?.gallery_country ?? ""), [locality, setLocality] = useState(initial?.location?.locality ?? p?.locality ?? "");
  const [visibility, setVisibility] = useState<SimpleMomentInput["visibility"]>(post?.location_visibility === "hidden" ? "hidden" : "public");
  const [audience, setAudience] = useState<ContentPrivacy["audience"] | null>(post?.audience ? audienceSchema.parse(post.audience) : null), [audienceOpen,setAudienceOpen]=useState(false);
  const privacyFn=useServerFn(getContentPrivacy), privacySettings=useQuery({queryKey:["private","content-privacy",user?.id],queryFn:()=>privacyFn(),retry:false});
  const selectedAudience=audience ?? privacySettings.data?.audience ?? "public";
  const [isDraft] = useState(post?.is_draft ?? false);
  const [checkin, setCheckin] = useState<Checkin>(() => post ? (post.location_visibility === "hidden" || !(initial?.location?.country_code ?? post.gallery_country) ? NO_CHECKIN : { level: (initial?.location?.locality ?? p?.locality) ? "local" : "country", name: initial?.location?.locality ?? p?.locality ?? "", city: "", country: initial?.location?.country_code ?? post.gallery_country ?? "", placeId: null }) : NO_CHECKIN);
  const flowSave=useServerFn(saveBeautyFlow),preferencesFn=useServerFn(getMyReusePreferences),permissionFn=useServerFn(getMyBeautyFlow);
  const preferences=useQuery({queryKey:["private","reuse-preferences"],queryFn:()=>preferencesFn(),retry:false});
  const permission=useQuery({queryKey:["private","beauty-flow",post?.id],queryFn:()=>permissionFn({data:post?.id??""}),enabled:!!post?.is_gallery,retry:false});
  const [source, setSource] = useState<"original" | "external">(p?.source ?? "original"), [credit, setCredit] = useState(p?.credit ?? ""), [sourceUrl, setSourceUrl] = useState(p?.source_url ?? ""), [license, setLicense] = useState(p?.license ?? "");
  const [metadata, setMetadata] = useState<{ latitude: number; longitude: number } | null>(null), [location, setLocation] = useState<SimpleMomentInput["location"]>(null), [locating, setLocating] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false), [prompted, setPrompted] = useState(!!post), [path, setPath] = useState(post?.media_path ?? "");
  const [placeQuery, setPlaceQuery] = useState(""), [selectedPlace, setSelectedPlace] = useState<{ id: string; name: string; owner_id: string | null } | null>(null);
  const [outcome, setOutcome] = useState<Awaited<ReturnType<typeof saveSimpleMoment>> | null>(null);
  const input = useRef<HTMLInputElement>(null), detect = useServerFn(detectMomentLocation), submit = useServerFn(saveSimpleMoment), find = useServerFn(findFeedbackPlaces), client = useQueryClient();
  const matches = useQuery({ queryKey: ["simple-place-match", placeQuery], queryFn: () => find({ data: { name: placeQuery, address: "" } }), enabled: placeQuery.trim().length >= 2, staleTime: 30000 });
  const video = file ? file.type.startsWith("video/") : post?.media_type === "video";
  const originalDownload=useServerFn(getMemberDownload);
  useEffect(()=>{if(!repost)return;let active=true;void originalDownload({data:{postId:repost,index:0}}).then(async info=>{
    if(!info.url)throw new Error("Repost unavailable");const response=await fetch(info.url);if(!response.ok)throw new Error("Repost unavailable");const blob=await response.blob();if(!active)return;
    setFile(new File([blob],info.type==="video"?"repost.mp4":"repost.jpg",{type:blob.type}));setSource("external");setCredit(info.author);setLicense(info.license.slice(0,300));setSourceUrl(info.source||`${siteOrigin()}/community?moment=${repost}`);setPrompted(true);
  }).catch(e=>toast.error(e.message));return()=>{active=false;};},[repost,originalDownload]);

  useEffect(() => { if (!file) { setPreview(""); return; } const url = URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url); }, [file]);
  async function choose(next: File | null) {
    if (!next) return;
    if (!["image/jpeg", "image/png", "image/webp", "video/mp4"].includes(next.type) || next.size > (next.type === "video/mp4" ? 10 : 20) * 1024 * 1024) { toast.error(en ? "Use photos up to 20 MB or MP4 up to 10 MB / 30 seconds." : "Ảnh tối đa 20 MB hoặc MP4 tối đa 10 MB / 30 giây."); return; }
    setFile(next); setPath(""); setMetadata(null); setLocation(null); setPrompted(false); setOutcome(null);
    if (!next.type.startsWith("video/")) { const exifr = await import("exifr"); const tags: unknown = await exifr.gps(next).catch(() => null); if (tags && typeof tags === "object" && "latitude" in tags && "longitude" in tags && typeof tags.latitude === "number" && typeof tags.longitude === "number") setMetadata({ latitude: tags.latitude, longitude: tags.longitude }); }
  }
  async function useLocation(coords: { latitude: number; longitude: number }, origin: "photo_metadata" | "capture_gps", time: string | null = null) {
    setLocating(true); setLocation({ ...coords, source: origin, consent: true, captured_at: time });
    try { const result = await detect({ data: { ...coords, consent: true, language } }); if (result) { setCountry(result.country); setLocality(result.locality || result.city); } else toast(en ? "Location lookup unavailable. You can choose or skip once." : "Chưa tra được vị trí. Bạn có thể chọn hoặc bỏ qua một lần."); }
    catch { toast(en ? "Location lookup unavailable." : "Chưa tra được vị trí."); } finally { setLocating(false); }
  }
  const save = useMutation({ mutationFn: async (choice: SimpleMomentInput["visibility"]) => {
    if (!user) throw new Error(t.authNeeded);
    let next = path, chosenFile = file;
    if (chosenFile?.type === "image/webp") { const bitmap = await createImageBitmap(chosenFile); const canvas = document.createElement("canvas"); canvas.width = bitmap.width; canvas.height = bitmap.height; const context = canvas.getContext("2d"); if (!context) throw new Error("Image conversion unavailable"); context.drawImage(bitmap, 0, 0); bitmap.close(); const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", .94)); if (!blob) throw new Error("Image conversion unavailable"); chosenFile = new File([blob], "photo.jpg", { type: "image/jpeg" }); }
    if (chosenFile) { next = `${user.id}/${crypto.randomUUID()}.${video ? "mp4" : chosenFile.type === "image/png" ? "png" : "jpg"}`; const uploaded = await secureUpload("community-media", next, chosenFile, { contentType: chosenFile.type, locationConsent: choice !== "hidden" && !isDraft && location?.source === "photo_metadata" }); if (uploaded.error) throw new Error(uploaded.error.message); setPath(next); }
    const hidden = choice === "hidden", ci = checkinFields(checkin);
    return submit({ data: simpleMomentSchema.parse({ id: post?.id ?? null, repost_of: repost ?? null, revision: post?.revision ?? 0, path: next, type: video ? "video" : "image", body, language, audience:selectedAudience, country: hidden ? null : ci.country, locality: hidden ? "" : ci.locality, visibility: choice, is_draft: isDraft, sensitive: COMPOSER_DEFAULTS.sensitive, location: hidden || checkin.level !== "local" ? null : location, place_id: hidden ? null : ci.place_id, allow_flow: post ? !!permission.data?.enabled : privacySettings.data?.discoverable===true, allow_cover: post ? !!permission.data?.allow_cover : preferences.data?.allow_cover===true, provenance: { source, rights_confirmed: true, credit, source_url: sourceUrl, license, province: "", locality: "" } }) });
  }, onSuccess: result => { setOutcome(result); setPromptOpen(false); refreshMomentQueries(client); if (!post && result.destination === "beauty" && preferences.data?.allow_flow && preferences.data.allow_music) void flowSave({ data: { post_id: result.id, enabled: true, allow_music: true, allow_cover: preferences.data.allow_cover, mood: "chill" } }).catch(() => undefined); }, onError: e => toast.error(e.message) });
  function publish() { save.mutate(isDraft ? "hidden" : checkinFields(checkin).visibility); }
  if (outcome) return <div className="page-width simple-create-page"><Check className="text-primary" size={32}/><h1>{outcome.is_draft ? (en ? "Saved privately" : "Đã lưu riêng tư") : outcome.status === "published" ? t.published : (en ? "Kept unpublished" : "Chưa công khai")}</h1><p className="my-5 text-sm" role="status">{outcome.reason}</p><div className="flex flex-wrap gap-3"><Button asChild><Link to="/profile">{en ? "My moments" : "Khoảnh khắc của tôi"}</Link></Button>{outcome.status === "published" && <Button asChild variant="outline">{outcome.destination === "beauty" ? <Link to="/gallery" search={{ photo: outcome.id }}>Mekong Beauty</Link> : <Link to="/flow" search={{ post: outcome.id }}>Flow</Link>}</Button>}</div>{checkin.placeId && checkin.level === "local" && !outcome.is_draft && <QuickRating placeId={checkin.placeId} ownerId={null}/>}<CommunityLinks/></div>;
  return <div className="page-width simple-create-page"><header><p className="section-eyebrow">MEKONG WORLD</p><h1>{post ? (en ? "Edit your moment" : "Sửa khoảnh khắc") : (en ? "Share a moment" : "Chia sẻ khoảnh khắc")}</h1></header>
    <form onSubmit={e => { e.preventDefault(); publish(); }}><fieldset disabled={save.isPending} className="simple-create-fields">
      <input ref={input} type="file" aria-label="Choose moment media" className="sr-only" accept={photoOnly || post?.media_type === "image" ? "image/jpeg,image/png,image/webp" : post?.media_type === "video" ? "video/mp4" : "image/jpeg,image/png,image/webp,video/mp4"} onChange={e => void choose(e.target.files?.[0] ?? null)}/>
      {preview ? <div className="simple-media-preview">{video ? <video src={preview} controls playsInline preload="metadata"/> : <img src={preview} alt={en ? "Selected photo" : "Ảnh đã chọn"}/>}<Button type="button" variant="outline" size="icon" aria-label="Change media" onClick={() => input.current?.click()}><ImagePlus/></Button></div> : post?.media_path ? <MomentMedia postId={post.id} path={post.media_path} type={post.media_type} alt={post.body}/> : <Button type="button" variant="ghost" className="simple-media-picker" onClick={() => input.current?.click()}><ImagePlus size={36}/><span>{photoOnly ? (en ? "Choose a photo" : "Chọn ảnh") : (en ? "Choose a photo or video" : "Chọn ảnh hoặc video")}</span></Button>}
      <div className="flex flex-wrap gap-2">{!post && <MomentCamera onCapture={(f, coords, time) => { void choose(f); if (coords) void useLocation(coords, "capture_gps", time); }}/>}<Button type="button" variant="ghost" onClick={() => input.current?.click()}><ImagePlus/>{en ? "Choose media" : "Chọn ảnh/video"}</Button></div>
      <Button type="button" size="sm" variant="secondary" onClick={()=>setAudienceOpen(true)}>{selectedAudience==="public"?<Globe/>:selectedAudience==="followers"?<Users/>:<Lock/>}{AUDIENCE_LABELS[selectedAudience][en?1:0]}</Button>
      <Textarea aria-label="Moment caption" rows={2} maxLength={300} placeholder={en ? "A little caption… (optional)" : "Một chút chú thích… (không bắt buộc)"} value={body} onChange={e => setBody(e.target.value)}/>
      <CheckinPicker value={checkin} onChange={setCheckin} auto={!post} photoPoint={metadata}/>
      <p className="text-xs text-muted-foreground">{en ? "By posting, you agree to the " : "Khi đăng, bạn đồng ý "}<Link to="/guidelines" className="underline">{en ? "Community guidelines" : "Nguyên tắc cộng đồng"}</Link></p>
      <Button type="submit" className="simple-publish" disabled={(!file&&!path)||locating||!preferences.isSuccess||!privacySettings.isSuccess||(!!post?.is_gallery&&!permission.isSuccess)}><Send/>{save.isPending?(en?"Checking safety…":"Đang kiểm tra…"):isDraft?(en?"Save privately":"Lưu riêng tư"):(en?"Publish":"Đăng")}</Button>
      {save.isError && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
    </fieldset></form><CommunityLinks/>
    <Sheet open={audienceOpen} onOpenChange={setAudienceOpen}><SheetContent side="bottom"><SheetHeader><SheetTitle>{en?"Post audience":"Ai có thể xem bài viết?"}</SheetTitle></SheetHeader><div role="radiogroup" className="grid mt-4">{(["public","followers","only_me"] as const).map(value=><Button key={value} variant="ghost" role="radio" aria-checked={selectedAudience===value} className="min-h-12 justify-start" onClick={()=>{setAudience(value);setAudienceOpen(false);}}>{AUDIENCE_LABELS[value][en?1:0]}{selectedAudience===value&&<Check className="ml-auto"/>}</Button>)}</div></SheetContent></Sheet>
    <Dialog open={promptOpen} onOpenChange={setPromptOpen}><DialogContent className="simple-location-dialog"><DialogHeader><DialogTitle>{en ? "Where was this moment?" : "Khoảnh khắc này ở đâu?"}</DialogTitle><DialogDescription>{en ? "Choose once, or skip. Current GPS is never assigned to an older upload." : "Chọn một lần hoặc bỏ qua. Không gán GPS hiện tại cho ảnh cũ."}</DialogDescription></DialogHeader><label className="field">{en ? "Country / territory" : "Quốc gia / lãnh thổ"}<CountrySelect value={country} onChange={setCountry} language={language} label="Moment country" placeholder={en?"Unknown":"Chưa biết"}/></label><label className="field">{en ? "Locality (optional)" : "Địa phương (tùy chọn)"}<Input aria-label="Moment locality" maxLength={120} value={locality} onChange={e => setLocality(e.target.value)}/></label><Button disabled={!country || save.isPending} onClick={() => { setVisibility("public"); save.mutate("public"); }}>{en ? "Continue & publish" : "Tiếp tục & đăng"}</Button><Button variant="ghost" disabled={save.isPending} onClick={() => { setVisibility("hidden"); save.mutate("hidden"); }}>{en ? "Skip" : "Bỏ qua"}</Button></DialogContent></Dialog>
  </div>;
}