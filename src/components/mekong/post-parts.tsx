import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Heart, MapPin, Navigation } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { REACTIONS, emojiOf, reactionSummary, type ReactionId } from "@/lib/mekong/reactions";
import { countryName } from "@/lib/mekong/countries";
import { CountryFlag } from "./country-flag";
import { useMekong } from "./context";
import type { Moment } from "@/lib/mekong/queries";

/** Like button: tap = heart (or remove), long-press 500ms / hover = reaction bar. */
export function ReactionButton({ current, pending, onReact }: { current: ReactionId | null; pending: boolean; onReact: (r: ReactionId) => void }) {
  const { language } = useMekong(), en = language === "en";
  const [open, setOpen] = useState(false), timer = useRef<ReturnType<typeof setTimeout> | null>(null), long = useRef(false), hover = useRef<ReturnType<typeof setTimeout> | null>(null);
  const choose = (r: ReactionId) => { setOpen(false); if (navigator.vibrate) navigator.vibrate(10); onReact(r); };
  return <div className="reaction-wrap" onMouseEnter={() => { hover.current = setTimeout(() => setOpen(true), 400); }} onMouseLeave={() => { if (hover.current) clearTimeout(hover.current); setOpen(false); }}>
    {open && <div className="reaction-bar" role="menu" aria-label={en ? "Reactions" : "Cảm xúc"}>
      {REACTIONS.map(r => <button key={r.id} type="button" role="menuitem" aria-label={en ? r.en : r.vi} title={en ? r.en : r.vi} className={current === r.id ? "is-current" : undefined} onClick={() => choose(r.id)}>{r.emoji}</button>)}
    </div>}
    <button type="button" className={`reaction-main ${current ? "is-on" : ""}`} disabled={pending} aria-label={current ? (en ? "Remove reaction" : "Bỏ cảm xúc") : (en ? "Love" : "Yêu thích")} aria-pressed={!!current}
      onPointerDown={() => { long.current = false; timer.current = setTimeout(() => { long.current = true; setOpen(true); }, 500); }}
      onPointerUp={() => { if (timer.current) clearTimeout(timer.current); }} onPointerLeave={() => { if (timer.current) clearTimeout(timer.current); }}
      onContextMenu={e => e.preventDefault()}
      onClick={() => { if (long.current) return; choose(current ?? "love"); }}>
      {current ? <span className="reaction-emoji">{emojiOf(current)}</span> : <Heart />}
    </button>
  </div>;
}

/** Top-3 emojis + total; opens who-reacted sheet filterable by emoji. */
export function ReactionSummary({ likes }: { likes: Moment["likes"] }) {
  const { language } = useMekong(), en = language === "en";
  const s = reactionSummary(likes), [open, setOpen] = useState(false), [filter, setFilter] = useState<ReactionId | "all">("all");
  if (!s.total) return null;
  const rows = likes.filter(l => filter === "all" || (l.reaction ?? "love") === filter);
  return <>
    <button type="button" className="reaction-summary" onClick={() => setOpen(true)} aria-label={en ? `${s.total} reactions` : `${s.total} cảm xúc`}>
      <span>{s.top.map(id => <i key={id}>{emojiOf(id)}</i>)}</span>{s.total.toLocaleString()}
    </button>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto">
      <SheetHeader><SheetTitle>{en ? "Reactions" : "Cảm xúc"}</SheetTitle></SheetHeader>
      <div className="reaction-filters">
        <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>{en ? "All" : "Tất cả"} {s.total}</button>
        {[...s.counts.entries()].map(([id, n]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{emojiOf(id)} {n}</button>)}
      </div>
      <ReactorList ids={rows.map(r => r.user_id)} reactions={Object.fromEntries(likes.map(l => [l.user_id, l.reaction ?? "love"]))} />
    </SheetContent></Sheet>
  </>;
}
function ReactorList({ ids, reactions }: { ids: string[]; reactions: Record<string, string> }) {
  const { language } = useMekong();
  const [people, setPeople] = useState<Record<string, { username: string; handle: string }>>({});
  useEffect(() => { let on = true; if (!ids.length) return;
    void import("@/integrations/supabase/client").then(async ({ supabase }) => { const r = await supabase.from("profiles").select("id, username, handle").in("id", ids.slice(0, 200)); if (on && r.data) setPeople(Object.fromEntries(r.data.map(p => [p.id, p]))); });
    return () => { on = false; }; }, [ids.join(",")]);
  return <ul className="reactor-list">{ids.map(id => { const p = people[id]; return <li key={id}><span className="reactor-emoji">{emojiOf(reactions[id])}</span>{p ? <Link to="/u/$handle" params={{ handle: p.handle }}><strong>{p.username}</strong> <small>@{p.handle}</small></Link> : <span>{language === "en" ? "Member" : "Thành viên"}</span>}</li>; })}</ul>;
}

/** 4:5 media frame: swipe carousel with dots, double-tap heart, muted autoplay for videos in view. */
export function MediaFrame({ children, count, onDoubleTap }: { children: ReactNode; count: number; onDoubleTap: () => void }) {
  const ref = useRef<HTMLDivElement>(null), [index, setIndex] = useState(0), [burst, setBurst] = useState(0), last = useRef(0);
  useEffect(() => {
    const el = ref.current; if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { el.querySelectorAll("video").forEach(v => { v.muted = true; v.playsInline = true; if (e?.isIntersecting && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) void v.play().catch(() => undefined); else v.pause(); }); }, { threshold: 0.6 });
    io.observe(el); return () => io.disconnect();
  }, []);
  const tap = () => { const now = Date.now(); if (now - last.current < 300) { setBurst(b => b + 1); onDoubleTap(); } last.current = now; };
  return <div className="post-media" ref={ref} onClick={tap}>
    <div className="post-media-track" onScroll={e => { const t = e.currentTarget; setIndex(Math.round(t.scrollLeft / Math.max(1, t.clientWidth))); }}>
      {Children.map(children, c => <div className="post-media-slide">{c}</div>)}
    </div>
    {count > 1 && <div className="post-media-dots" aria-hidden="true">{Array.from({ length: count }, (_, i) => <span key={i} className={i === index ? "on" : undefined} />)}</div>}
    {burst > 0 && <span key={burst} className="post-heart-burst" aria-hidden="true">❤️</span>}
  </div>;
}

/** Check-in chip: opens the app place or the country page; directions open the device maps app by name. */
export function CheckinChip({ moment, locality }: { moment: Moment; locality?: string | undefined }) {
  const { language } = useMekong(), en = language === "en";
  const country = moment.gallery_country ?? moment.forum_country;
  if (!country || moment.location_visibility === "hidden") return null;
  const label = [locality, countryName(country, language)].filter(Boolean).join(", ");
  const inner = <><MapPin size={14} /><CountryFlag code={country} language={language} /><span className="truncate">{label}</span></>;
  const query = encodeURIComponent([locality, countryName(country, "en")].filter(Boolean).join(", "));
  return <div className="post-checkin">
    {moment.place_id ? <Link to="/places/$id" params={{ id: moment.place_id }} className="post-checkin-chip">{inner}</Link> : <Link to="/world/$country" params={{ country }} className="post-checkin-chip">{inner}</Link>}
    {locality && <a className="post-directions" href={`https://www.google.com/maps/search/?api=1&query=${query}`} target="_blank" rel="noopener noreferrer"><Navigation size={14} />{en ? "Directions" : "Chỉ đường"}</a>}
  </div>;
}
