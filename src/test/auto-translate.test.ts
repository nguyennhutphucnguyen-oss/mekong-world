import { describe, it, expect, vi } from "vitest";
import { createAutoTranslator, swapState, pushRecent } from "@/lib/mekong/auto-translate";
const tick = () => new Promise(r => setTimeout(r, 0));
describe("auto translate", () => {
  it("debounces and applies only the last request", async () => {
    vi.useFakeTimers(); const results: string[] = [], aborted: string[] = [];
    const fetcher = vi.fn((t: string, _s: string, _g: string, signal: AbortSignal) => new Promise<{ text: string; detected: string }>(res => { signal.addEventListener("abort", () => aborted.push(t)); setTimeout(() => res({ text: t.toUpperCase(), detected: "en" }), 500); }));
    const e = createAutoTranslator(fetcher, { result: r => results.push(r.text), busy: () => {}, error: () => {} });
    e.schedule("he", "auto", "vi"); e.schedule("hel", "auto", "vi"); vi.advanceTimersByTime(700);
    expect(fetcher).toHaveBeenCalledTimes(1);
    void e.now("hello", "auto", "vi"); expect(aborted).toEqual(["hel"]);
    await vi.advanceTimersByTimeAsync(600); expect(results).toEqual(["HELLO"]); vi.useRealTimers();
  });
  it("serves repeated text from cache without another request", async () => {
    const fetcher = vi.fn(async (t: string) => ({ text: `x${t}`, detected: "" })), out: string[] = [];
    const e = createAutoTranslator(fetcher, { result: r => out.push(r.text), busy: () => {}, error: () => {} });
    await e.now("chào", "vi", "en"); await e.now("chào", "vi", "en"); await tick();
    expect(fetcher).toHaveBeenCalledTimes(1); expect(out).toEqual(["xchào", "xchào"]);
  });
  it("ignores text shorter than 2 characters", async () => { const f = vi.fn(); const e = createAutoTranslator(f, { result: () => {}, busy: () => {}, error: () => {} }); await e.now("a", "vi", "en"); expect(f).not.toHaveBeenCalled(); });
  it("swaps languages and moves the translation into the input", () => {
    expect(swapState({ source: "vi", target: "en", input: "xin chào", output: "hello", detected: null })).toEqual({ source: "en", target: "vi", input: "hello", output: "xin chào" });
    expect(swapState({ source: "auto", target: "en", input: "x", output: "y", detected: null })).toBeNull();
    expect(swapState({ source: "auto", target: "en", input: "bonjour", output: "hello", detected: "fr" })?.target).toBe("fr");
  });
  it("keeps the 20 most recent translations", () => { let l: ReturnType<typeof pushRecent> = []; for (let i = 0; i < 25; i++) l = pushRecent(l, { source: "vi", target: "en", input: `t${i}`, output: "", at: i }); expect(l).toHaveLength(20); expect(l[0]!.input).toBe("t24"); });
});
