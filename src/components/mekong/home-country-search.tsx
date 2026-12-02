import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COUNTRY_CODES, countryName, searchCountries } from "@/lib/mekong/countries";
import { CountryFlag } from "./country-flag";
import { useMekong } from "./context";
import { pageScrollDismisses } from "@/lib/mekong/country-search-dismissal";

/** Home search: focus opens all countries A–Z; typing filters (accent-insensitive, English names, ISO codes). */
export function HomeCountrySearch() {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en", navigate = useNavigate(), listId = useId();
  const [q, setQ] = useState(""), [open, setOpen] = useState(false), [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null), list = useRef<HTMLUListElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const close = useCallback(() => { setOpen(false); input.current?.blur(); }, []);
  const all = q.trim() ? searchCountries(q, language) : [...COUNTRY_CODES].sort((a, b) => countryName(a, language).localeCompare(countryName(b, language), language));
  useEffect(() => setActive(0), [q]);
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" }); }, [active]);
  useEffect(() => {
    if (!open) return;
    const origin = { x: window.scrollX, y: window.scrollY };
    const ancestors = new Map<Element, { x: number; y: number }>();
    for (let node = box.current?.parentElement; node; node = node.parentElement) ancestors.set(node, { x: node.scrollLeft, y: node.scrollTop });
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !box.current?.contains(event.target)) close(); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    const scroll = (event: Event) => {
      if (event.target instanceof Node && list.current?.contains(event.target)) return;
      const node = event.target;
      const baseline = node instanceof Element ? ancestors.get(node) : undefined;
      if (baseline && node instanceof Element && pageScrollDismisses(baseline, { x: node.scrollLeft, y: node.scrollTop })) close();
      else if (pageScrollDismisses(origin, { x: window.scrollX, y: window.scrollY })) close();
    };
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape); window.addEventListener("scroll", scroll, true);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); window.removeEventListener("scroll", scroll, true); };
  }, [open, close]);
  const go = (c: string) => { close(); void navigate({ to: "/world/$country", params: { country: c } }); };
  function submit() { const first = all[active] ?? all[0]; if (q.trim() && first) go(first); else setOpen(true); }
  return <div ref={box} className="home-country-search">
    <form className="home-search" role="search" onSubmit={e => { e.preventDefault(); submit(); }}>
      <Search className="text-primary" size={20} />
      <input ref={input} role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={open && all[active] ? `${listId}-${all[active]}` : undefined}
        aria-label={en ? uiCopy.u_ff35bacf4c : uiCopy.u_ff35bacf4c} placeholder={en ? uiCopy.u_19a9157fe0 : uiCopy.u_19a9157fe0} value={q} maxLength={60}
        onFocus={() => setOpen(true)} onChange={e => { setQ(e.target.value); setOpen(true); }}
        onKeyDown={e => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive(i => Math.min(i + 1, all.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive(i => Math.max(i - 1, 0)); }
          else if (e.key === "Escape") { close(); }
          else if (e.key === "Enter" && open && all[active]) { e.preventDefault(); go(all[active]); }
        }} />
      <Button size="icon" type="submit" aria-label={en ? uiCopy.u_3a8be067d0 : uiCopy.u_3a8be067d0}><ArrowRight /></Button>
    </form>
    {open && <ul ref={list} id={listId} role="listbox" aria-label={en ? uiCopy.u_7ec98dffd3 : uiCopy.u_7ec98dffd3} className="home-country-list">
      {all.length ? all.map((c, i) => <li key={c} id={`${listId}-${c}`} role="option" aria-selected={i === active} data-index={i}
        className={i === active ? "is-active" : undefined} onPointerDown={e => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => go(c)}>
        <CountryFlag code={c} language={language} /><span>{countryName(c, language)}</span></li>)
        : <li className="home-country-empty" role="presentation">{en ? uiCopy.u_ebad8af1a3 : uiCopy.u_ebad8af1a3}</li>}
    </ul>}
  </div>;
}
