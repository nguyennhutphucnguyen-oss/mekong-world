import { MemberIdentity } from "./identity-badge";
import { Button } from "@/components/ui/button";
import { EmojiPicker } from "./emoji-picker";
import { EmojiGlyph } from "./emoji-text";
import { formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { Children, useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { clampPostAspect, knownPostAspect, rememberPostAspect } from "@/lib/mekong/post-media-layout";
import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { REACTIONS, emojiOf, reactionOf, reactionSummary, type ReactionId } from "@/lib/mekong/reactions";
import { useMekong } from "./context";
import type { Moment } from "@/lib/mekong/queries";

/** Like button: tap = heart (or remove), long-press 500ms / hover = reaction bar. */
export function ReactionButton({ current, pending, onReact }: { current: ReactionId | null; pending: boolean; onReact: (r: ReactionId) => void }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en";
  const [open, setOpen] = useState(false), timer = useRef<ReturnType<typeof setTimeout> | null>(null), long = useRef(false), hover = useRef<ReturnType<typeof setTimeout> | null>(null);
  const choose = (r: ReactionId) => { setOpen(false); if (navigator.vibrate) navigator.vibrate(10); onReact(r); };
  return <div className="reaction-wrap" onMouseEnter={() => { hover.current = setTimeout(() => setOpen(true), 400); }} onMouseLeave={() => { if (hover.current) clearTimeout(hover.current); setOpen(false); }}>
    <div hidden={!open} className="reaction-bar" role="menu" aria-label={en ? uiCopy.u_5d160d225d : uiCopy.u_5d160d225d}>
      {REACTIONS.map(r => <Button key={r.id} type="button" variant="ghost" size="icon" role="menuitem" aria-label={en ? r.en : r.vi} title={en ? r.en : r.vi} className={current === r.id ? "is-current" : undefined} onClick={() => choose(r.id)}><span className="emoji-glyph">{r.emoji}</span></Button>)}
      <EmojiPicker more onSelect={choose}/>
    </div>
    <Button type="button" variant="ghost" size="icon" className={`reaction-main ${current ? "is-on" : ""}`} disabled={pending} aria-label={current ? (en ? uiCopy.u_b85ed5500c : uiCopy.u_b85ed5500c) : (en ? uiCopy.u_433df64124 : uiCopy.u_433df64124)} aria-pressed={!!current}
      onPointerDown={() => { long.current = false; timer.current = setTimeout(() => { long.current = true; setOpen(true); }, 500); }}
      onPointerUp={() => { if (timer.current) clearTimeout(timer.current); }} onPointerLeave={() => { if (timer.current) clearTimeout(timer.current); }}
      onContextMenu={e => e.preventDefault()}
      onClick={() => { if (long.current) return; choose(current ?? "love"); }}>
      <Heart fill={current ? "currentColor" : "none"}/>
    </Button>
  </div>;
}

/** One adjacent count; the existing who-reacted sheet remains available. */
export function ReactionCount({ likes }: { likes: Moment["likes"] }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en";
  const s = reactionSummary(likes), [open, setOpen] = useState(false), [filter, setFilter] = useState<ReactionId | "all">("all");
  const rows = likes.filter(l => filter === "all" || reactionOf(l.reaction_emoji ?? l.reaction) === filter);
  return <>
    <Button type="button" variant="ghost" className="reaction-count" onClick={() => setOpen(true)} aria-label={en ? formatUi(uiCopy.u_fce083dac6, [s.total]) : formatUi(uiCopy.u_fce083dac6, [s.total])}>{s.total === 0 ? "0" : [...s.counts].map(([id, n]) => <span key={id}>{id !== "love" && <EmojiGlyph emoji={emojiOf(id)}/>} {n.toLocaleString(uiCopy.locale)}</span>)}</Button>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto">
      <SheetHeader><SheetTitle>{en ? uiCopy.u_5d160d225d : uiCopy.u_5d160d225d}</SheetTitle></SheetHeader>
      <div className="reaction-filters">
        <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>{en ? uiCopy.u_f7a578dcbd : uiCopy.u_f7a578dcbd} {s.total}</button>
        {[...s.counts.entries()].map(([id, n]) => <Button key={id} type="button" variant="ghost" aria-pressed={filter === id} onClick={() => setFilter(id)}><EmojiGlyph emoji={emojiOf(id)}/> {n}</Button>)}
      </div>
      <ReactorList ids={rows.map(r => r.user_id)} reactions={Object.fromEntries(likes.map(l => [l.user_id, l.reaction_emoji ?? l.reaction ?? "love"]))} />
    </SheetContent></Sheet>
  </>;
}
function ReactorList({ ids, reactions }: { ids: string[]; reactions: Record<string, string> }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong();
  const [people, setPeople] = useState<Record<string, { username: string; handle: string }>>({});
  useEffect(() => { let on = true; if (!ids.length) return;
    void import("@/integrations/supabase/client").then(async ({ supabase }) => { const r = await supabase.from("profiles").select("id, username, handle:public_handle").in("id", ids.slice(0, 200)); if (on && r.data) setPeople(Object.fromEntries(r.data.map(p => [p.id, p]))); });
    return () => { on = false; }; }, [ids.join(",")]);
  return <ul className="reactor-list">{ids.map(id => { const p = people[id]; return <li key={id}><span className="reactor-emoji"><EmojiGlyph emoji={emojiOf(reactions[id])}/></span>{p ? <Link to="/u/$handle" params={{ handle: p.handle }}><MemberIdentity name={p.username} userId={id}/> <small>@{p.handle}</small></Link> : <span>{language === "en" ? uiCopy.u_cd264c4a8f : uiCopy.u_cd264c4a8f}</span>}</li>; })}</ul>;
}

/** Clamped original media: stable carousel ratio, double-tap heart and existing video behavior. */
export function MediaFrame({ children, count, mediaKey = "", attachments, onDoubleTap }: { children: ReactNode; count: number; mediaKey?: string; attachments?: unknown; onDoubleTap?: () => void }) {
  const ref = useRef<HTMLDivElement>(null), [index, setIndex] = useState(0), [burst, setBurst] = useState(0), last = useRef(0);
  const [aspect, setAspect] = useState(() => knownPostAspect(mediaKey, attachments));
  function measure(target: EventTarget) {
    if (!(target instanceof HTMLImageElement || target instanceof HTMLVideoElement)) return;
    const slide = target.closest(".post-media-slide"); if (slide !== ref.current?.querySelector(".post-media-slide")) return;
    const ratio = clampPostAspect(target instanceof HTMLImageElement ? target.naturalWidth : target.videoWidth, target instanceof HTMLImageElement ? target.naturalHeight : target.videoHeight);
    setAspect(ratio); if (mediaKey) rememberPostAspect(mediaKey, ratio);
  }
  useEffect(() => {
    const el = ref.current; if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { el.querySelectorAll("video").forEach(v => { v.muted = true; v.playsInline = true; if (e?.isIntersecting && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) void v.play().catch(() => undefined); else v.pause(); }); }, { threshold: 0.6 });
    io.observe(el); return () => io.disconnect();
  }, []);
  const tap = () => { if (!onDoubleTap) return; const now = Date.now(); if (now - last.current < 300) { setBurst(b => b + 1); onDoubleTap(); } last.current = now; };
  return <div className="post-media" ref={ref} onClick={tap} onLoadCapture={e => measure(e.target)} onLoadedMetadataCapture={e => measure(e.target)} style={{ "--post-media-ratio": aspect } as CSSProperties}>
    <div className="post-media-track" onScroll={e => { const t = e.currentTarget; setIndex(Math.round(t.scrollLeft / Math.max(1, t.clientWidth))); }}>
      {Children.map(children, c => <div className="post-media-slide">{c}</div>)}
    </div>
    {count > 1 && <div className="post-media-dots" aria-hidden="true">{Array.from({ length: count }, (_, i) => <span key={i} className={i === index ? "on" : undefined} />)}</div>}
    {burst > 0 && <span key={burst} className="post-heart-burst" aria-hidden="true">❤️</span>}
  </div>;
}
