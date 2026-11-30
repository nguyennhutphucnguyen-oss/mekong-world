import { useSecureUpload } from "@/components/mekong/use-secure-upload";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, MapPin, Send, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { getEditableGalleryPhoto, saveGalleryPhoto, detectGalleryLocality } from "@/lib/mekong/gallery.functions";
import { gallerySchema, PHOTO_FILE_TYPES, readProvenance } from "@/lib/mekong/gallery-validation";
import { useMekong } from "./context";
import { MomentMedia } from "./media";
import { SimpleMomentComposer } from "./simple-moment-composer";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
type Photo = Awaited<ReturnType<typeof getEditableGalleryPhoto>>;
export function GalleryComposer({ edit }: { edit?: string | undefined }) {
  const { user, ready, t, language } = useMekong(); const fn = useServerFn(getEditableGalleryPhoto);
  const q = useQuery({ queryKey: ["private", "gallery-edit", user?.id, edit], enabled: !!user && !!edit, queryFn: () => fn({ data: edit ?? "" }) });
  if (!ready || (edit && user && q.isPending)) return <div className="page-width py-16">{t.loading}</div>;
  if (!user) return <div className="page-width py-16"><h1 className="section-title">{language === "en" ? "Share a Mekong photo" : "Chia sẻ ảnh Mekong"}</h1><p className="my-5">{t.authNeeded}</p><Button asChild><Link to="/auth">{t.signIn}</Link></Button></div>;
  if (q.isError) return <p role="alert" className="page-width py-16">{q.error.message}</p>;
  if (q.data?.is_simple_moment) return <SimpleMomentComposer edit={edit}/>;
  return <PhotoForm key={edit ?? "new"} initial={q.data}/>;
}
function PhotoForm({ initial }: { initial: Photo | undefined }) {
  const secureUpload = useSecureUpload();
  const { user, language, t } = useMekong(); const en = language === "en"; const p = readProvenance(initial?.photo_provenance);
  const [file, setFile] = useState<File | null>(null), [preview, setPreview] = useState("");
  const [path, setPath] = useState(initial?.media_path ?? ""), [body, setBody] = useState(initial?.body ?? "");
  const [source, setSource] = useState<"original" | "external">(p?.source ?? "original");
  const [province, setProvince] = useState(p?.province ?? ""), [locality, setLocality] = useState(p?.locality ?? "");
  const [credit, setCredit] = useState(p?.credit ?? ""), [url, setUrl] = useState(p?.source_url ?? ""), [license, setLicense] = useState(p?.license ?? "");
  const [rights, setRights] = useState(false), [consent, setConsent] = useState(initial?.gps_consent ?? false), [locating, setLocating] = useState(false);
  const [latitude, setLatitude] = useState<number | null>(initial?.latitude ?? null), [longitude, setLongitude] = useState<number | null>(initial?.longitude ?? null);
  const [outcome, setOutcome] = useState<{ status: string; reason: string } | null>(null);
  const fn = useServerFn(saveGalleryPhoto); const client = useQueryClient();
  const detect = useServerFn(detectGalleryLocality);
  const [locationCredit, setLocationCredit] = useState(false);
  useEffect(() => { if (!file) { setPreview(""); return; } const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u); }, [file]);
  function locate() {
    if (!consent) return;
    if (!navigator.geolocation) { toast.error(en ? "Location unavailable; enter coordinates manually" : "Không có định vị; nhập tọa độ thủ công"); return; }
    setLocating(true); navigator.geolocation.getCurrentPosition(async r => {
      setLatitude(r.coords.latitude); setLongitude(r.coords.longitude);
      try {
        const labels = await detect({ data: { latitude: r.coords.latitude, longitude: r.coords.longitude, consent: true, language } });
        if (labels) { setProvince(labels.province); setLocality(labels.locality); setLocationCredit(true); }
        else toast(en ? "Coordinates detected; enter province and locality manually" : "Đã lấy tọa độ; nhập tỉnh và địa phương thủ công");
      } catch { toast(en ? "Coordinates detected; enter province and locality manually" : "Đã lấy tọa độ; nhập tỉnh và địa phương thủ công"); }
      finally { setLocating(false); }
    }, () => { setLocating(false); toast.error(en ? "Location unavailable; enter coordinates manually" : "Không lấy được vị trí; nhập tọa độ thủ công"); }, { timeout: 10000, enableHighAccuracy: true });
  }
  const save = useMutation({ mutationFn: async () => {
    if (!user) throw new Error(t.authNeeded);
    const values = gallerySchema.parse({ id: initial?.id ?? null, revision: initial?.revision ?? 0, body, path: path || "pending-upload", provenance: { source, rights_confirmed: rights, province, locality, credit, source_url: url, license }, language, latitude: consent ? latitude : null, longitude: consent ? longitude : null, gps_consent: consent });
    let next = path;
    if (file) {
      const ext = PHOTO_FILE_TYPES[file.type]; if (!ext || file.size > 20 * 1024 * 1024) throw new Error(en ? "Use JPEG, PNG or WebP up to 20 MB" : "Dùng JPEG, PNG hoặc WebP tối đa 20 MB");
      next = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const r = await secureUpload("community-media", next, file, { contentType: file.type });
      if (r.error) throw new Error(r.error.message); setPath(next); setFile(null);
    }
    if (!next) throw new Error(en ? "Choose a photo" : "Chọn một ảnh");
    return fn({ data: { ...values, path: next } });
  }, onSuccess: r => { setOutcome(r); refreshMomentQueries(client); }, onError: e => toast.error(e.message) });
  if (outcome) return <div className="page-width py-16"><CheckCircle2 className="text-primary mb-5"/><h1 className="section-title">{outcome.status === "published" ? t.published : outcome.status === "hidden" ? (en ? "Not published" : "Chưa được đăng") : t.pending}</h1><p className="my-5" role="status">{outcome.reason}</p><div className="flex gap-3"><Button asChild><Link to="/gallery">{en ? "Mekong Beauty" : "Vẻ đẹp Mekong"}</Link></Button><Button asChild variant="outline"><Link to="/profile">{t.posts}</Link></Button></div></div>;
  return <div className="page-width"><div className="form-layout gallery-upload-layout"><Link to="/gallery" className="text-primary">← {en ? "Mekong Beauty" : "Vẻ đẹp Mekong"}</Link><h1 className="section-title my-5">{initial ? (en ? "Edit photo" : "Sửa ảnh") : (en ? "Share a Mekong photo" : "Chia sẻ ảnh Mekong")}</h1>
    <form onSubmit={e => { e.preventDefault(); save.mutate(); }}><fieldset disabled={save.isPending} className="feedback-fields">
      <div className="upload-zone"><Camera/><label htmlFor="gallery-photo">{en ? "Choose photo" : "Chọn ảnh"}</label><input id="gallery-photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => setFile(e.target.files?.[0] ?? null)}/><small>JPEG · PNG · WebP · 20 MB</small></div>
      {preview ? <img className="gallery-upload-preview" src={preview} alt={en ? "Selected photo" : "Ảnh đã chọn"}/> : initial && path ? <MomentMedia path={path} postId={initial.id} type="image" alt={body || province}/> : null}
      <label className="field">{en ? "Caption (optional)" : "Chú thích (không bắt buộc)"}<Textarea value={body} maxLength={300} rows={3} onChange={e => setBody(e.target.value)}/></label>
      <div className="field-row"><label className="field">{en ? "Province" : "Tỉnh"}<Input value={province} maxLength={100} required onChange={e => setProvince(e.target.value)}/></label><label className="field">{en ? "Locality" : "Địa phương"}<Input value={locality} maxLength={120} onChange={e => setLocality(e.target.value)}/></label></div>
      <div className="field"><span>{en ? "Photo source" : "Nguồn ảnh"}</span><div className="flex gap-2 flex-wrap">{(["original", "external"] as const).map(s => <Button type="button" key={s} disabled={p?.source === "external" && s === "original"} variant={source === s ? "secondary" : "outline"} aria-pressed={source === s} onClick={() => { setSource(s); setRights(false); }}>{s === "original" ? (en ? "My original photo" : "Ảnh do tôi chụp") : (en ? "Legally sourced photo" : "Ảnh có quyền sử dụng")}</Button>)}</div></div>
      {source === "external" && <><label className="field">{en ? "Photographer / attribution" : "Tác giả / ghi nguồn"}<Input required maxLength={200} value={credit} onChange={e => setCredit(e.target.value)}/></label><label className="field">{en ? "Original source URL" : "Liên kết nguồn gốc"}<Input required type="url" value={url} maxLength={500} onChange={e => setUrl(e.target.value)}/></label><label className="field">{en ? "License / permission" : "Giấy phép / sự cho phép"}<Input required value={license} maxLength={300} onChange={e => setLicense(e.target.value)}/></label><p className="muted-note">{en ? "Sourced photos earn no posting Points." : "Ảnh từ nguồn khác không nhận Điểm đăng ảnh."}</p></>}
      <label className="evidence-row"><input type="checkbox" required checked={rights} onChange={e => setRights(e.target.checked)}/>{source === "original" ? (en ? "I captured this photo and have permission from identifiable people." : "Tôi chụp ảnh này và có sự đồng ý của người có thể nhận diện.") : (en ? "I have legal permission to share this photo with the attribution above." : "Tôi có quyền hợp pháp để chia sẻ ảnh với ghi nguồn trên.")}</label>
      <label className="evidence-row"><input type="checkbox" checked={consent} onChange={e => { setConsent(e.target.checked); if (!e.target.checked) { setLatitude(null); setLongitude(null); } }}/>{en ? "I consent to public GPS coordinates and an OpenStreetMap locality lookup" : "Tôi đồng ý công khai GPS và tra địa phương qua OpenStreetMap"}</label>
      <Button type="button" variant="outline" disabled={!consent || locating} onClick={locate}><MapPin/>{locating ? t.loading : (en ? "Use my location" : "Dùng vị trí của tôi")}</Button>
      {locationCredit && <small className="text-muted-foreground">{en ? "Location" : "Vị trí"} © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a></small>}
      {consent && <div className="field-row"><label className="field">{en ? "Latitude" : "Vĩ độ"}<Input type="number" step="any" min={-90} max={90} value={latitude ?? ""} onChange={e => setLatitude(e.target.value ? Number(e.target.value) : null)}/></label><label className="field">{en ? "Longitude" : "Kinh độ"}<Input type="number" step="any" min={-180} max={180} value={longitude ?? ""} onChange={e => setLongitude(e.target.value ? Number(e.target.value) : null)}/></label></div>}
      <Button type="submit" disabled={!rights || (!path && !file)}><Send/>{save.isPending ? (en ? "Checking safety…" : "Đang kiểm tra…") : (en ? "Submit photo" : "Gửi ảnh")}</Button>
    </fieldset></form></div></div>;
}