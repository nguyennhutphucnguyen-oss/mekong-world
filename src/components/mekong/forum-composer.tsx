import { CountryFlag } from "@/components/mekong/country-flag";
import { CountrySelect } from "@/components/mekong/country-select";
import { useSecureUpload } from "@/components/mekong/use-secure-upload";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Send, X, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { getEditableForumPost, saveForumPost } from "@/lib/mekong/forum.functions";
import { forumSchema, FORUM_FILE_TYPES } from "@/lib/mekong/forum-validation";
import { COUNTRY_CODES, countryName } from "@/lib/mekong/countries";
import { readAttachments } from "@/lib/mekong/feedback-validation";
import { readProvenance } from "@/lib/mekong/gallery-validation";
import { MomentMedia } from "./media";
import { useMekong } from "./context";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
type Post = Awaited<ReturnType<typeof getEditableForumPost>>;
export function ForumComposer({ country, edit }: { country?: string | undefined; edit?: string | undefined }) {
  const { user, ready, t } = useMekong();
  const fetchPost = useServerFn(getEditableForumPost);
  const q = useQuery({ queryKey: ["private", "forum-edit", user?.id, edit], enabled: !!user && !!edit, queryFn: () => fetchPost({ data: edit ?? "" }) });
  if (!ready || (user && edit && q.isPending)) return <div className="page-width py-16">{t.loading}</div>;
  if (!user) return <div className="page-width py-16"><h1 className="section-title">World Forum</h1><p className="my-5">{t.authNeeded}</p><Button asChild><Link to="/auth">{t.signIn}</Link></Button></div>;
  if (q.isError) return <p className="page-width py-16" role="alert">{q.error.message}</p>;
  return <ForumForm key={edit ?? "new"} initial={q.data} country={country}/>;
}
function ForumForm({ initial, country }: { initial: Post | undefined; country: string | undefined }) {
  const secureUpload = useSecureUpload();
  const { user, language, t } = useMekong(), en = language === "en";
  const p = readProvenance(initial?.photo_provenance);
  const [code, setCode] = useState(initial?.forum_country ?? country ?? "");
  const [body, setBody] = useState(initial?.body ?? ""), [locality, setLocality] = useState(p?.locality ?? "");
  const [source, setSource] = useState<"original" | "external">(p?.source ?? "original");
  const [credit, setCredit] = useState(p?.credit ?? ""), [url, setUrl] = useState(p?.source_url ?? ""), [license, setLicense] = useState(p?.license ?? "");
  const [rights, setRights] = useState(false), [files, setFiles] = useState<File[]>([]);
  const [media, setMedia] = useState(readAttachments(initial?.attachments));
  const [previews, setPreviews] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<{ id: string; status: string; reason: string } | null>(null);
  useEffect(() => { const urls = files.map(f => URL.createObjectURL(f)); setPreviews(urls); return () => urls.forEach(u => URL.revokeObjectURL(u)); }, [files]);
  const submit = useServerFn(saveForumPost), client = useQueryClient();
  const save = useMutation({ mutationFn: async () => {
    if (!user) throw new Error(t.authNeeded);
    const proposed = [...media, ...files.map(f => ({ path: "pending-upload", type: FORUM_FILE_TYPES[f.type]?.type ?? "image", caption: "" }))];
    const values = forumSchema.parse({ id: initial?.id ?? null, revision: initial?.revision ?? 0, country: code, body, language, provenance: { source, rights_confirmed: rights, credit, source_url: url, license, province: countryName(code, "en"), locality }, media: proposed });
    for (const f of files) if (!FORUM_FILE_TYPES[f.type] || f.size > 20 * 1024 * 1024) throw new Error(en ? "Use JPEG, PNG, WebP, MP4 or WebM up to 20 MB each" : "Dùng JPEG, PNG, WebP, MP4 hoặc WebM tối đa 20 MB mỗi tệp");
    const uploaded = [...media];
    for (const f of files) {
      const spec = FORUM_FILE_TYPES[f.type]; if (!spec) throw new Error("Unsupported media");
      const path = `${user.id}/${crypto.randomUUID()}.${spec.extension}`;
      const r = await secureUpload("community-media", path, f, { contentType: f.type });
      if (r.error) { setMedia(uploaded); setFiles(files.slice(uploaded.length - media.length)); throw new Error(r.error.message); }
      uploaded.push({ path, type: spec.type, caption: "" });
    }
    setMedia(uploaded); setFiles([]);
    return submit({ data: { ...values, media: uploaded } });
  }, onSuccess: r => { setOutcome(r); refreshMomentQueries(client); }, onError: e => toast.error(e.message) });
  if (outcome) return <div className="page-width py-16"><CheckCircle2 className="text-primary mb-5"/><h1 className="section-title">{outcome.status === "published" ? t.published : outcome.status === "hidden" ? (en ? "Not published" : "Chưa được đăng") : t.pending}</h1><p role="status" className="my-5">{outcome.reason}</p><div className="flex flex-wrap gap-3"><Button asChild><Link to="/world/$country" params={{ country: code }} search={outcome.status === "published" ? { post: outcome.id } : {}}><CountryFlag code={code} language={language}/> {countryName(code, language)}</Link></Button><Button asChild variant="outline"><Link to="/profile">{t.posts}</Link></Button></div></div>;
  return <div className="page-width"><div className="form-layout gallery-upload-layout"><Link to="/world" className="text-primary">← World Forum</Link><h1 className="section-title my-5">{initial ? (en ? "Edit your story" : "Sửa câu chuyện") : (en ? "A story from your world" : "Câu chuyện từ thế giới của bạn")}</h1><form onSubmit={e => { e.preventDefault(); save.mutate(); }}><fieldset className="feedback-fields" disabled={save.isPending}>
    <div className="field-row"><label className="field">{en ? "Country / territory" : "Quốc gia / vùng lãnh thổ"}<CountrySelect value={code} onChange={setCode} language={language} label={en?"Country / territory":"Quốc gia / vùng lãnh thổ"} placeholder={en?"Choose country":"Chọn quốc gia"} required/></label><label className="field">{en ? "Locality (optional)" : "Địa phương (không bắt buộc)"}<Input maxLength={120} value={locality} onChange={e => setLocality(e.target.value)}/></label></div>
    <label className="field">{en ? "Caption (optional)" : "Chú thích (tùy chọn)"}<Textarea rows={2} maxLength={3000} value={body} onChange={e => setBody(e.target.value)}/></label>
    <div className="upload-zone"><Camera/><label htmlFor="forum-media">{en ? "Add photos or videos" : "Thêm ảnh hoặc video"}</label><input id="forum-media" className="sr-only" type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={e => { const next = Array.from(e.target.files ?? []); if (next.length + media.length + files.length > 8) { toast.error(en ? "Up to 8 attachments" : "Tối đa 8 tệp"); return; } setFiles([...files, ...next]); }}/><small>JPEG · PNG · WebP · MP4 · WebM · 20 MB</small></div>
    <div className="forum-upload-media">{media.map((a,i) => <figure key={a.path}>{initial ? <MomentMedia postId={initial.id} path={a.path} type={a.type} alt={a.caption} index={i}/> : <span>{en ? "Uploaded media" : "Tệp đã tải lên"}</span>}<Input aria-label={en ? "Media caption" : "Chú thích tệp"} maxLength={300} value={a.caption} onChange={e => setMedia(media.map((m,n) => n === i ? { ...m, caption: e.target.value } : m))}/><Button type="button" variant="ghost" size="icon" aria-label={en ? "Remove attachment" : "Gỡ tệp"} onClick={() => setMedia(media.filter((_,n) => n !== i))}><X/></Button></figure>)}{files.map((f,i) => <figure key={`${f.name}-${i}`}>{f.type.startsWith("video/") ? <video src={previews[i]} controls preload="metadata"/> : <img src={previews[i]} alt={f.name}/>}<Button type="button" variant="ghost" size="icon" aria-label={en ? "Remove selected media" : "Gỡ tệp đã chọn"} onClick={() => setFiles(files.filter((_,n) => n !== i))}><X/></Button></figure>)}</div>
    <details className="simple-options"><summary>{en ? "Source & attribution (optional)" : "Nguồn & ghi công (tùy chọn)"}</summary><div className="grid gap-4 pt-4"><div className="field"><span>{en ? "Content source" : "Nguồn nội dung"}</span><div className="flex flex-wrap gap-2">{(["original", "external"] as const).map(s => <Button key={s} type="button" variant={source === s ? "secondary" : "outline"} aria-pressed={source === s} disabled={p?.source === "external" && s === "original"} onClick={() => { setSource(s); setRights(false); }}>{s === "original" ? (en ? "My original content" : "Nội dung của tôi") : (en ? "Legally sourced" : "Nguồn có quyền sử dụng")}</Button>)}</div></div>
    {source === "external" && <><label className="field">{en ? "Creator / attribution" : "Tác giả / ghi nguồn"}<Input required maxLength={200} value={credit} onChange={e => setCredit(e.target.value)}/></label><label className="field">{en ? "Original source URL" : "Liên kết nguồn gốc"}<Input required type="url" maxLength={500} value={url} onChange={e => setUrl(e.target.value)}/></label><label className="field">{en ? "License / permission" : "Giấy phép / sự cho phép"}<Input required maxLength={300} value={license} onChange={e => setLicense(e.target.value)}/></label><p className="muted-note">{en ? "Sourced posts earn no posting Points." : "Bài từ nguồn ngoài không nhận Điểm đăng bài."}</p></>}
    </div></details><label className="evidence-row"><input type="checkbox" required checked={rights} onChange={e => setRights(e.target.checked)}/>{en ? "I own this content or have legal permission to share it, including consent from identifiable people." : "Tôi sở hữu hoặc có quyền hợp pháp chia sẻ nội dung, gồm sự đồng ý của người có thể nhận diện."}</label>
    <Button type="submit" disabled={!rights || !code || (!body.trim() && !files.length && !media.length)}><Send/>{save.isPending ? (en ? "Checking safety…" : "Đang kiểm tra…") : (en ? "Submit story" : "Gửi câu chuyện")}</Button>
  </fieldset></form></div></div>;
}