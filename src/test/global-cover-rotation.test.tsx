import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGlobalCover } from "@/components/mekong/global-cover";
const mocks = vi.hoisted(() => ({ covers: [
  { code: "VN", file: "/covers/vn.webp" }, { code: "CZ", file: "/covers/cz.webp" },
] }));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: mocks.covers, isError: false }) }));
vi.mock("@tanstack/react-router", () => ({ useHydrated: () => true, Link: () => null }));
let current: ReturnType<typeof useGlobalCover> | null = null;
function Harness() { current = useGlobalCover("VN", true); return null; }
describe("global cover timing and interaction", () => {
  let root: Root, container: HTMLDivElement;
  beforeEach(async () => {
    vi.useFakeTimers(); vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    container = document.createElement("div"); root = createRoot(container);
    await act(async () => { root.render(<Harness/>); });
  });
  afterEach(async () => { await act(async () => root.unmount()); current = null; vi.useRealTimers(); vi.unstubAllGlobals(); });
  it("changes after five seconds and wraps only after the full pool", async () => {
    expect(current?.cover?.code).toBe("VN");
    await act(async () => { vi.advanceTimersByTime(4999); }); expect(current?.cover?.code).toBe("VN");
    await act(async () => { vi.advanceTimersByTime(1); }); expect(current?.cover?.code).toBe("CZ");
    await act(async () => { vi.advanceTimersByTime(5000); }); expect(current?.cover?.code).toBe("VN");
  });
  it("pauses while the tab is hidden and resumes when visible", async () => {
    await act(async () => { Object.defineProperty(document, "hidden", { configurable: true, value: true }); document.dispatchEvent(new Event("visibilitychange")); });
    await act(async () => { vi.advanceTimersByTime(20000); }); expect(current?.cover?.code).toBe("VN");
    await act(async () => { Object.defineProperty(document, "hidden", { configurable: true, value: false }); document.dispatchEvent(new Event("visibilitychange")); });
    await act(async () => { vi.advanceTimersByTime(5000); }); expect(current?.cover?.code).toBe("CZ");
  });
  it("pauses while touching and swipes forward and backward", async () => {
    if (!current) throw new Error("Hook missing");
    const down = { clientX: 200, clientY: 30, pointerType: "touch" } as Parameters<typeof current.gestures.onPointerDown>[0];
    await act(async () => { current?.gestures.onPointerDown(down); });
    await act(async () => { vi.advanceTimersByTime(10000); }); expect(current?.cover?.code).toBe("VN");
    await act(async () => { current?.gestures.onPointerUp({ ...down, clientX: 100 }); }); expect(current?.cover?.code).toBe("CZ");
    await act(async () => { current?.gestures.onPointerDown({ ...down, clientX: 100 }); });
    await act(async () => { current?.gestures.onPointerUp(down); }); expect(current?.cover?.code).toBe("VN");
  });
  it("suppresses photo navigation after a swipe", async () => {
    if (!current) throw new Error("Hook missing");
    const down = { clientX: 200, clientY: 30, pointerType: "touch" } as Parameters<typeof current.gestures.onPointerDown>[0];
    await act(async () => { current?.gestures.onPointerDown(down); });
    await act(async () => { current?.gestures.onPointerUp({ ...down, clientX: 100 }); });
    const preventDefault = vi.fn(), stopPropagation = vi.fn();
    current?.gestures.onClickCapture({ preventDefault, stopPropagation } as unknown as Parameters<typeof current.gestures.onClickCapture>[0]);
    expect(preventDefault).toHaveBeenCalledOnce(); expect(stopPropagation).toHaveBeenCalledOnce();
  });
  it.each(["mouse", "touch", "pen"])("keeps short %s taps navigable and locks the visible country for 300ms after release", async pointerType => {
    if (!current) throw new Error("Hook missing");
    const down = { clientX: 200, clientY: 30, pointerType } as Parameters<typeof current.gestures.onPointerDown>[0];
    await act(async () => { vi.advanceTimersByTime(4990); current?.gestures.onPointerDown(down); });
    await act(async () => { current?.gestures.onPointerMove({...down,clientX:215}); vi.advanceTimersByTime(1000); current?.gestures.onPointerUp({...down,clientX:215}); });
    expect(current?.cover?.code).toBe("VN");
    const preventDefault=vi.fn(),stopPropagation=vi.fn();current?.gestures.onClickCapture({preventDefault,stopPropagation} as unknown as Parameters<typeof current.gestures.onClickCapture>[0]);
    expect(preventDefault).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(299); }); expect(current?.cover?.code).toBe("VN");
    await act(async () => { vi.advanceTimersByTime(1); }); expect(current?.cover?.code).toBe("VN");
    await act(async () => { vi.advanceTimersByTime(5000); }); expect(current?.cover?.code).toBe("CZ");
  });
});