import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
 const uiCopy = useUiCopy();

  const { user, ready, language, t } = useMekong(), get = useServerFn(getEditableSimpleMoment);
  const q = useQuery({ queryKey: ["private", "simple-moment", user?.id, edit], queryFn: () => get({ data: edit ?? "" }), enabled: !!user && !!edit });
  if (!ready || (edit && user && q.isPending)) return <p className="page-width py-12">{t.loading}</p>;
  if (!user) return <div className="page-width simple-create-page"><Camera className="text-primary" size={32}/><h1>{language === "en" ? uiCopy.u_f4365b90d5 : uiCopy.u_f4365b90d5}</h1><div className="mt-6"><PiSignInButton/></div><CommunityLinks/></div>;
  if (q.isError) return <p className="page-width py-12" role="alert">{q.error.message}</p>;
  return <MomentForm key={edit ?? repost ?? "new"} initial={q.data} photoOnly={photoOnly} repost={repost}/>;
}
function CommunityLinks() {
 const uiCopy = useUiCopy();
 return <nav className="simple-community-links" aria-label={uiCopy.u_1dbec12128}><Link to="/gallery">{uiCopy.u_37857fa551}</Link><Link to="/world">{uiCopy.u_b30da061d1}</Link></nav>; }
function MomentForm({ initial, photoOnly, repost }: { initial?: Editable | undefined; photoOnly: boolean; repost?:string|undefined }) {
 const uiCopy = useUiCopy();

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
    if(!info.url)throw new Error(uiCopy.u_b5e87f622c);const response=await fetch(info.url);if(!response.ok)throw new Error(uiCopy.u_b5e87f622c);const blob=await response.blob();if(!active)return;
    setFile(new File([blob],info.type==="video"?"repost.mp4":"repost.jpg",{type:blob.type}));setSource("external");setCredit(info.author);setLicense(info.license.slice(0,300));setSourceUrl(info.source||`${siteOrigin()}/community?moment=${repost}`);setPrompted(true);
  }).catch(e=>toast.error(e.message));return()=>{active=false;};},[repost,originalDownload]);

  useEffect(() => { if (!file) { setPreview(""); return; } const url = URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url); }, [file]);
  async function choose(next: File | null) {
    if (!next) return;
    if (!["image/jpeg", "image/png", "image/webp", "video/mp4"].includes(next.type) || next.size > (next.type === "video/mp4" ? 10 : 20) * 1024 * 1024) { toast.error(en ? uiCopy.u_75f184af77 : uiCopy.u_75f184af77); return; }
    setFile(next); setPath(""); setMetadata(null); setLocation(null); setPrompted(false); setOutcome(null);
    if (!next.type.startsWith("video/")) { const exifr = await import("exifr"); const tags: unknown = await exifr.gps(next).catch(() => null); if (tags && typeof tags === "object" && "latitude" in tags && "longitude" in tags && typeof tags.latitude === "number" && typeof tags.longitude === "number") setMetadata({ latitude: tags.latitude, longitude: tags.longitude }); }
  }
  async function useLocation(coords: { latitude: number; longitude: number }, origin: "photo_metadata" | "capture_gps", time: string | null = null) {
 const uiCopy = useUiCopy();

    setLocating(true); setLocation({ ...coords, source: origin, consent: true, captured_at: time });
    try { const result = await detect({ data: { ...coords, consent: true, language } }); if (result) { setCountry(result.country); setLocality(result.locality || result.city); } else toast(en ? uiCopy.u_4d96ada04f : uiCopy.u_4d96ada04f); }
    catch { toast(en ? uiCopy.u_c4e7799963 : uiCopy.u_c4e7799963); } finally { setLocating(false); }
  }
  const save = useMutation({ mutationFn: async (choice: SimpleMomentInput["visibility"]) => {
    if (!user) throw new Error(t.authNeeded);
    let next = path, chosenFile = file;
    if (chosenFile?.type === "image/webp") { const bitmap = await createImageBitmap(chosenFile); const canvas = document.createElement("canvas"); canvas.width = bitmap.width; canvas.height = bitmap.height; const context = canvas.getContext("2d"); if (!context) throw new Error(uiCopy.u_5a2e1f2251); context.drawImage(bitmap, 0, 0); bitmap.close(); const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", .94)); if (!blob) throw new Error(uiCopy.u_5a2e1f2251); chosenFile = new File([blob], "photo.jpg", { type: "image/jpeg" }); }
    if (chosenFile) { next = `${user.id}/${crypto.randomUUID()}.${video ? "mp4" : chosenFile.type === "image/png" ? "png" : "jpg"}`; const uploaded = await secureUpload("community-media", next, chosenFile, { contentType: chosenFile.type, locationConsent: choice !== "hidden" && !isDraft && location?.source === "photo_metadata" }); if (uploaded.error) throw new Error(uploaded.error.message); setPath(next); }
    const hidden = choice === "hidden", ci = checkinFields(checkin);
    return submit({ data: simpleMomentSchema.parse({ id: post?.id ?? null, repost_of: repost ?? null, revision: post?.revision ?? 0, path: next, type: video ? "video" : "image", body, language, audience:selectedAudience, country: hidden ? null : ci.country, locality: hidden ? "" : ci.locality, visibility: choice, is_draft: isDraft, sensitive: COMPOSER_DEFAULTS.sensitive, location: hidden || checkin.level !== "local" ? null : location, place_id: hidden ? null : ci.place_id, allow_flow: true, allow_cover: post ? !!permission.data?.allow_cover : preferences.data?.allow_cover===true, provenance: { source, rights_confirmed: true, credit, source_url: sourceUrl, license, province: "", locality: "" } }) });
  }, onSuccess: result => { setOutcome(result); setPromptOpen(false); refreshMomentQueries(client, result.status === "published" ? result.id : undefined); if (!post && result.destination === "beauty" && preferences.data?.allow_flow && preferences.data.allow_music) void flowSave({ data: { post_id: result.id, enabled: true, allow_music: true, allow_cover: preferences.data.allow_cover, mood: "chill" } }).catch(() => undefined); }, onError: e => toast.error(e.message) });
  function publish() { save.mutate(isDraft ? "hidden" : checkinFields(checkin).visibility); }
  if (outcome) return <div className="page-width simple-create-page"><Check className="text-primary" size={32}/><h1>{outcome.is_draft ? (en ? uiCopy.u_781e3a273a : uiCopy.u_781e3a273a) : outcome.status === "published" ? t.published : (en ? uiCopy.u_1dd0ed36cb : uiCopy.u_1dd0ed36cb)}</h1><p className="my-5 text-sm" role="status">{outcome.reason}</p><div className="flex flex-wrap gap-3"><Button asChild><Link to="/profile">{en ? uiCopy.u_13bddace1b : uiCopy.u_13bddace1b}</Link></Button>{outcome.status === "published" && <Button asChild variant="outline">{outcome.destination === "beauty" ? <Link to="/gallery" search={{ photo: outcome.id }}>{uiCopy.u_37857fa551}</Link> : <Link to="/flow" search={{ post: outcome.id }}>{uiCopy.u_86eff8eb78}</Link>}</Button>}</div>{checkin.placeId && checkin.level === "local" && !outcome.is_draft && <QuickRating placeId={checkin.placeId} ownerId={null}/>}<CommunityLinks/></div>;
  return <div className="page-width simple-create-page"><header><p className="section-eyebrow">{uiCopy.u_ad6016449d}</p><h1>{post ? (en ? uiCopy.u_e1afe53482 : uiCopy.u_e1afe53482) : (en ? uiCopy.u_f4365b90d5 : uiCopy.u_f4365b90d5)}</h1></header>
    <form onSubmit={e => { e.preventDefault(); publish(); }}><fieldset disabled={save.isPending} className="simple-create-fields">
      <input ref={input} type="file" aria-label={uiCopy.u_18b5210fa9} className="sr-only" accept={photoOnly || post?.media_type === "image" ? "image/jpeg,image/png,image/webp" : post?.media_type === "video" ? "video/mp4" : "image/jpeg,image/png,image/webp,video/mp4"} onChange={e => void choose(e.target.files?.[0] ?? null)}/>
      {preview ? <div className="simple-media-preview">{video ? <video src={preview} controls playsInline preload="metadata"/> : <img src={preview} alt={en ? uiCopy.u_d1e5382e51 : uiCopy.u_d1e5382e51}/>}<Button type="button" variant="outline" size="icon" aria-label={uiCopy.u_03545ab07e} onClick={() => input.current?.click()}><ImagePlus/></Button></div> : post?.media_path ? <MomentMedia postId={post.id} path={post.media_path} type={post.media_type} alt={post.body}/> : <Button type="button" variant="ghost" className="simple-media-picker" onClick={() => input.current?.click()}><ImagePlus size={36}/><span>{photoOnly ? (en ? uiCopy.u_524d805417 : uiCopy.u_524d805417) : (en ? uiCopy.u_5514185ff5 : uiCopy.u_5514185ff5)}</span></Button>}
      <div className="flex flex-wrap gap-2">{!post && <MomentCamera onCapture={(f, coords, time) => { void choose(f); if (coords) void useLocation(coords, "capture_gps", time); }}/>}<Button type="button" variant="ghost" onClick={() => input.current?.click()}><ImagePlus/>{en ? uiCopy.u_45d36b070d : uiCopy.u_45d36b070d}</Button></div>
      <Button type="button" size="sm" variant="secondary" onClick={()=>setAudienceOpen(true)}>{selectedAudience==="public"?<Globe/>:selectedAudience==="followers"?<Users/>:<Lock/>}{AUDIENCE_LABELS[selectedAudience][en?1:0]}</Button>
      <Textarea aria-label={uiCopy.u_9b1bbd1d5f} rows={2} maxLength={300} placeholder={en ? uiCopy.u_5da823fe38 : uiCopy.u_5da823fe38} value={body} onChange={e => setBody(e.target.value)}/>
      <CheckinPicker value={checkin} onChange={setCheckin} auto={!post} photoPoint={metadata}/>
      <p className="text-xs text-muted-foreground">{en ? uiCopy.u_156db8d33d : uiCopy.u_156db8d33d}<Link to="/guidelines" className="underline">{en ? uiCopy.u_93821ebf59 : uiCopy.u_93821ebf59}</Link></p>
      <Button type="submit" className="simple-publish" disabled={(!file&&!path)||locating||!preferences.isSuccess||!privacySettings.isSuccess||(!!post?.is_gallery&&!permission.isSuccess)}><Send/>{save.isPending?(en?uiCopy.u_05a0307a9e:uiCopy.u_05a0307a9e):isDraft?(en?uiCopy.u_b2eec3a93f:uiCopy.u_b2eec3a93f):(en?uiCopy.u_dc217fd06c:uiCopy.u_dc217fd06c)}</Button>
      {save.isError && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
    </fieldset></form><CommunityLinks/>
    <Sheet open={audienceOpen} onOpenChange={setAudienceOpen}><SheetContent side="bottom"><SheetHeader><SheetTitle>{en?uiCopy.u_a93ce594e2:uiCopy.u_a93ce594e2}</SheetTitle></SheetHeader><div role="radiogroup" className="grid mt-4">{(["public","followers","only_me"] as const).map(value=><Button key={value} variant="ghost" role="radio" aria-checked={selectedAudience===value} className="min-h-12 justify-start" onClick={()=>{setAudience(value);setAudienceOpen(false);}}>{AUDIENCE_LABELS[value][en?1:0]}{selectedAudience===value&&<Check className="ml-auto"/>}</Button>)}</div></SheetContent></Sheet>
    <Dialog open={promptOpen} onOpenChange={setPromptOpen}><DialogContent className="simple-location-dialog"><DialogHeader><DialogTitle>{en ? uiCopy.u_1c92b9f8a2 : uiCopy.u_1c92b9f8a2}</DialogTitle><DialogDescription>{en ? uiCopy.u_6e7e9c9d2f : uiCopy.u_6e7e9c9d2f}</DialogDescription></DialogHeader><label className="field">{en ? uiCopy.u_cf5fbc4680 : uiCopy.u_cf5fbc4680}<CountrySelect value={country} onChange={setCountry} language={language} label={uiCopy.u_54d354db67} placeholder={en?uiCopy.u_7b6d11c2ee:uiCopy.u_7b6d11c2ee}/></label><label className="field">{en ? uiCopy.u_98ee76fdad : uiCopy.u_98ee76fdad}<Input aria-label={uiCopy.u_d799090723} maxLength={120} value={locality} onChange={e => setLocality(e.target.value)}/></label><Button disabled={!country || save.isPending} onClick={() => { setVisibility("public"); save.mutate("public"); }}>{en ? uiCopy.u_6c6860fee5 : uiCopy.u_6c6860fee5}</Button><Button variant="ghost" disabled={save.isPending} onClick={() => { setVisibility("hidden"); save.mutate("hidden"); }}>{en ? uiCopy.u_861dafdead : uiCopy.u_861dafdead}</Button></DialogContent></Dialog>
  </div>;
}