import { useState } from "react";
import { MemberIdentity } from "./identity-badge";
import { sc } from "@/lib/mekong/share-copy";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Repeat2, BarChart3 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { getPollResults, getSharedOriginal, votePoll } from "@/lib/mekong/share.functions";
import { linkHost, readPoll } from "@/lib/mekong/share";
import { relativeTime } from "@/lib/mekong/post-menu";
import { MomentMedia } from "./media";
import { useMekong } from "./context";

/** External links always confirm before leaving the app (Pi listing rule). */
export function LinkCard({ url }: { url: string }) {
  const { language } = useMekong(), en = language === "en";
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="share-link-card" onClick={() => setOpen(true)}>
      <ExternalLink size={18} aria-hidden="true" />
      <span className="min-w-0"><strong>{linkHost(url)}</strong><small className="truncate block">{url}</small></span>
    </button>
    <AlertDialog open={open} onOpenChange={setOpen}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{sc(en, "s_dd817fec")}</AlertDialogTitle>
        <AlertDialogDescription className="break-all">{sc(en, "s_1315f0fd")} {url}</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>{sc(en, "s_89302eb6")}</AlertDialogCancel><AlertDialogAction onClick={() => window.open(url, "_blank", "noopener,noreferrer")}>{sc(en, "s_a0bfb8e5")}</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </>;
}

/** The original is read with the viewer's own session, so its privacy always applies. */
export function ResharedCard({ id }: { id: string }) {
  const { language } = useMekong(), en = language === "en";
  const get = useServerFn(getSharedOriginal);
  const q = useQuery({ queryKey: ["member-shares", "original", id], queryFn: () => get({ data: id }), retry: false });
  if (q.isPending) return null;
  if (!q.data) return <div className="share-quote is-missing"><Repeat2 size={16} aria-hidden="true" />{sc(en, "s_60e7d174")}</div>;
  const o = q.data;
  return <div className="share-quote">
    <p className="share-quote-author"><Repeat2 size={14} aria-hidden="true" />{o.profiles?.handle ? <Link to="/u/$handle" params={{ handle: o.profiles.handle }}><MemberIdentity name={o.profiles.username} userId={o.user_id}/></Link> : <MemberIdentity name={o.profiles?.username} userId={o.user_id}/>} · <time dateTime={o.created_at}>{relativeTime(o.created_at, language)}</time></p>
    {o.body && <p className="line-clamp-3 whitespace-pre-wrap">{o.body}</p>}
    {o.media_path && <div className="share-quote-media"><MomentMedia postId={o.id} path={o.media_path} type={o.media_type} alt={o.body.slice(0, 80)} /></div>}
  </div>;
}

export function PollBlock({ postId, poll: raw }: { postId: string; poll: unknown }) {
  const { language, user, t } = useMekong(), en = language === "en";
  const poll = readPoll(raw);
  const get = useServerFn(getPollResults), vote = useServerFn(votePoll), client = useQueryClient();
  const q = useQuery({ queryKey: ["member-shares", "poll", postId, user?.id], queryFn: () => get({ data: postId }), enabled: !!poll });
  const m = useMutation({ mutationFn: (option: number) => vote({ data: { post_id: postId, option } }), onSuccess: () => client.invalidateQueries({ queryKey: ["member-shares", "poll", postId] }), onError: e => toast.error(e.message) });
  if (!poll) return null;
  const r = q.data, showResults = !!r?.counts;
  return <div className="share-poll" role="group" aria-label={sc(en, "s_87dde47c")}>
    {poll.options.map((o, i) => {
      const n = r?.counts?.[i] ?? 0, pct = r?.total ? Math.round((n / r.total) * 100) : 0;
      return showResults
        ? <div key={i} className={`share-poll-result ${r?.mine === i ? "is-mine" : ""}`}><span className="share-poll-bar" style={{ width: `${pct}%` }} /><span>{o}</span><strong>{pct}%</strong></div>
        : <Button key={i} type="button" variant="outline" className="share-poll-option" disabled={m.isPending || r?.ended} onClick={() => { if (!user) { toast(t.authNeeded); return; } m.mutate(i); }}>{o}</Button>;
    })}
    <small className="share-poll-meta"><BarChart3 size={13} aria-hidden="true" />{showResults ? `${r?.total ?? 0} ${sc(en, "s_dfa5be7e")}` : (sc(en, "s_f2351ed1"))}{poll.ends_at && ` · ${new Date(poll.ends_at) <= new Date() ? (sc(en, "s_0157fbb9")) : `${sc(en, "s_da22a183")} ${new Date(poll.ends_at).toLocaleString(en ? "en-GB" : "vi-VN", { dateStyle: "short", timeStyle: "short" })}`}`}</small>
  </div>;
}
