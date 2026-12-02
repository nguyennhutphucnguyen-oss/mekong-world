import { useEffect, useState } from "react";
import { sc } from "@/lib/mekong/share-copy";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Smile, Link2, BarChart3, Send, X, Plus, Globe2, Users, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getEditableSharePost, saveSharePost } from "@/lib/mekong/share.functions";
import { FEELINGS, firstUrl, readPoll, sharePostSchema } from "@/lib/mekong/share";
import { FORUM_FILE_TYPES } from "@/lib/mekong/forum-validation";
import { readAttachments } from "@/lib/mekong/feedback-validation";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
import { useSecureUpload } from "./use-secure-upload";
import { ResharedCard } from "./share-parts";
import { Avatar } from "./avatar";
import { useProfileExtras } from "./use-profile-extras";
import { useMekong } from "./context";

type Audience = "public" | "followers" | "only_me";
/** The single "Chia sẻ" composer used by Home, Profile and Create. */
export function ShareComposer({ edit, reshare, focus }: { edit?: string | undefined; reshare?: string | undefined; focus?: "image" | "feeling" | "link" | undefined }) {
  const { user, language, t } = useMekong(), en = language === "en";
  const getEdit = useServerFn(getEditableSharePost);
  const initial = useQuery({ queryKey: ["private", "share-edit", edit], queryFn: () => getEdit({ data: edit ?? "" }), enabled: !!user && !!edit });
  if (!user) return <div className="page-width py-12"><p>{t.authNeeded}</p><Button asChild className="mt-4"><Link to="/welcome">{sc(en, "s_b6d4223e")}</Link></Button></div>;
  if (edit && initial.isPending) return <p className="page-width py-12" role="status">{sc(en, "s_5f02f05c")}</p>;
  return <ShareForm key={initial.data?.id ?? "new"} initial={initial.data ?? undefined} reshare={initial.data?.reshare_of ?? reshare} focus={focus} />;
}
function ShareForm({ initial, reshare, focus }: { initial: Awaited<ReturnType<typeof getEditableSharePost>> | undefined; reshare: string | undefined; focus: "image" | "feeling" | "link" | undefined }) {
  const { user, language } = useMekong(), en = language === "en";
  const extras = useProfileExtras(), navigate = useNavigate(), client = useQueryClient();
  const secureUpload = useSecureUpload(), submit = useServerFn(saveSharePost);
  const oldPoll = readPoll(initial?.poll);
  const [body, setBody] = useState(initial?.body ?? ""), [feeling, setFeeling] = useState(initial?.feeling ?? "");
  const [link, setLink] = useState(initial?.link_url ?? ""), [showLink, setShowLink] = useState(focus === "link" || !!initial?.link_url);
  const [showFeelings, setShowFeelings] = useState(focus === "feeling");
  const [pollOn, setPollOn] = useState(!!oldPoll), [options, setOptions] = useState<string[]>(oldPoll?.options ?? ["", ""]), [ends, setEnds] = useState(oldPoll?.ends_at ? oldPoll.ends_at.slice(0, 16) : "");
  const [audience, setAudience] = useState<Audience>((initial?.audience as Audience | undefined) ?? "public");
  const [media, setMedia] = useState(readAttachments(initial?.attachments)), [files, setFiles] = useState<File[]>([]), [previews, setPreviews] = useState<string[]>([]);
  useEffect(() => { const u = files.map(f => URL.createObjectURL(f)); setPreviews(u); return () => u.forEach(x => URL.revokeObjectURL(x)); }, [files]);
  useEffect(() => { if (focus === "image") document.getElementById("share-media")?.click(); }, [focus]);
  const save = useMutation({ mutationFn: async () => {
    if (!user) throw new Error("Sign in");
    const url = link.trim() || (showLink ? null : firstUrl(body));
    const draft = { id: initial?.id ?? null, revision: initial?.revision ?? 0, body, language, feeling, link_url: url || null, reshare_of: reshare ?? null, poll: pollOn ? { options: options.map(o => o.trim()).filter(Boolean), ends_at: ends ? new Date(ends).toISOString() : null } : null, media: [...media, ...files.map(() => ({ path: "pending", type: "image" as const, caption: "" }))], audience };
    const parsed = sharePostSchema.safeParse(draft); if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid post");
    const uploaded = [...media];
    for (const f of files) {
      const spec = FORUM_FILE_TYPES[f.type]; if (!spec || f.size > 20 * 1024 * 1024) throw new Error(sc(en, "s_04986802"));
      const path = `${user.id}/${crypto.randomUUID()}.${spec.extension}`;
      const r = await secureUpload("community-media", path, f, { contentType: f.type }); if (r.error) throw new Error(r.error.message);
      uploaded.push({ path, type: spec.type, caption: "" });
    }
    return submit({ data: { ...parsed.data, media: uploaded } });
  }, onSuccess: r => {
    refreshMomentQueries(client, r.status === "published" ? r.id : undefined);
    toast[r.status === "hidden" ? "error" : "success"](r.status === "published" ? (sc(en, "s_a6156ea9")) : r.reason);
    void navigate({ to: "/profile", search: { tab: "share" } });
  }, onError: e => toast.error(e.message) });
  const aud: [Audience, string, typeof Globe2][] = [["public", sc(en, "s_3d067bed"), Globe2], ["followers", sc(en, "s_24c714cc"), Users], ["only_me", sc(en, "s_3c180cd6"), Lock]];
  return <div className="page-width"><form className="share-composer" onSubmit={e => { e.preventDefault(); save.mutate(); }}><fieldset disabled={save.isPending} className="grid gap-4">
    <header className="share-composer-head"><Avatar name={user?.user_metadata?.["name"] as string | undefined} url={extras.data?.avatarUrl} /><div><h1>{initial ? (sc(en, "s_404b378e")) : (sc(en, "s_5a95a425"))}</h1>{feeling && <small>{sc(en, "s_ed8c35a1")} {feeling} <button type="button" aria-label={sc(en, "s_44498481")} onClick={() => setFeeling("")}><X size={12} /></button></small>}</div></header>
    <div className="share-audience" role="radiogroup" aria-label={sc(en, "s_14c4f15a")}>{aud.map(([id, label, Icon]) => <button key={id} type="button" role="radio" aria-checked={audience === id} onClick={() => setAudience(id)}><Icon size={14} aria-hidden="true" />{label}</button>)}</div>
    <Textarea autoFocus={!focus} rows={5} maxLength={3000} value={body} onChange={e => setBody(e.target.value)} placeholder={sc(en, "s_ddea25c8")} aria-label={sc(en, "s_fd5f26eb")} />
    {reshare && <ResharedCard id={reshare} />}
    {(media.length > 0 || files.length > 0) && <div className="share-media-grid">{media.map((m, i) => <figure key={m.path}><span>{m.type === "video" ? "🎬" : "🖼️"}</span><button type="button" aria-label={sc(en, "s_1063e38c")} onClick={() => setMedia(media.filter((_, n) => n !== i))}><X size={14} /></button></figure>)}{files.map((f, i) => <figure key={`${f.name}-${i}`}>{f.type.startsWith("video") ? <video src={previews[i]} muted /> : <img src={previews[i]} alt="" />}<button type="button" aria-label={sc(en, "s_1063e38c")} onClick={() => setFiles(files.filter((_, n) => n !== i))}><X size={14} /></button></figure>)}</div>}
    {showFeelings && <div className="share-feelings">{FEELINGS.map(f => <button key={f} type="button" aria-pressed={feeling === f} onClick={() => { setFeeling(f); setShowFeelings(false); }}>{f}</button>)}</div>}
    {showLink && <Input type="url" inputMode="url" placeholder="https://" value={link} onChange={e => setLink(e.target.value)} aria-label={sc(en, "s_97e7c9a7")} maxLength={500} />}
    {pollOn && <div className="share-poll-editor grid gap-2">{options.map((o, i) => <div key={i} className="flex gap-2"><Input value={o} maxLength={80} onChange={e => setOptions(options.map((x, n) => n === i ? e.target.value : x))} placeholder={`${sc(en, "s_054b4f3e")} ${i + 1}`} aria-label={`${sc(en, "s_054b4f3e")} ${i + 1}`} />{options.length > 2 && <Button type="button" variant="ghost" size="icon" aria-label={sc(en, "s_362626c4")} onClick={() => setOptions(options.filter((_, n) => n !== i))}><X /></Button>}</div>)}
      {options.length < 4 && <Button type="button" variant="outline" size="sm" onClick={() => setOptions([...options, ""])}><Plus />{sc(en, "s_818008cb")}</Button>}
      <label className="field text-sm">{sc(en, "s_2db1da42")}<Input type="datetime-local" value={ends} onChange={e => setEnds(e.target.value)} /></label></div>}
    <div className="share-tools">
      <label htmlFor="share-media" className="share-tool"><ImagePlus aria-hidden="true" /><span>{sc(en, "s_abbb4e47")}</span></label>
      <input id="share-media" className="sr-only" type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={e => { const next = Array.from(e.target.files ?? []); if (next.length + media.length + files.length > 8) { toast.error(sc(en, "s_dc9dcc0a")); return; } setFiles([...files, ...next]); e.target.value = ""; }} />
      <button type="button" className="share-tool" aria-pressed={showFeelings} onClick={() => setShowFeelings(v => !v)}><Smile aria-hidden="true" /><span>{sc(en, "s_76fbabb8")}</span></button>
      <button type="button" className="share-tool" aria-pressed={showLink} onClick={() => setShowLink(v => !v)}><Link2 aria-hidden="true" /><span>{sc(en, "s_97e7c9a7")}</span></button>
      {!reshare && <button type="button" className="share-tool" aria-pressed={pollOn} onClick={() => setPollOn(v => !v)}><BarChart3 aria-hidden="true" /><span>{sc(en, "s_87dde47c")}</span></button>}
    </div>
    <Button type="submit" size="lg"><Send />{save.isPending ? (sc(en, "s_65c1b7b7")) : (sc(en, "s_03d947a2"))}</Button>
  </fieldset></form></div>;
}
