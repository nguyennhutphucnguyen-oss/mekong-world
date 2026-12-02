import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useForegroundActivity } from "@/components/mekong/use-screen-activity";
import { useBackgroundNotifications } from "@/components/mekong/use-background-notifications";

const mocks = vi.hoisted(() => ({ count: vi.fn(async () => 0), remove: vi.fn(async () => "ok"), disconnect: vi.fn(), on: vi.fn(), subscribe: vi.fn(), channel: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-query", () => ({ useQuery: vi.fn(), useQueryClient: () => ({ invalidateQueries: vi.fn() }) }));
vi.mock("@/lib/mekong/notifications.functions", () => ({ countUnreadNotifications: mocks.count }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { channel: mocks.channel, removeChannel: mocks.remove, getChannels: () => [], realtime: { disconnect: mocks.disconnect } } }));
beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers();
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  const channel = { on: mocks.on, subscribe: mocks.subscribe };
  mocks.channel.mockReturnValue(channel); mocks.on.mockReturnValue(channel); mocks.subscribe.mockReturnValue(channel);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
function hidden(value: boolean) { act(() => { Object.defineProperty(document, "hidden", { configurable: true, value }); document.dispatchEvent(new Event("visibilitychange")); }); }
describe("foreground background-work lifecycle", () => {
  it("shares one lifecycle listener set and removes it after the last consumer unmounts", () => {
    const add = vi.spyOn(document, "addEventListener"), remove = vi.spyOn(document, "removeEventListener");
    const first = renderHook(() => useForegroundActivity()), second = renderHook(() => useForegroundActivity());
    expect(add.mock.calls.filter(([name]) => name === "visibilitychange")).toHaveLength(1);
    hidden(true); expect(first.result.current).toBe(false); expect(second.result.current).toBe(false);
    first.unmount(); expect(remove.mock.calls.filter(([name]) => name === "visibilitychange")).toHaveLength(0);
    second.unmount(); expect(remove.mock.calls.filter(([name]) => name === "visibilitychange")).toHaveLength(1);
    add.mockRestore(); remove.mockRestore();
  });
  it("detaches the notification channel while hidden and reconnects once on returning", () => {
    const hook = renderHook(() => useBackgroundNotifications("fixture-user"));
    expect(mocks.channel).toHaveBeenCalledTimes(1);
    hidden(true); expect(mocks.remove).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(60000)); expect(mocks.channel).toHaveBeenCalledTimes(1);
    hidden(false); expect(mocks.channel).toHaveBeenCalledTimes(2);
    hook.unmount(); expect(mocks.remove).toHaveBeenCalledTimes(2);
    act(() => vi.advanceTimersByTime(60000)); expect(mocks.channel).toHaveBeenCalledTimes(2);
  });
  it("cancels pending notification debounce when the provider leaves", () => {
    const hook = renderHook(() => useBackgroundNotifications("fixture-user"));
    const listener = mocks.on.mock.calls[0]?.[2];
    if (typeof listener !== "function") throw new Error("Notification callback missing");
    act(() => listener()); expect(vi.getTimerCount()).toBe(1);
    hook.unmount(); expect(vi.getTimerCount()).toBe(0);
  });
  it("creates no notification channel without a session or while offline", () => {
    const empty = renderHook(() => useBackgroundNotifications(undefined)); empty.unmount();
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
    const offline = renderHook(() => useBackgroundNotifications("fixture-user"));
    expect(mocks.channel).not.toHaveBeenCalled(); offline.unmount();
  });
});