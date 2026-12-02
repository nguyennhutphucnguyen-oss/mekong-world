import { PostPrivacyPill } from "./post-privacy-sheet";
import { audienceSchema } from "@/lib/mekong/content-privacy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useSecureUpload } from "@/components/mekong/use-secure-upload";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, MapPin, Send, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmojiTextarea as Textarea } from "./emoji-picker";
import { supabase } from "@/integrations/supabase/client";
import { getEditableGalleryPhoto, saveGalleryPhoto, detectGalleryLocality } from "@/lib/mekong/gallery.functions";
import { gallerySchema, PHOTO_FILE_TYPES, readProvenance } from "@/lib/mekong/gallery-validation";
import { useMekong } from "./context";
import { MomentMedia } from "./media";
import { SimpleMomentComposer } from "./simple-moment-composer";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
type Photo = Awaited<ReturnType<typeof getEditableGalleryPhoto>>;
export function GalleryComposer({ edit }: { edit?: string | undefined }) {
 const uiCopy = useUiCopy();

  const { user, ready, t, language } = useMekong(); const fn = useServerFn(getEditableGalleryPhoto);
  const q = useQuery({ queryKey: ["private", "gallery-edit", user?.id, edit], enabled: !!user && !!edit, queryFn: () => fn({ data: edit ?? "" }) });
  if (!ready || (edit && user && q.isPending)) return <div className="page-width py-16">{t.loading}</div>;
  if (!user) return <div className="page-width py-16"><h1 className="section-title">{language === "en" ? uiCopy.u_091ec772b2 : uiCopy.u_091ec772b2}</h1><p className="my-5">{t.authNeeded}</p><Button asChild><Link to="/auth">{t.signIn}</Link></Button></div>;
  if (q.isError) return <p role="alert" className="page-width py-16">{q.error.message}</p>;
  if (q.data?.is_simple_moment) return <SimpleMomentComposer edit={edit}/>;
  return <PhotoForm key={edit ?? "new"} initial={q.data}/>;
}
function PhotoForm({ initial }: { initial: Photo | undefined }) {
 const uiCopy = useUiCopy();

  const secureUpload = useSecureUpload();
  const [audience, setAudience] = useState(() => initial?.audience ? audienceSchema.parse(initial.audience) : "public" as const);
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
    if (!navigator.geolocation) { toast.error(en ? uiCopy.u_337e03f3a9 : uiCopy.u_337e03f3a9); return; }
    setLocating(true); navigator.geolocation.getCurrentPosition(async r => {
      setLatitude(r.coords.latitude); setLongitude(r.coords.longitude);
      try {
        const labels = await detect({ data: { latitude: r.coords.latitude, longitude: r.coords.longitude, consent: true, language } });
        if (labels) { setProvince(labels.province); setLocality(labels.locality); setLocationCredit(true); }
        else toast(en ? uiCopy.u_7b18446e96 : uiCopy.u_7b18446e96);
      } catch { toast(en ? uiCopy.u_7b18446e96 : uiCopy.u_7b18446e96); }
      finally { setLocating(false); }
    }, () => { setLocating(false); toast.error(en ? uiCopy.u_a2610f1101 : uiCopy.u_a2610f1101); }, { timeout: 10000, enableHighAccuracy: true });
  }
  const save = useMutation({ mutationFn: async () => {
    if (!user) throw new Error(t.authNeeded);
    const values = gallerySchema.parse({ id: initial?.id ?? null, revision: initial?.revision ?? 0, body, path: path || "pending-upload", provenance: { source, rights_confirmed: rights, province, locality, credit, source_url: url, license }, language, audience, latitude: consent ? latitude : null, longitude: consent ? longitude : null, gps_consent: consent });
    let next = path;
    if (file) {
      const ext = PHOTO_FILE_TYPES[file.type]; if (!ext || file.size > 20 * 1024 * 1024) throw new Error(en ? uiCopy.u_c8ffb128f2 : uiCopy.u_c8ffb128f2);
      next = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const r = await secureUpload("community-media", next, file, { contentType: file.type });
      if (r.error) throw new Error(r.error.message); setPath(next); setFile(null);
    }
    if (!next) throw new Error(en ? uiCopy.u_7cb0dc8e46 : uiCopy.u_7cb0dc8e46);
    return fn({ data: { ...values, path: next } });
  }, onSuccess: r => { setOutcome(r); refreshMomentQueries(client); }, onError: e => toast.error(e.message) });
  if (outcome) return <div className="page-width py-16"><CheckCircle2 className="text-primary mb-5"/><h1 className="section-title">{outcome.status === "published" ? t.published : outcome.status === "hidden" ? (en ? uiCopy.u_52af35a4b3 : uiCopy.u_52af35a4b3) : t.pending}</h1><p className="my-5" role="status">{outcome.reason}</p><div className="flex gap-3"><Button asChild><Link to="/gallery">{en ? uiCopy.u_37857fa551 : uiCopy.u_37857fa551}</Link></Button><Button asChild variant="outline"><Link to="/profile">{t.posts}</Link></Button></div></div>;
  return <div className="page-width"><div className="form-layout gallery-upload-layout"><Link to="/gallery" className="text-primary">← {en ? uiCopy.u_37857fa551 : uiCopy.u_37857fa551}</Link><h1 className="section-title my-5">{initial ? (en ? uiCopy.u_b1771cca28 : uiCopy.u_b1771cca28) : (en ? uiCopy.u_091ec772b2 : uiCopy.u_091ec772b2)}</h1>
    <form onSubmit={e => { e.preventDefault(); save.mutate(); }}><fieldset disabled={save.isPending} className="feedback-fields"><PostPrivacyPill audience={audience} onChange={setAudience}/>
      <div className="upload-zone"><Camera/><label htmlFor="gallery-photo">{en ? uiCopy.u_524d805417 : uiCopy.u_524d805417}</label><input id="gallery-photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => setFile(e.target.files?.[0] ?? null)}/><small>{uiCopy.u_b63a847843}</small></div>
      {preview ? <img className="gallery-upload-preview" src={preview} alt={en ? uiCopy.u_d1e5382e51 : uiCopy.u_d1e5382e51}/> : initial && path ? <MomentMedia path={path} postId={initial.id} type="image" alt={body || province}/> : null}
      <label className="field">{en ? uiCopy.u_76169f2e3f : uiCopy.u_76169f2e3f}<Textarea value={body} maxLength={300} rows={3} onChange={e => setBody(e.target.value)}/></label>
      <div className="field-row"><label className="field">{en ? uiCopy.u_f969fb25b7 : uiCopy.u_f969fb25b7}<Input value={province} maxLength={100} required onChange={e => setProvince(e.target.value)}/></label><label className="field">{en ? uiCopy.u_0fdc1db3bc : uiCopy.u_0fdc1db3bc}<Input value={locality} maxLength={120} onChange={e => setLocality(e.target.value)}/></label></div>
      <div className="field"><span>{en ? uiCopy.u_5df0dc3d21 : uiCopy.u_5df0dc3d21}</span><div className="flex gap-2 flex-wrap">{(["original", "external"] as const).map(s => <Button type="button" key={s} disabled={p?.source === "external" && s === "original"} variant={source === s ? "secondary" : "outline"} aria-pressed={source === s} onClick={() => { setSource(s); setRights(false); }}>{s === "original" ? (en ? uiCopy.u_026c87e4d9 : uiCopy.u_026c87e4d9) : (en ? uiCopy.u_8a5db9c104 : uiCopy.u_8a5db9c104)}</Button>)}</div></div>
      {source === "external" && <><label className="field">{en ? uiCopy.u_a30dcc82d5 : uiCopy.u_a30dcc82d5}<Input required maxLength={200} value={credit} onChange={e => setCredit(e.target.value)}/></label><label className="field">{en ? uiCopy.u_d469490f65 : uiCopy.u_d469490f65}<Input required type="url" value={url} maxLength={500} onChange={e => setUrl(e.target.value)}/></label><label className="field">{en ? uiCopy.u_a4652fdb57 : uiCopy.u_a4652fdb57}<Input required value={license} maxLength={300} onChange={e => setLicense(e.target.value)}/></label><p className="muted-note">{en ? uiCopy.u_f5f6695b19 : uiCopy.u_f5f6695b19}</p></>}
      <label className="evidence-row"><input type="checkbox" required checked={rights} onChange={e => setRights(e.target.checked)}/>{source === "original" ? (en ? uiCopy.u_1b10439b9d : uiCopy.u_1b10439b9d) : (en ? uiCopy.u_8bedce70c2 : uiCopy.u_8bedce70c2)}</label>
      <label className="evidence-row"><input type="checkbox" checked={consent} onChange={e => { setConsent(e.target.checked); if (!e.target.checked) { setLatitude(null); setLongitude(null); } }}/>{en ? uiCopy.u_f009e1648a : uiCopy.u_f009e1648a}</label>
      <Button type="button" variant="outline" disabled={!consent || locating} onClick={locate}><MapPin/>{locating ? t.loading : (en ? uiCopy.u_4dd67f9dd4 : uiCopy.u_4dd67f9dd4)}</Button>
      {locationCredit && <small className="text-muted-foreground">{en ? uiCopy.u_678e351f4c : uiCopy.u_678e351f4c} © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">{uiCopy.u_fa78a333f9}</a></small>}
      {consent && <div className="field-row"><label className="field">{en ? uiCopy.u_b9ec9d203c : uiCopy.u_b9ec9d203c}<Input type="number" step="any" min={-90} max={90} value={latitude ?? ""} onChange={e => setLatitude(e.target.value ? Number(e.target.value) : null)}/></label><label className="field">{en ? uiCopy.u_565ba07f34 : uiCopy.u_565ba07f34}<Input type="number" step="any" min={-180} max={180} value={longitude ?? ""} onChange={e => setLongitude(e.target.value ? Number(e.target.value) : null)}/></label></div>}
      <Button type="submit" disabled={!rights || (!path && !file)}><Send/>{save.isPending ? (en ? uiCopy.u_05a0307a9e : uiCopy.u_05a0307a9e) : (en ? uiCopy.u_f7dc07df12 : uiCopy.u_f7dc07df12)}</Button>
    </fieldset></form></div></div>;
}