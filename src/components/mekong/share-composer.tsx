import { PostPrivacyPill } from "./post-privacy-sheet";
import { useEffect, useLayoutEffect, useRef, useState, useId, type RefObject } from "react";
import { sc } from "@/lib/mekong/share-copy";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Smile, Link2, BarChart3, Send, X, Plus, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { getEditableSharePost, saveSharePost } from "@/lib/mekong/share.functions";
import { FEELINGS, firstUrl, readPoll, sharePostSchema, hasUnsavedShareDraft } from "@/lib/mekong/share";
import { checkinFields, NO_CHECKIN, type Checkin } from "@/lib/mekong/checkin";
import { FORUM_FILE_TYPES } from "@/lib/mekong/forum-validation";
import { readAttachments } from "@/lib/mekong/feedback-validation";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
import { useSecureUpload } from "./use-secure-upload";
import { ResharedCard, LinkCard } from "./share-parts";
import { Avatar } from "./avatar";
import { MemberIdentity } from "./identity-badge";
import { CheckinPicker } from "./checkin-picker";
import { useProfileExtras } from "./use-profile-extras";
import { useMekong } from "./context";

type Audience = "public" | "followers" | "only_me";
type InlineOptions = { inline?: boolean | undefined; textareaRef?: RefObject<HTMLTextAreaElement | null> | undefined; onPosted?: (() => void) | undefined; onCancel?: (() => void) | undefined; onDirtyChange?: ((dirty: boolean) => void) | undefined };
/** Home, Profile and Create share the same form and publication pipeline. */
export function ShareComposer({ edit, reshare, focus, ...options }: InlineOptions & { edit?: string | undefined; reshare?: string | undefined; focus?: "image" | "feeling" | "link" | undefined }) {
  const { user, language, t } = useMekong(), en = language === "en";
  const getEdit = useServerFn(getEditableSharePost);
  const initial = useQuery({ queryKey: ["private", "share-edit", edit], queryFn: () => getEdit({ data: edit ?? "" }), enabled: !!user && !!edit });
  if (!user) return <div className="page-width py-12"><p>{t.authNeeded}</p><Button asChild className="mt-4"><Link to="/welcome">{sc(en, "s_b6d4223e")}</Link></Button></div>;
  if (edit && initial.isPending) return <p className="page-width py-12" role="status">{sc(en, "s_5f02f05c")}</p>;
  return <ShareForm key={initial.data?.id ?? "new"} initial={initial.data ?? undefined} reshare={initial.data?.reshare_of ?? reshare} focus={focus} {...options}/>;
}
function ShareForm({ initial, reshare, focus, inline = false, textareaRef, onPosted, onCancel, onDirtyChange }: InlineOptions & { initial: Awaited<ReturnType<typeof getEditableSharePost>> | undefined; reshare: string | undefined; focus: "image" | "feeling" | "link" | undefined }) {
  const { user, language } = useMekong(), en = language === "en";
  const extras = useProfileExtras(), navigate = useNavigate(), client = useQueryClient();
  const me = useQuery({ queryKey: ["private", "composer-identity", user?.id], enabled: !!user, queryFn: async () => { if (!user) return null; const r = await supabase.from("profiles").select("username").eq("id", user.id).single(); return r.data; } });
  const secureUpload = useSecureUpload(), submit = useServerFn(saveSharePost), mediaId = useId();
  const localTextarea = useRef<HTMLTextAreaElement>(null), textarea = textareaRef ?? localTextarea, form = useRef<HTMLFormElement>(null);
  const oldPoll = readPoll(initial?.poll);
  const [body, setBody] = useState(initial?.body ?? ""), [feeling, setFeeling] = useState(initial?.feeling ?? "");
  const [link, setLink] = useState(initial?.link_url ?? ""), [showLink, setShowLink] = useState(focus === "link" || !!initial?.link_url);
  const [showFeelings, setShowFeelings] = useState(focus === "feeling"), [showLocation, setShowLocation] = useState(!!initial?.gallery_country);
  const provenance = initial?.photo_provenance && typeof initial.photo_provenance === "object" && !Array.isArray(initial.photo_provenance) ? initial.photo_provenance : {};
  const [checkin, setCheckin] = useState<Checkin>(initial?.gallery_country && initial.location_visibility !== "hidden" ? { level: "local", name: typeof provenance["locality"] === "string" ? provenance["locality"] : "", city: "", country: initial.gallery_country, placeId: initial.place_id } : NO_CHECKIN);
  const [pollOn, setPollOn] = useState(!!oldPoll), [options, setOptions] = useState<string[]>(oldPoll?.options ?? ["", ""]), [ends, setEnds] = useState(oldPoll?.ends_at ? oldPoll.ends_at.slice(0, 16) : "");
  const [audience, setAudience] = useState<Audience>((initial?.audience as Audience | undefined) ?? "public");
  const [media, setMedia] = useState(readAttachments(initial?.attachments)), [files, setFiles] = useState<File[]>([]), [previews, setPreviews] = useState<string[]>([]);
  useEffect(() => { const u = files.map(f => URL.createObjectURL(f)); setPreviews(u); return () => u.forEach(x => URL.revokeObjectURL(x)); }, [files]);
  useEffect(() => { if (focus === "image") document.getElementById(mediaId)?.click(); }, [focus, mediaId]);
  useLayoutEffect(() => { if (!inline || !textarea.current) return; textarea.current.style.height = "auto"; textarea.current.style.height = `${Math.min(textarea.current.scrollHeight, window.innerHeight * .4)}px`; }, [body, inline, textarea]);
  const dirty = hasUnsavedShareDraft({ body, feeling, link, files: files.length, media: media.length, options: pollOn ? options : [], audience, location: checkin.level !== "none" });
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => {
    if (!inline) return;
    const root = form.current, viewport = window.visualViewport, baselineHeight = window.innerHeight; if (!root || !viewport) return;
    const sync = () => { const rect = root.getBoundingClientRect(), keyboard = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop); root.style.setProperty("--composer-keyboard-bottom", `${keyboard}px`); root.style.setProperty("--composer-left", `${rect.left}px`); root.style.setProperty("--composer-width", `${rect.width}px`); root.classList.toggle("is-keyboard-open", baselineHeight - viewport.height > 100 && root.contains(document.activeElement) && rect.bottom > 0 && rect.top < viewport.height + viewport.offsetTop); };
    sync(); viewport.addEventListener("resize", sync); viewport.addEventListener("scroll", sync); window.addEventListener("scroll", sync, { passive: true }); root.addEventListener("focusin", sync); root.addEventListener("focusout", sync);
    return () => { viewport.removeEventListener("resize", sync); viewport.removeEventListener("scroll", sync); window.removeEventListener("scroll", sync); root.removeEventListener("focusin", sync); root.removeEventListener("focusout", sync); };
  }, [inline]);
  const save = useMutation({ mutationFn: async () => {
    if (!user) throw new Error("Sign in");
    const url = link.trim() || (showLink ? null : firstUrl(body)), location = checkinFields(checkin);
    const draft = { id: initial?.id ?? null, revision: initial?.revision ?? 0, body, language, feeling, link_url: url || null, reshare_of: reshare ?? null, poll: pollOn ? { options: options.map(o => o.trim()).filter(Boolean), ends_at: ends ? new Date(ends).toISOString() : null } : null, media: [...media, ...files.map(() => ({ path: "pending", type: "image" as const, caption: "" }))], audience, ...location };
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
    toast[r.status === "hidden" ? "error" : "success"](r.status === "published" ? sc(en, "s_a6156ea9") : r.reason);
    if (inline) { if (r.status !== "hidden") { setBody(""); setFiles([]); setMedia([]); onDirtyChange?.(false); onPosted?.(); } }
    else void navigate({ to: "/profile", search: { tab: "share" } });
  }, onError: e => toast.error(e.message) });
  const hasContent = !!(body.trim() || files.length || media.length || link.trim() || reshare || (pollOn && options.filter(o => o.trim()).length >= 2));
  return <div className={inline ? "home-share-wrap" : "page-width"}><form ref={form} className={`share-composer${inline ? " home-share-composer" : ""}`} onSubmit={e => { e.preventDefault(); if (hasContent) save.mutate(); }}><fieldset disabled={save.isPending} className="grid gap-4">
    <header className="share-composer-head"><Avatar name={me.data?.username} url={extras.data?.avatarUrl}/><div className="min-w-0"><h1>{inline ? <MemberIdentity name={me.data?.username ?? (en ? "Member" : "Thành viên")} userId={user?.id}/> : initial ? sc(en, "s_404b378e") : sc(en, "s_5a95a425")}</h1>{feeling && <small>{sc(en, "s_ed8c35a1")} {feeling} <Button variant="ghost" size="icon" type="button" aria-label={sc(en, "s_44498481")} onClick={() => setFeeling("")}><X size={14}/></Button></small>}{inline && <PostPrivacyPill audience={audience} onChange={setAudience}/>}</div>{inline && <Button type="button" variant="ghost" size="icon" className="share-compose-cancel" aria-label={en ? "Cancel post" : "Huỷ bài viết"} onClick={onCancel}><X size={18}/></Button>}</header>
    {!inline && <PostPrivacyPill audience={audience} onChange={setAudience}/>}
    <Textarea ref={textarea} autoFocus={!inline && !focus} rows={inline ? 3 : 5} maxLength={3000} value={body} onChange={e => setBody(e.target.value)} placeholder={sc(en, "s_ddea25c8")} aria-label={sc(en, "s_fd5f26eb")}/>
    {reshare && <ResharedCard id={reshare}/>}
    {(media.length > 0 || files.length > 0) && <div className="share-media-grid">{media.map((m, i) => <figure key={m.path}><span>{m.type === "video" ? "🎬" : "🖼️"}</span><Button size="icon" variant="ghost" type="button" aria-label={sc(en, "s_1063e38c")} onClick={() => setMedia(media.filter((_, n) => n !== i))}><X size={18}/></Button></figure>)}{files.map((f, i) => <figure key={`${f.name}-${i}`}>{f.type.startsWith("video") ? <video src={previews[i]} muted playsInline/> : <img src={previews[i]} alt=""/>}<Button size="icon" variant="ghost" type="button" aria-label={sc(en, "s_1063e38c")} onClick={() => setFiles(files.filter((_, n) => n !== i))}><X size={18}/></Button></figure>)}</div>}
    {showFeelings && <div className="share-feelings">{FEELINGS.map(f => <Button variant="ghost" key={f} type="button" aria-pressed={feeling === f} onClick={() => { setFeeling(f); setShowFeelings(false); }}>{f}</Button>)}</div>}
    {showLocation && <CheckinPicker value={checkin} onChange={setCheckin} auto={false}/>}
    {showLink && <Input type="url" inputMode="url" placeholder="https://" value={link} onChange={e => setLink(e.target.value)} aria-label={sc(en, "s_97e7c9a7")} maxLength={500}/>}
    {(link.trim() || firstUrl(body)) && <LinkCard url={link.trim() || firstUrl(body) || ""}/>}
    {pollOn && <div className="share-poll-editor grid gap-2">{options.map((o, i) => <div key={i} className="flex gap-2"><Input value={o} maxLength={80} onChange={e => setOptions(options.map((x, n) => n === i ? e.target.value : x))} placeholder={`${sc(en, "s_054b4f3e")} ${i + 1}`} aria-label={`${sc(en, "s_054b4f3e")} ${i + 1}`}/>{options.length > 2 && <Button type="button" variant="ghost" size="icon" aria-label={sc(en, "s_362626c4")} onClick={() => setOptions(options.filter((_, n) => n !== i))}><X/></Button>}</div>)}{options.length < 4 && <Button type="button" variant="outline" size="sm" onClick={() => setOptions([...options, ""])}><Plus/>{sc(en, "s_818008cb")}</Button>}<label className="field text-sm">{sc(en, "s_2db1da42")}<Input type="datetime-local" value={ends} onChange={e => setEnds(e.target.value)}/></label></div>}
    <div className="share-compose-controls"><div className="share-tools">
      <Button type="button" variant="ghost" className="share-tool" aria-label={en ? "Photos/videos" : "Ảnh/Video"} title={en ? "Photos/videos" : "Ảnh/Video"} onClick={() => document.getElementById(mediaId)?.click()}><ImagePlus size={22}/><span>{en ? "Photos/video" : "Ảnh/Video"}</span></Button>
      <input id={mediaId} className="sr-only" type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={e => { const next = Array.from(e.target.files ?? []); if (next.length + media.length + files.length > 8) { toast.error(sc(en, "s_dc9dcc0a")); return; } setFiles([...files, ...next]); e.target.value = ""; }}/>
      <Button type="button" variant="ghost" className="share-tool" aria-label={sc(en, "s_76fbabb8")} title={sc(en, "s_76fbabb8")} aria-pressed={showFeelings} onClick={() => setShowFeelings(v => !v)}><Smile size={22}/><span>{sc(en, "s_76fbabb8")}</span></Button>
      <Button type="button" variant="ghost" className="share-tool" aria-label="Check-in" title="Check-in" aria-pressed={showLocation} onClick={() => setShowLocation(v => !v)}><MapPin size={22}/><span>Check-in</span></Button>
      <Button type="button" variant="ghost" className="share-tool" aria-label="Link" title="Link" aria-pressed={showLink} onClick={() => setShowLink(v => !v)}><Link2 size={22}/><span>Link</span></Button>
      {!reshare && <Button type="button" variant="ghost" className="share-tool" aria-label={sc(en, "s_87dde47c")} title={sc(en, "s_87dde47c")} aria-pressed={pollOn} onClick={() => setPollOn(v => !v)}><BarChart3 size={22}/><span>{sc(en, "s_87dde47c")}</span></Button>}
    </div><Button type="submit" size="lg" className="share-publish-button" disabled={!hasContent}><Send size={18}/>{save.isPending ? sc(en, "s_65c1b7b7") : sc(en, "s_03d947a2")}</Button></div>
  </fieldset></form></div>;
}
