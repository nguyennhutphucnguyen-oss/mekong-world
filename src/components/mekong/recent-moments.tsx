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

const recentQuery = queryOptions({ queryKey: ["gallery", 0, "", false], queryFn: () => getGallery({ data: { page: 0, mystery: false } }), staleTime: 30000 });

/** Latest approved public Beauty photos (the gallery query already excludes private, unchecked and duplicate media). */
export function RecentMoments({ country }: { country?: string | null }) {
  const { language } = useMekong(), en = language === "en";
  const { data } = useQuery(recentQuery);
  const track = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false), [held, setHeld] = useState(false);
  useEffect(() => { setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const seen = new Set<string>();
  const all = [...(data?.posts ?? [])].filter(p => p.media_type === "image" && p.media_path && !seen.has(p.media_path) && seen.add(p.media_path)).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const local = country ? all.filter(p => (p.gallery_country ?? p.forum_country) === country) : [];
  const posts = (local.length ? local : all).slice(0, 12);
  useEffect(() => {
    if (!playing || held || posts.length < 2) return;
    let frame = 0, last = performance.now();
    const step = (now: number) => {
      const el = track.current;
      if (el) {
        el.scrollLeft += (now - last) * 0.03;
        if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 1) el.scrollLeft = 0;
      }
      last = now; frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, held, posts.length]);
  if (!posts.length) return null;
  return <section className="recent-moments" aria-label={en ? "Recent moments" : "Khoảnh khắc mới"}>
    <div className="home-section-heading"><div><p className="section-eyebrow">{en ? "FROM THE COMMUNITY" : "TỪ CỘNG ĐỒNG"}</p><h2>{en ? "Recent moments" : "Khoảnh khắc mới"}</h2></div>
      <Button variant="ghost" size="icon" onClick={() => setPlaying(p => !p)} aria-label={playing ? (en ? "Pause moments" : "Tạm dừng") : (en ? "Play moments" : "Phát tiếp")}>{playing ? <Pause/> : <Play/>}</Button></div>
    <div ref={track} className="recent-moments-track" onPointerDown={() => setHeld(true)} onPointerUp={() => setHeld(false)} onPointerLeave={() => setHeld(false)} onPointerCancel={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      {posts.map(p => { const prov = readProvenance(p.photo_provenance), c = p.gallery_country ?? p.forum_country, label = prov?.locality || prov?.province || "";
        return <Link key={p.id} className="recent-moment" to="/gallery" search={{ photo: p.id }} aria-label={p.body || label || (en ? "Community photo" : "Ảnh cộng đồng")}>
          <MomentMedia postId={p.id} path={p.media_path} type="image" alt={p.body || label || "Community photo"}/>
          {(c || label) && <span className="recent-moment-place">{c && <CountryFlag code={c} language={language}/>}{label && <span>{label}</span>}</span>}
        </Link>; })}
    </div>
  </section>;
}
