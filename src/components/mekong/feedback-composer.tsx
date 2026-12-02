import { PostPrivacyPill } from "./post-privacy-sheet";
import { audienceSchema } from "@/lib/mekong/content-privacy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useSecureUpload } from "@/components/mekong/use-secure-upload";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Star, Trash2, Send, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmojiTextarea as Textarea } from "./emoji-picker";
import { toast } from "sonner";
import { saveFeedback, getEditableFeedback, findFeedbackPlaces } from "@/lib/mekong/feedback.functions";
import { feedbackSchema, type FeedbackInput } from "@/lib/mekong/feedback-validation";
import { normalizedPlaceText } from "@/lib/mekong/place-validation";
import { discoveryQuery } from "@/lib/mekong/queries";
import { useMekong } from "./context";
import { PiSignInButton } from "./pi-signin";
import { MomentMedia } from "./media";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
type Editable = Awaited<ReturnType<typeof getEditableFeedback>>;
export function FeedbackComposer({ edit, place, name }: { edit?: string | undefined; place?: string | undefined; name?: string | undefined }) {
  const { user, t, ready } = useMekong();
  const get = useServerFn(getEditableFeedback);
  const query = useQuery({ queryKey: ["private", "edit-feedback", user?.id, edit], queryFn: () => get({ data: edit ?? "" }), enabled: !!edit && !!user });
  if (!ready || (edit && user && query.isPending)) return <div className="page-width py-16">{t.loading}</div>;
  if (!user) return <div className="page-width"><div className="auth-layout"><Camera className="mx-auto text-primary mb-5" /><h1>{t.review}</h1><p>{t.authNeeded}</p><PiSignInButton/></div></div>;
  if (query.isError) return <div className="page-width py-16" role="alert">{query.error.message}</div>;
  return <FeedbackForm key={`${user.id}:${edit ?? place ?? "new"}`} initial={query.data} place={place} name={name} />;
}
function FeedbackForm({ initial, place, name }: { initial: Editable | undefined; place: string | undefined; name: string | undefined }) {
 const uiCopy = useUiCopy();

  const secureUpload = useSecureUpload();
  const [audience, setAudience] = useState(() => initial?.audience ? audienceSchema.parse(initial.audience) : "public" as const);
  const { user, t, language } = useMekong();
  const en = language === "en", client = useQueryClient(), save = useServerFn(saveFeedback), get = useServerFn(getEditableFeedback);
  const discovery = useQuery(discoveryQuery);
  const [body, setBody] = useState(initial?.body ?? ""), [rating, setRating] = useState(initial?.rating ?? 0);
  const [placeId, setPlaceId] = useState(initial?.place_id ?? place ?? "");
  const [search, setSearch] = useState("");
  const [attachments, setAttachments] = useState<FeedbackInput["attachments"]>(initial?.attachments ?? []);
  const [files, setFiles] = useState<File[]>([]), [previews, setPreviews] = useState<string[]>([]);
  const [id, setId] = useState(initial?.id ?? null), [revision, setRevision] = useState(initial?.revision ?? 0);
  const [restored, setRestored] = useState(false), [saved, setSaved] = useState(false);
  const [error, setError] = useState(""), [outcome, setOutcome] = useState<{ status: string; reason: string } | null>(null);
  const savedSignature = useRef(initial ? JSON.stringify({ body: initial.body, rating: initial.rating ?? 0, audience: initial.audience ?? "public", placeId: initial.place_id ?? place ?? "", attachments: initial.attachments, files: [] }) : ""), stopped = useRef(false), submitting = useRef(false);
  const cacheKey = `mekong-feedback:${user?.id ?? ""}:${initial?.id ?? place ?? "new"}`;
  const signature = JSON.stringify({ body, rating, placeId, audience, attachments, files: files.map(f => [f.name, f.size, f.lastModified]) });
  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        if (!initial) {
          const raw = localStorage.getItem(cacheKey);
          const cached = raw ? feedbackSchema.safeParse(JSON.parse(raw)) : null;
          if (cached?.success) {
            const row = cached.data.id ? await get({ data: cached.data.id }) : null;
            if (row && !row.is_draft) { localStorage.removeItem(cacheKey); return; }
            if (active) {
              setAudience(row?.audience ? audienceSchema.parse(row.audience) : cached.data.audience ?? "public"); setBody(cached.data.body); setRating(cached.data.rating ?? 0); setPlaceId(cached.data.place_id ?? place ?? "");
              setAttachments(row?.attachments ?? cached.data.attachments);
              setId(row?.id ?? null); setRevision(row?.revision ?? 0);
            }
          }
        }
      } catch { /* Stale/deleted draft references never override the current review. */ }
      finally { if (active) setRestored(true); }
    }
    void restore(); return () => { active = false; };
  }, [cacheKey, get, initial, place]);
  useEffect(() => { const urls = files.map(f => URL.createObjectURL(f)); setPreviews(urls); return () => urls.forEach(u => URL.revokeObjectURL(u)); }, [files]);
  const find = useServerFn(findFeedbackPlaces);
  const matches = useQuery({ queryKey: ["feedback-place-matches", search.trim()], queryFn: () => find({ data: { name: search.trim(), address: "" } }), enabled: search.trim().length >= 2, staleTime: 30000 });
  const local = (discovery.data?.places ?? []).filter(p => !search.trim() || normalizedPlaceText(`${p.name} ${p.name_vi}`).includes(normalizedPlaceText(search)));
  const places = [...new Map([...(discovery.data?.places ?? []).filter(p => p.id === placeId), ...local, ...(matches.data ?? [])].map(p => [p.id, p])).values()];
  const mutation = useMutation({ mutationFn: async (draft: boolean) => {
    if (!user) throw new Error(t.authNeeded);
    setError("");
    if (!draft && (!placeId || !rating)) throw new Error(en ? uiCopy.u_4efb4c9e17 : uiCopy.u_4efb4c9e17);
    let uploaded = [...attachments];
    const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/webm": "webm" };
    for (let n = 0; n < files.length; n++) {
      const file = files[n]; if (!file) continue;
      const ext = extensions[file.type];
      if (!ext || file.size > 20 * 1024 * 1024) throw new Error(en ? uiCopy.u_a218fec221 : uiCopy.u_a218fec221);
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const result = await secureUpload("community-media", path, file, { contentType: file.type });
      if (result.error) throw new Error(result.error.message);
      uploaded = [...uploaded, { path, type: file.type.startsWith("video/") ? "video" : "image", caption: "" }];
      setAttachments(uploaded); setFiles(files.slice(n + 1));
    }
    const data: FeedbackInput = { id, revision, is_draft: draft, place_id: placeId || null, rating: rating || null, body, attachments: uploaded, language, audience };
    const result = await save({ data });
    setId(result.id); setRevision(result.revision);
    savedSignature.current = JSON.stringify({ body, rating, placeId, audience, attachments: uploaded, files: [] });
    if (draft) {
      try { localStorage.setItem(cacheKey, JSON.stringify({ ...data, id: result.id, revision: result.revision })); } catch {}
    } else { stopped.current = true; try { localStorage.removeItem(cacheKey); } catch {} }
    return result;
  }, onSuccess: result => {
    setSaved(true); refreshMomentQueries(client);
    if (result.status !== "draft") { setOutcome(result); toast(result.reason); }
  }, onError: e => { setError(e.message); stopped.current = false; submitting.current = false; } });
  useEffect(() => {
    if (!restored || stopped.current || submitting.current || mutation.isPending || signature === savedSignature.current) return;
    if (!body && !rating && !placeId && !attachments.length && !files.length) return;
    setSaved(false);
    try { localStorage.setItem(cacheKey, JSON.stringify({ id, revision, is_draft: true, place_id: placeId || null, rating: rating || null, body, attachments, language, audience })); } catch {}
    const timer = setTimeout(() => { if (!stopped.current && !submitting.current) mutation.mutate(true); }, 1200);
    return () => clearTimeout(timer);
  }, [restored, signature, mutation.isPending, cacheKey, id, revision, body, rating, placeId, attachments, files, language, audience, mutation.mutate]);
  if (outcome) return <div className="page-width"><div className="auth-layout"><CheckCircle2 className="mx-auto text-primary mb-5" /><h1>{outcome.status === "published" ? t.published : outcome.status === "hidden" ? (en ? uiCopy.u_52af35a4b3 : uiCopy.u_52af35a4b3) : t.pending}</h1><p>{outcome.reason}</p><Button asChild><Link to="/profile">{t.posts}</Link></Button></div></div>;
  if (!restored) return <div className="page-width py-12">{t.loading}</div>;
  return <div className="page-width"><div className="form-layout feedback-layout"><div className="page-heading"><p className="section-eyebrow">{uiCopy.u_5d156f94b4}</p><h1>{en ? uiCopy.u_e2f0cee9fa : uiCopy.u_e2f0cee9fa}</h1></div>
    <form className="form-panel" onSubmit={e => { e.preventDefault(); if (mutation.isPending) return; submitting.current = true; mutation.mutate(false); }}>
      <fieldset disabled={mutation.isPending} className="feedback-fields"><PostPrivacyPill audience={audience} onChange={setAudience}/>
        <div className="field"><label htmlFor="place-search">{en ? uiCopy.u_7001064d47 : uiCopy.u_7001064d47}</label><Input id="place-search" value={search} onChange={e => setSearch(e.target.value)} placeholder={en ? uiCopy.u_b9cc85579c : uiCopy.u_b9cc85579c} maxLength={120} />
          <select id="place-match" aria-label={en ? uiCopy.u_9433146e77 : uiCopy.u_9433146e77} className="field-select" value={placeId} onChange={e => setPlaceId(e.target.value)} required><option value="">{en ? uiCopy.u_9433146e77 : uiCopy.u_9433146e77}</option>{placeId && !places.some(p => p.id === placeId) && <option value={placeId}>{name || initial?.business_name || (en ? uiCopy.u_04ef809a4c : uiCopy.u_04ef809a4c)}</option>}{places.map(p => <option key={p.id} value={p.id}>{p.name} · {p.city || p.address}</option>)}</select>
        </div>
        <div className="field"><label>{en ? uiCopy.u_d0170783fe : uiCopy.u_d0170783fe}</label><div className="rating-control" role="group" aria-label={en ? uiCopy.u_d0170783fe : uiCopy.u_d0170783fe}>{[1, 2, 3, 4, 5].map(n => <Button key={n} type="button" variant="ghost" size="icon" className={n <= rating ? "filled" : ""} aria-label={`${n} ${en ? "stars" : "sao"}`} aria-pressed={rating === n} onClick={() => setRating(n)}><Star /></Button>)}</div></div>
        <div className="field"><label htmlFor="body">{en ? uiCopy.u_6d686ad7b4 : uiCopy.u_6d686ad7b4}</label><Textarea id="body" value={body} onChange={e => setBody(e.target.value)} maxLength={3000} rows={3} /></div>
        <div className="feedback-section-heading"><h2>{en ? uiCopy.u_68ebb7da22 : uiCopy.u_68ebb7da22}</h2><span>{attachments.length + files.length}/8</span></div>
        <div className="upload-zone"><Camera /><label htmlFor="media">{en ? uiCopy.u_9e5a0d32ba : uiCopy.u_9e5a0d32ba}</label><input id="media" type="file" className="sr-only" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={e => { const next = Array.from(e.target.files ?? []); if (next.length + attachments.length + files.length > 8) { toast.error(en ? uiCopy.u_8e48a8a2c5 : uiCopy.u_8e48a8a2c5); return; } setFiles([...files, ...next]); e.target.value = ""; }} /></div>
        <div className="feedback-media-grid">{attachments.map((a, n) => <div key={a.path}><MomentMedia postId={id ?? ""} path={a.path} type={a.type} alt={a.caption} attachmentPath={a.path} /><Button type="button" variant="ghost" size="icon" aria-label={en ? uiCopy.u_1ba6fb8722 : uiCopy.u_1ba6fb8722} onClick={() => setAttachments(attachments.filter((_, i) => i !== n))}><Trash2 /></Button></div>)}{files.map((f, n) => <div key={`${f.name}-${n}`}>{f.type.startsWith("video/") ? <video src={previews[n]} controls /> : <img src={previews[n]} alt={f.name} />}<Button type="button" variant="ghost" size="icon" aria-label={en ? uiCopy.u_1ba6fb8722 : uiCopy.u_1ba6fb8722} onClick={() => setFiles(files.filter((_, i) => i !== n))}><Trash2 /></Button></div>)}</div>
      </fieldset>
      {error && <p role="alert" className="form-errors mt-3">{error}</p>}
      <div className="feedback-submit-row"><span className="text-sm text-muted-foreground" role="status">{saved ? (en ? uiCopy.u_1c6221074b : uiCopy.u_1c6221074b) : mutation.isPending ? (en ? uiCopy.u_b98712c006 : uiCopy.u_b98712c006) : ""}</span><Button disabled={mutation.isPending || !placeId || !rating}><Send />{submitting.current && mutation.isPending ? (en ? uiCopy.u_05a0307a9e : uiCopy.u_05a0307a9e) : (en ? uiCopy.u_5e6e8ac626 : uiCopy.u_5e6e8ac626)}</Button></div>
    </form></div></div>;
}
