import { PostPrivacyPill } from "./post-privacy-sheet";
import { audienceSchema } from "@/lib/mekong/content-privacy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
import { EmojiTextarea as Textarea } from "./emoji-picker";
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
 const uiCopy = useUiCopy();

  const { user, ready, t } = useMekong();
  const fetchPost = useServerFn(getEditableForumPost);
  const q = useQuery({ queryKey: ["private", "forum-edit", user?.id, edit], enabled: !!user && !!edit, queryFn: () => fetchPost({ data: edit ?? "" }) });
  if (!ready || (user && edit && q.isPending)) return <div className="page-width py-16">{t.loading}</div>;
  if (!user) return <div className="page-width py-16"><h1 className="section-title">{uiCopy.u_b30da061d1}</h1><p className="my-5">{t.authNeeded}</p><Button asChild><Link to="/auth">{t.signIn}</Link></Button></div>;
  if (q.isError) return <p className="page-width py-16" role="alert">{q.error.message}</p>;
  return <ForumForm key={edit ?? "new"} initial={q.data} country={country}/>;
}
function ForumForm({ initial, country }: { initial: Post | undefined; country: string | undefined }) {
 const uiCopy = useUiCopy();

  const secureUpload = useSecureUpload();
  const [audience, setAudience] = useState(() => initial?.audience ? audienceSchema.parse(initial.audience) : "public" as const);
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
    const values = forumSchema.parse({ id: initial?.id ?? null, revision: initial?.revision ?? 0, country: code, body, language, audience, provenance: { source, rights_confirmed: rights, credit, source_url: url, license, province: countryName(code, "en"), locality }, media: proposed });
    for (const f of files) if (!FORUM_FILE_TYPES[f.type] || f.size > 20 * 1024 * 1024) throw new Error(en ? uiCopy.u_b79a5c60a3 : uiCopy.u_b79a5c60a3);
    const uploaded = [...media];
    for (const f of files) {
      const spec = FORUM_FILE_TYPES[f.type]; if (!spec) throw new Error(uiCopy.u_be5c441076);
      const path = `${user.id}/${crypto.randomUUID()}.${spec.extension}`;
      const r = await secureUpload("community-media", path, f, { contentType: f.type });
      if (r.error) { setMedia(uploaded); setFiles(files.slice(uploaded.length - media.length)); throw new Error(r.error.message); }
      uploaded.push({ path, type: spec.type, caption: "" });
    }
    setMedia(uploaded); setFiles([]);
    return submit({ data: { ...values, media: uploaded } });
  }, onSuccess: r => { setOutcome(r); refreshMomentQueries(client); }, onError: e => toast.error(e.message) });
  if (outcome) return <div className="page-width py-16"><CheckCircle2 className="text-primary mb-5"/><h1 className="section-title">{outcome.status === "published" ? t.published : outcome.status === "hidden" ? (en ? uiCopy.u_52af35a4b3 : uiCopy.u_52af35a4b3) : t.pending}</h1><p role="status" className="my-5">{outcome.reason}</p><div className="flex flex-wrap gap-3"><Button asChild><Link to="/world/$country" params={{ country: code }} search={outcome.status === "published" ? { post: outcome.id } : {}}><CountryFlag code={code} language={language}/> {countryName(code, language)}</Link></Button><Button asChild variant="outline"><Link to="/profile">{t.posts}</Link></Button></div></div>;
  return <div className="page-width"><div className="form-layout gallery-upload-layout"><Link to="/world" className="text-primary">{uiCopy.u_f58fbd319e}</Link><h1 className="section-title my-5">{initial ? (en ? uiCopy.u_f600161046 : uiCopy.u_f600161046) : (en ? uiCopy.u_911889e978 : uiCopy.u_911889e978)}</h1><form onSubmit={e => { e.preventDefault(); save.mutate(); }}><fieldset className="feedback-fields" disabled={save.isPending}><PostPrivacyPill audience={audience} onChange={setAudience}/>
    <div className="field-row"><label className="field">{en ? uiCopy.u_e74cd33649 : uiCopy.u_e74cd33649}<CountrySelect value={code} onChange={setCode} language={language} label={en?uiCopy.u_e74cd33649:uiCopy.u_e74cd33649} placeholder={en?uiCopy.u_3488cac67b:uiCopy.u_3488cac67b} required/></label><label className="field">{en ? uiCopy.u_b818b093dc : uiCopy.u_b818b093dc}<Input maxLength={120} value={locality} onChange={e => setLocality(e.target.value)}/></label></div>
    <label className="field">{en ? uiCopy.u_26b03a3a08 : uiCopy.u_26b03a3a08}<Textarea rows={2} maxLength={3000} value={body} onChange={e => setBody(e.target.value)}/></label>
    <div className="upload-zone"><Camera/><label htmlFor="forum-media">{en ? uiCopy.u_9e5a0d32ba : uiCopy.u_9e5a0d32ba}</label><input id="forum-media" className="sr-only" type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={e => { const next = Array.from(e.target.files ?? []); if (next.length + media.length + files.length > 8) { toast.error(en ? uiCopy.u_8e48a8a2c5 : uiCopy.u_8e48a8a2c5); return; } setFiles([...files, ...next]); }}/><small>{uiCopy.u_eef7454d66}</small></div>
    <div className="forum-upload-media">{media.map((a,i) => <figure key={a.path}>{initial ? <MomentMedia postId={initial.id} path={a.path} type={a.type} alt={a.caption} index={i}/> : <span>{en ? uiCopy.u_2877c6f526 : uiCopy.u_2877c6f526}</span>}<Input aria-label={en ? uiCopy.u_44fbb35edb : uiCopy.u_44fbb35edb} maxLength={300} value={a.caption} onChange={e => setMedia(media.map((m,n) => n === i ? { ...m, caption: e.target.value } : m))}/><Button type="button" variant="ghost" size="icon" aria-label={en ? uiCopy.u_e5e2c034b1 : uiCopy.u_e5e2c034b1} onClick={() => setMedia(media.filter((_,n) => n !== i))}><X/></Button></figure>)}{files.map((f,i) => <figure key={`${f.name}-${i}`}>{f.type.startsWith("video/") ? <video src={previews[i]} controls preload="metadata"/> : <img src={previews[i]} alt={f.name}/>}<Button type="button" variant="ghost" size="icon" aria-label={en ? uiCopy.u_d6ac21d75f : uiCopy.u_d6ac21d75f} onClick={() => setFiles(files.filter((_,n) => n !== i))}><X/></Button></figure>)}</div>
    <details className="simple-options"><summary>{en ? uiCopy.u_b4df62ef91 : uiCopy.u_b4df62ef91}</summary><div className="grid gap-4 pt-4"><div className="field"><span>{en ? uiCopy.u_6c98f24b8d : uiCopy.u_6c98f24b8d}</span><div className="flex flex-wrap gap-2">{(["original", "external"] as const).map(s => <Button key={s} type="button" variant={source === s ? "secondary" : "outline"} aria-pressed={source === s} disabled={p?.source === "external" && s === "original"} onClick={() => { setSource(s); setRights(false); }}>{s === "original" ? (en ? uiCopy.u_0674b23c2b : uiCopy.u_0674b23c2b) : (en ? uiCopy.u_923185b4e1 : uiCopy.u_923185b4e1)}</Button>)}</div></div>
    {source === "external" && <><label className="field">{en ? uiCopy.u_a30dcc82d5 : uiCopy.u_a30dcc82d5}<Input required maxLength={200} value={credit} onChange={e => setCredit(e.target.value)}/></label><label className="field">{en ? uiCopy.u_d469490f65 : uiCopy.u_d469490f65}<Input required type="url" maxLength={500} value={url} onChange={e => setUrl(e.target.value)}/></label><label className="field">{en ? uiCopy.u_a4652fdb57 : uiCopy.u_a4652fdb57}<Input required maxLength={300} value={license} onChange={e => setLicense(e.target.value)}/></label><p className="muted-note">{en ? uiCopy.u_5dea192463 : uiCopy.u_5dea192463}</p></>}
    </div></details><label className="evidence-row"><input type="checkbox" required checked={rights} onChange={e => setRights(e.target.checked)}/>{en ? uiCopy.u_2efb7be05d : uiCopy.u_2efb7be05d}</label>
    <Button type="submit" disabled={!rights || !code || (!body.trim() && !files.length && !media.length)}><Send/>{save.isPending ? (en ? uiCopy.u_05a0307a9e : uiCopy.u_05a0307a9e) : (en ? uiCopy.u_c8ddd7bf67 : uiCopy.u_c8ddd7bf67)}</Button>
  </fieldset></form></div></div>;
}