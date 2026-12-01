/** Debounced, abortable auto-translation with an in-memory cache; only the newest request may apply. */
export type TranslateResult = { text: string; detected: string };
export type Fetcher = (text: string, source: string, target: string, signal: AbortSignal) => Promise<TranslateResult>;
export const MAX_CHARS = 3000, MIN_CHARS = 2, DEBOUNCE_MS = 700;
export function createAutoTranslator(fetcher: Fetcher, on: { result: (r: TranslateResult, input: string) => void; busy: (b: boolean) => void; error: (m: string) => void }, opts: { debounce?: number; cacheSize?: number } = {}) {
  const cache = new Map<string, TranslateResult>(), size = opts.cacheSize ?? 100;
  let timer: ReturnType<typeof setTimeout> | null = null, ctrl: AbortController | null = null, seq = 0;
  const key = (t: string, s: string, g: string) => JSON.stringify([s, g, t]);
  function cancel() { if (timer) clearTimeout(timer); timer = null; ctrl?.abort(); ctrl = null; seq++; on.busy(false); }
  async function now(text: string, source: string, target: string) {
    cancel(); const t = text.slice(0, MAX_CHARS);
    if (t.trim().length < MIN_CHARS) return;
    const k = key(t, source, target), hit = cache.get(k);
    if (hit) { on.result(hit, t); return; }
    const mine = ++seq; ctrl = new AbortController(); on.busy(true);
    try { const r = await fetcher(t, source, target, ctrl.signal); if (mine !== seq) return; if (cache.size >= size) cache.delete(cache.keys().next().value!); cache.set(k, r); on.result(r, t); }
    catch (e) { if (mine === seq && !(e instanceof DOMException && e.name === "AbortError")) on.error(e instanceof Error ? e.message : "Translation unavailable"); }
    finally { if (mine === seq) on.busy(false); }
  }
  function schedule(text: string, source: string, target: string) { if (timer) clearTimeout(timer); timer = setTimeout(() => { timer = null; void now(text, source, target); }, opts.debounce ?? DEBOUNCE_MS); }
  return { schedule, now, cancel, clearCache: () => cache.clear(), cached: (t: string, s: string, g: string) => cache.get(key(t, s, g)) ?? null };
}
/** Swap: languages trade places and the translation becomes the new input. Not allowed while auto has no detection yet. */
export function swapState(s: { source: string; target: string; input: string; output: string; detected: string | null }) {
  const from = s.source === "auto" ? s.detected : s.source;
  if (!from) return null;
  return { source: s.target, target: from, input: s.output, output: s.input };
}
export const RECENT_KEY = "mekong-translate-recent";
export type RecentItem = { source: string; target: string; input: string; output: string; at: number };
export function pushRecent(list: RecentItem[], item: RecentItem) { return [item, ...list.filter(r => !(r.input === item.input && r.target === item.target))].slice(0, 20); }
