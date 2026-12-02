import { useEffect, useRef, useState, type PointerEvent, type MouseEvent } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { coverLabel, loadGlobalCovers, shuffledCovers, GLOBAL_COVER_INTERVAL, REDUCED_COVER_INTERVAL, GLOBAL_COVER_FADE, type GlobalCover } from "@/lib/mekong/global-covers";
import { CountryFlag } from "./country-flag";
import { ChevronRight, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function useGlobalCover(country: string | null, rotate = false) {
  const hydrated = useHydrated();
  const manifest = useQuery({ queryKey: ["global-cover-manifest"], queryFn: loadGlobalCovers, enabled: hydrated, staleTime: Infinity });
  const [order, setOrder] = useState<GlobalCover[]>([]), [index, setIndex] = useState(0);
  const [reduced, setReduced] = useState(false), [visible, setVisible] = useState(true), [touching, setTouching] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const start = useRef<number | null>(null);
  const startY = useRef(0), swiped = useRef(false);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReduced(motion.matches), syncVisible = () => { setVisible(!document.hidden); setTouching(false); start.current = null; };
    syncMotion(); syncVisible(); motion.addEventListener("change", syncMotion); document.addEventListener("visibilitychange", syncVisible);
    return () => { motion.removeEventListener("change", syncMotion); document.removeEventListener("visibilitychange", syncVisible); };
  }, []);
  useEffect(() => {
    if (!manifest.data) return;
    setOrder(rotate ? shuffledCovers(manifest.data, country) : manifest.data.filter(c => c.code === country?.toUpperCase()));
    setIndex(0); setFailed(null);
  }, [manifest.data, country, rotate]);
  useEffect(() => {
    if (!rotate || !visible || touching || order.length < 2) return;
    const timer = window.setTimeout(() => setIndex(i => (i + 1) % order.length), reduced ? REDUCED_COVER_INTERVAL : GLOBAL_COVER_INTERVAL);
    return () => window.clearTimeout(timer);
  }, [rotate, visible, touching, order.length, index, reduced]);
  useEffect(() => {
    if (!rotate || order.length < 2) return;
    const next = order[(index + 1) % order.length];
    if (!next) return;
    const image = new Image(); image.src = next.file;
    return () => { image.src = ""; };
  }, [order, index, rotate]);
  const cover = order[index] ?? null;
  function finish(event: PointerEvent<HTMLElement>) {
    if (start.current !== null && rotate) {
      const delta = event.clientX - start.current;
      if (Math.abs(delta) >= 40) swiped.current = true;
      if (Math.abs(delta) >= 40 && order.length) setIndex(i => (i + (delta < 0 ? 1 : -1) + order.length) % order.length);
    }
    start.current = null; setTouching(false);
  }
  return { cover, failed: !!manifest.isError || (!!cover && failed === cover.code), reduced,
    onError: () => { if (cover) setFailed(cover.code); },
    gestures: { onPointerDown: (event: PointerEvent<HTMLElement>) => { start.current = event.clientX; startY.current = event.clientY; swiped.current = false; setTouching(true); }, onPointerUp: finish,
      onPointerMove: (event: PointerEvent<HTMLElement>) => { if (start.current !== null && (Math.abs(event.clientX - start.current) > 10 || Math.abs(event.clientY - startY.current) > 10)) swiped.current = true; },
      onClickCapture: (event: MouseEvent<HTMLElement>) => { if (swiped.current) { event.preventDefault(); event.stopPropagation(); swiped.current = false; } },
      onPointerCancel: () => { start.current = null; setTouching(false); }, onPointerLeave: () => { start.current = null; setTouching(false); } },
  };
}

export function GlobalCoverLink({ cover, language }: { cover: GlobalCover; language: string }) {
  const country = language === "vi" ? cover.country_vi : cover.country_en;
  return <Link className="global-cover-photo-link" to="/world/$country" params={{ country: cover.code }} search={{}} draggable={false} aria-label={`${language === "vi" ? "Khám phá" : "Explore"} ${country}`}/>;
}

export function GlobalCoverImage({ cover, language, reduced = false, className, onError }: { cover: GlobalCover; language: string; reduced?: boolean; className: string; onError: () => void }) {
  const [shown, setShown] = useState<GlobalCover | null>(null), [previous, setPrevious] = useState<GlobalCover | null>(null);
  useEffect(() => {
    if (!previous) return;
    const timer = window.setTimeout(() => setPrevious(null), reduced ? 0 : GLOBAL_COVER_FADE);
    return () => window.clearTimeout(timer);
  }, [previous, reduced]);
  return <>
    {previous && !reduced && <img className={className} src={previous.file} alt="" aria-hidden="true" />}
    <img key={cover.code} className={`${className} global-cover-incoming${reduced ? " global-cover-still" : ""}`} src={cover.file} alt={coverLabel(cover, language)} width={1200} height={500} fetchPriority="high"
      onLoad={() => { if (shown?.code !== cover.code) { setPrevious(shown); setShown(cover); } }} onError={onError}/>
  </>;
}

export function GlobalCoverBadge({ cover, language }: { cover: GlobalCover; language: string }) {
  const country = language === "vi" ? cover.country_vi : cover.country_en;
  const label = coverLabel(cover, language);
  const author = cover.author || (language === "vi" ? "Chưa có tên tác giả" : "Author not supplied");
  return <div className="global-cover-badge" data-cover-country={cover.code}>
    <Link to="/world/$country" params={{ country: cover.code }} search={{}} className="global-cover-destination" title={`${country} · ${label}`}>
      <strong className="global-cover-country"><CountryFlag code={cover.code} language={language} size="sm"/><span className="global-cover-country-name">{country}</span></strong>
      <span className="global-cover-explore"><span className="global-cover-landmark">{language === "vi" ? "Khám phá" : "Explore"} {label}</span><ChevronRight size={12} aria-hidden="true"/></span>
    </Link>
    <a className="global-cover-attribution" href={cover.source} target="_blank" rel="noopener noreferrer" title={`© ${author} · ${cover.license}`}>© {author} · {cover.license}</a>
  </div>;
}

export function CountryCoverCredit({ cover, language }: { cover: GlobalCover; language: string }) {
  const title = language === "vi" ? "Nguồn ảnh" : "Photo credit";
  const author = cover.author || (language === "vi" ? "Chưa có tên tác giả" : "Author not supplied");
  return <Popover><PopoverTrigger asChild><Button variant="ghost" size="icon" className="country-cover-info" aria-label={title} title={title}><Info size={14}/></Button></PopoverTrigger>
    <PopoverContent align="end" className="w-64 text-xs"><a href={cover.source} target="_blank" rel="noopener noreferrer" className="underline">© {author} · {cover.license}</a></PopoverContent>
  </Popover>;
}