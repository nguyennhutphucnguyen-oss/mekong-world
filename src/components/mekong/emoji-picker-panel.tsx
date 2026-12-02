import { useEffect, useRef, useState } from "react";
import { countryName } from "@/lib/mekong/countries";
import { countryFlagSource } from "@/lib/mekong/country-flag-assets";
import { hasColourEmojiFont } from "@/lib/mekong/emoji-font";
import { emojiFlagCode, swipedEmojiCategory, emojiSearchKeywords } from "@/lib/mekong/emoji";

/** Loaded only after opening the shared picker. No spritesheets or remote requests. */
export default function EmojiPickerPanel({ en, onSelect }: { en: boolean; onSelect: (emoji: string) => void }) {
  const host = useRef<HTMLDivElement>(null), callback = useRef(onSelect);
  callback.current = onSelect;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true, observer: MutationObserver | undefined;
    const element = host.current;
    void Promise.all([import("emoji-mart"), import("@emoji-mart/data"), import("@emoji-mart/data/i18n/vi.json"), import("@/lib/mekong/emoji/vi-keywords.json"), import("@/lib/mekong/emoji")]).then(([{ Picker, SafeFlags, Data }, dataModule, vi, keywords, { normalizeEmojiKeyword }]) => {
      if (!active || !element) return;
      const data = (Data ?? structuredClone(dataModule.default)) as { categories: { id: string; emojis: string[] }[]; emojis: Record<string, { name: string; skins: { native: string }[]; keywords: string[]; version: number; search?: string }> };
      const annotations: Record<string, string[]> = keywords.default;
      for (const emoji of Object.values(data.emojis)) {
        const native = emoji.skins[0]?.native.replace(/\ufe0f/g, "");
        const words = native ? annotations[native] ?? [] : [];
        const code = native ? emojiFlagCode(native) : null;
        const names = code ? [countryName(code, "vi"), countryName(code, "en"), code] : [];
        emoji.keywords = emojiSearchKeywords([...emoji.keywords, emoji.name, ...words, ...names]);
        if (code) emoji.name = countryName(code, en ? "en" : "vi");
        // The app's colour font, not OS-native detection, supplies glyph support.
        emoji.version = 1;
        delete emoji.search;
      }
      const flags = data.categories.find(c => c.id === "flags");
      flags?.emojis.sort((a, b) => (data.emojis[a]?.name ?? a).localeCompare(data.emojis[b]?.name ?? b, en ? "en" : "vi"));
      // v5 uses `false || nativeDetection`; extend its exported allowlist to disable that pruning.
      for (const id of flags?.emojis ?? []) if (!SafeFlags.includes(id)) SafeFlags.push(id);
      const picker = new Picker({ data, locale: en ? "en" : "vi", ...(en ? {} : { i18n: { ...vi.default, categories: { ...vi.default.categories, frequent: "Gần đây" } } }), set: "native", noCountryFlags: false, autoFocus: false, emojiButtonSize: 44, emojiSize: 26, perLine: 7, dynamicWidth: true, skinTonePosition: "search", previewPosition: "none", theme: document.documentElement.classList.contains("dark") ? "dark" : "light", onEmojiSelect: (emoji: { native: string }) => callback.current(emoji.native) }) as unknown as HTMLElement;
      element.replaceChildren(picker);
      const style = document.createElement("style");
      style.textContent = `:host{width:100%;height:var(--emoji-picker-height);min-height:0;--font-family:var(--font-sans);--border-radius:8px;--shadow:none;--rgb-accent:var(--emoji-accent-rgb);--rgb-background:var(--emoji-background-rgb);--rgb-color:var(--emoji-foreground-rgb);--color-border:var(--border)}.category button,.skin-tone-button,em-emoji{font-family:var(--font-emoji)!important}.search input{font-size:16px!important}button{min-height:44px}.scroll{overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:var(--muted-foreground) transparent}.scroll::-webkit-scrollbar{width:6px}.scroll::-webkit-scrollbar-thumb{background:var(--muted-foreground);border:0;border-radius:4px}#nav{overflow-x:auto;scrollbar-width:none}#nav>div{min-width:396px}#nav button{min-width:44px;flex-shrink:0}.emoji-flag-fallback>span,.emoji-flag-fallback em-emoji{visibility:hidden}.emoji-flag-fallback{font-size:0!important;background-size:26px 20px;background-repeat:no-repeat;background-position:center}`;
      picker.shadowRoot?.appendChild(style);
      // Pointer selection must restore the editor synchronously without first blurring it.
      let touch: { x: number; y: number } | null = null;
      picker.addEventListener("pointerdown", (event: PointerEvent) => { const target = event.composedPath()[0]; if (!(target instanceof Element)) return; if (event.pointerType !== "mouse" && target.closest(".scroll")) touch = { x: event.clientX, y: event.clientY }; if (target.closest(".category button")) event.preventDefault(); });
      picker.addEventListener("pointerup", (event: PointerEvent) => { const start = touch; touch = null; if (!start) return; const tabs = Array.from(picker.shadowRoot?.querySelectorAll<HTMLButtonElement>("#nav button") ?? []), current = Math.max(0, tabs.findIndex(b => b.hasAttribute("aria-selected"))); const next = swipedEmojiCategory(current, tabs.length, event.clientX - start.x, event.clientY - start.y); if (next !== current) { event.preventDefault(); tabs[next]?.click(); } });
      picker.addEventListener("pointercancel", () => { touch = null; });
      let useFallback = true;
      const refresh = () => {
        const shadow = picker.shadowRoot; if (!shadow) return;
        const tab = shadow.querySelector<HTMLButtonElement>("#nav button[aria-selected]"), nav = shadow.querySelector<HTMLElement>("#nav");
        if (tab && nav) nav.scrollLeft = Math.max(0, tab.offsetLeft - nav.clientWidth / 2 + tab.clientWidth / 2);
        shadow.querySelectorAll<HTMLButtonElement>(".category button").forEach(button => { const code = emojiFlagCode(button.getAttribute("aria-label") ?? ""), url = code ? countryFlagSource(code) : null; if (url && useFallback) { button.classList.add("emoji-flag-fallback"); button.style.backgroundImage = `url("${url}")`; } else if (!useFallback && button.classList.contains("emoji-flag-fallback")) { button.classList.remove("emoji-flag-fallback"); button.style.removeProperty("background-image"); } });
      };
      observer = new MutationObserver(refresh); if (picker.shadowRoot) observer.observe(picker.shadowRoot, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-selected"] });
      refresh(); void hasColourEmojiFont().then(ok => { if (active) { useFallback = !ok; refresh(); } });
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; observer?.disconnect(); element?.replaceChildren(); };
  }, [en]);
  return <div ref={host} className="emoji-picker-host">{failed ? <p role="alert">{en ? "Emoji picker unavailable. Please reopen." : "Không mở được bảng emoji. Vui lòng mở lại."}</p> : <span role="status">{en ? "Loading emoji…" : "Đang tải emoji…"}</span>}</div>;
}