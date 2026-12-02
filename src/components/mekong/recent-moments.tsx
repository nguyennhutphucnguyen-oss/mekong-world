import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getGallery } from "@/lib/mekong/gallery.functions";
import { readProvenance } from "@/lib/mekong/gallery-validation";
import { MomentMedia } from "./media";
import { CountryFlag } from "./country-flag";
import { useMekong } from "./context";
import { shortPlaceName } from "@/lib/mekong/place-label";

const recentQuery = queryOptions({ queryKey: ["gallery", 0, ""], queryFn: () => getGallery({ data: { page: 0 } }), staleTime: 30000 });

/** Latest approved public Beauty photos (the gallery query already excludes private, unchecked and duplicate media). */
export function RecentMoments({ country }: { country?: string | null }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en";
  const { data } = useQuery(recentQuery);
  const track = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(true), [held, setHeld] = useState(false), [visible, setVisible] = useState(true), [tabOn, setTabOn] = useState(true);
  const resume = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false); }, []);
  const seen = new Set<string>();
  const all = [...(data?.posts ?? [])].filter(p => p.media_type === "image" && p.media_path && !seen.has(p.media_path) && seen.add(p.media_path)).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const local = country ? all.filter(p => (p.gallery_country ?? p.forum_country) === country) : [];
  const posts = (local.length ? local : all).slice(0, 12);
  const loop = posts.length >= 2;
  useEffect(() => {
    const el = track.current; if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting)); io.observe(el);
    const vis = () => setTabOn(document.visibilityState === "visible"); document.addEventListener("visibilitychange", vis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, [posts.length]);
  useEffect(() => {
    if (!playing || held || !visible || !tabOn || !loop) return;
    const n = posts.length; let frame = 0, last = performance.now(), pos = track.current?.scrollLeft ?? 0;
    const step = (now: number) => {
      const el = track.current;
      if (el) {
        if (Math.abs(el.scrollLeft - pos) > 2) pos = el.scrollLeft; // user swiped
        pos += Math.min(now - last, 64) * 0.03;
        const first = el.children[0] as HTMLElement | undefined, twin = el.children[n] as HTMLElement | undefined;
        const half = first && twin ? twin.offsetLeft - first.offsetLeft : el.scrollWidth / 2;
        if (half > 0 && pos >= half) pos -= half;
        el.scrollLeft = pos;
      }
      last = now; frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, held, visible, tabOn, loop, posts.length]);
  const hold = () => { if (resume.current) clearTimeout(resume.current); setHeld(true); };
  const release = () => { if (resume.current) clearTimeout(resume.current); resume.current = setTimeout(() => setHeld(false), 3000); };
  useEffect(() => () => { if (resume.current) clearTimeout(resume.current); }, []);
  if (data && !posts.length) return <section className="recent-moments" aria-label={uiCopy.u_1729bfb6a8}><div className="home-section-heading"><div><p className="section-eyebrow">{uiCopy.u_0d9b7c0e50}</p><h2>{uiCopy.u_1729bfb6a8}</h2></div></div><p className="text-sm text-muted-foreground" role="status">{en ? "No public moments yet. Share the first one!" : "Chưa có khoảnh khắc công khai nào. Hãy chia sẻ khoảnh khắc đầu tiên!"}</p></section>;
  if (!posts.length) return null;
  return <section className="recent-moments" aria-label={en ? uiCopy.u_1729bfb6a8 : uiCopy.u_1729bfb6a8}>
    <div className="home-section-heading"><div><p className="section-eyebrow">{en ? uiCopy.u_0d9b7c0e50 : uiCopy.u_0d9b7c0e50}</p><h2>{en ? uiCopy.u_1729bfb6a8 : uiCopy.u_1729bfb6a8}</h2></div>
      <Button variant="ghost" size="icon" onClick={() => setPlaying(p => !p)} aria-label={playing ? (en ? uiCopy.u_b8d3bf3110 : uiCopy.u_b8d3bf3110) : (en ? uiCopy.u_32ef7e5bb4 : uiCopy.u_32ef7e5bb4)}>{playing ? <Pause/> : <Play/>}</Button></div>
    <div ref={track} className="recent-moments-track" onPointerDown={hold} onPointerUp={release} onPointerCancel={release} onMouseEnter={hold} onMouseLeave={release} onTouchStart={hold} onTouchEnd={release} onFocus={hold} onBlur={release}>
      {(loop ? [...posts, ...posts] : posts).map((p, i) => { const copy = i >= posts.length; const prov = readProvenance(p.photo_provenance), c = p.gallery_country ?? p.forum_country, label = shortPlaceName(prov?.locality, prov?.province);
        return <Link key={`${p.id}-${copy ? 1 : 0}`} tabIndex={copy ? -1 : undefined} aria-hidden={copy || undefined} className="recent-moment" to="/gallery" search={{ photo: p.id }} aria-label={p.body || label || (en ? uiCopy.u_c52b833437 : uiCopy.u_c52b833437)}>
          <MomentMedia postId={p.id} path={p.media_path} type="image" alt={p.body || label || uiCopy.u_c52b833437}/>
          {(c || label) && <span className="recent-moment-place">{c && <CountryFlag code={c} language={language} size="sm"/>}{label && <span>{label}</span>}</span>}
        </Link>; })}
    </div>
  </section>;
}
