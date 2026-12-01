import { UI_COPY, translateUiValue } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Coffee, Hotel, Landmark, Pause, Play, UtensilsCrossed, BadgeCheck, ExternalLink, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { distanceKm } from "@/lib/mekong/global-places";
import { nextRotation, SHOWCASE_SLOTS, SLOT_CATEGORIES, SLOT_REFERENCE_KINDS, type ReferencePlace, type ShowcaseSlot } from "@/lib/mekong/knowledge";
import type { Place } from "@/lib/mekong/queries";
import { useMekong } from "./context";

type Item = { key: string; name: string; registered: boolean; verified: boolean; distance: number | null; rating: number | null; ratingCount: number; image: string | null; place?: Place; ref?: ReferencePlace };
const ICON = { restaurants: UtensilsCrossed, cafes: Coffee, hotels: Hotel, attractions: Landmark };
const TITLE: Record<ShowcaseSlot, [string, string]> = { restaurants: [UI_COPY.en.u_7051201b0d, UI_COPY.vi.u_7051201b0d], cafes: [UI_COPY.en.u_8287cfde9f, UI_COPY.vi.u_8287cfde9f], hotels: [UI_COPY.en.u_ea4ac0660d, UI_COPY.vi.u_ea4ac0660d], attractions: [UI_COPY.en.u_0e951a33e9, UI_COPY.vi.u_0e951a33e9] };

/** Candidates per slot: approved registered places within 10 km first, then clearly labelled reference places. Everything is prefetched. */
export function showcaseCandidates(slot: ShowcaseSlot, places: Place[], slugOf: (id: string | null) => string | undefined, refs: ReferencePlace[], point: { latitude: number; longitude: number } | null): Item[] {
  const dist = (lat: number | null, lon: number | null) => point && lat !== null && lon !== null ? distanceKm(point, { latitude: lat, longitude: lon }) : null;
  const reg = places.filter(p => !p.is_demo && SLOT_CATEGORIES[slot].includes(slugOf(p.category_id) ?? "")).map(p => ({ key: p.id, name: p.name, registered: true, verified: !!p.verified, distance: dist(p.latitude, p.longitude), rating: p.reliable_rating ?? null, ratingCount: p.reliable_rating_count ?? 0, image: p.cover_url, place: p })).filter(i => i.distance === null || i.distance <= 10);
  const ref = refs.filter(r => SLOT_REFERENCE_KINDS[slot].includes(r.kind)).map(r => ({ key: r.id, name: r.name, registered: false, verified: false, distance: r.distance_km ?? dist(r.latitude, r.longitude), rating: null, ratingCount: 0, image: null, ref: r })).filter(i => i.distance === null || i.distance <= 10);
  return [...reg, ...ref];
}

function Slot({ slot, items, paused }: { slot: ShowcaseSlot; items: Item[]; paused: boolean }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en";
  const [index, setIndex] = useState(0), queue = useRef<number[]>([]);
  useEffect(() => { setIndex(0); queue.current = []; }, [items.length]);
  useEffect(() => {
    if (paused || items.length < 2) return;
    let timer: ReturnType<typeof setTimeout>;
    // Random initial offset makes each slot change independently and asynchronously.
    const tick = (delay: number) => { timer = setTimeout(() => { setIndex(last => { const n = nextRotation(queue.current, items.length, last, Math.random); queue.current = n.queue; return n.index; }); tick(15000); }, delay); };
    tick(15000 * (0.5 + Math.random()));
    return () => clearTimeout(timer);
  }, [paused, items.length]);
  const item = items[index], Icon = ICON[slot];
  const body = item ? <>
    <div className="showcase-media">{item.image ? <img src={item.image} alt={item.name} loading="lazy" /> : <Icon aria-hidden="true" size={30} />}</div>
    <div className="showcase-text"><small className="showcase-label">{translateUiValue(TITLE[slot][en ? 0 : 1], uiCopy.locale)}</small><strong>{item.name}</strong>
      <span className="showcase-meta">{item.registered ? (item.verified ? <><BadgeCheck size={12} />{en ? uiCopy.u_4539d81ddd : uiCopy.u_4539d81ddd}</> : (en ? uiCopy.u_3108649ae3 : uiCopy.u_3108649ae3)) : <>{(en ? uiCopy.u_a0353dfd29 : uiCopy.u_a0353dfd29) + (item.key.startsWith("osm:") ? "OpenStreetMap (ODbL)" : "Wikidata")}<ExternalLink size={11} /></>}{item.distance !== null ? ` · ${item.distance.toFixed(1)} km` : ""}{item.rating !== null && item.ratingCount > 0 ? <> · <Star size={11} />{item.rating.toFixed(1)}</> : ""}</span></div>
  </> : <><div className="showcase-media"><Icon aria-hidden="true" size={30} /></div><div className="showcase-text"><small className="showcase-label">{translateUiValue(TITLE[slot][en ? 0 : 1], uiCopy.locale)}</small><strong>{en ? uiCopy.u_0b5d6d2ff0 : uiCopy.u_0b5d6d2ff0}</strong></div></>;
  return <li className="showcase-slot" aria-live={paused ? "polite" : "off"}>
    {item?.place ? <Link to="/places/$id" params={{ id: item.place.id }} className="showcase-card">{body}</Link> : item?.ref ? <a href={item.ref.source_url} target="_blank" rel="noopener noreferrer" className="showcase-card">{body}</a> : <div className="showcase-card is-empty">{body}</div>}
  </li>;
}

export function SmartShowcase({ places, slugOf, refs, point, loading }: { places: Place[]; slugOf: (id: string | null) => string | undefined; refs: ReferencePlace[]; point: { latitude: number; longitude: number } | null; loading: boolean }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en";
  const [playing, setPlaying] = useState(false), [interacting, setInteracting] = useState(false), [hidden, setHidden] = useState(false);
  useEffect(() => { setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); const v = () => setHidden(document.hidden); document.addEventListener("visibilitychange", v); return () => document.removeEventListener("visibilitychange", v); }, []);
  const paused = !playing || interacting || hidden;
  return <div className="smart-showcase" onPointerEnter={() => setInteracting(true)} onPointerLeave={() => setInteracting(false)} onFocus={() => setInteracting(true)} onBlur={() => setInteracting(false)} onTouchStart={() => setInteracting(true)} onTouchEnd={() => setTimeout(() => setInteracting(false), 4000)}>
    <ul className="showcase-grid" aria-busy={loading}>{SHOWCASE_SLOTS.map(s => <Slot key={s} slot={s} items={showcaseCandidates(s, places, slugOf, refs, point)} paused={paused} />)}</ul>
    <Button type="button" variant="ghost" size="sm" className="showcase-toggle" onClick={() => setPlaying(p => !p)}>{playing ? <Pause /> : <Play />}{playing ? (en ? uiCopy.u_64f2772088 : uiCopy.u_64f2772088) : (en ? uiCopy.u_ce6b1b0eef : uiCopy.u_ce6b1b0eef)}</Button>
  </div>;
}
