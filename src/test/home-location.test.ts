import { afterEach, describe, expect, it, vi } from "vitest";
import { homeFallbackCountry, shouldRequestHomeLocation, startHomeLocation, HOME_LOCATION_PERMISSION } from "@/lib/mekong/home-location";
describe("Home location permission", () => {
  afterEach(() => { localStorage.removeItem(HOME_LOCATION_PERMISSION); vi.unstubAllGlobals(); });
  it("automatically refreshes already granted GPS on every visit", () => expect(shouldRequestHomeLocation("granted", "asked")).toBe(true));
  it("asks only once at the first Home visit", () => { expect(shouldRequestHomeLocation("prompt", null)).toBe(true); expect(shouldRequestHomeLocation("prompt", "asked")).toBe(false); });
  it("never repeats a denied prompt", () => expect(shouldRequestHomeLocation("denied", null)).toBe(false));
  it("uses profile country without writing it", () => expect(homeFallbackCountry("France")).toBe("FR"));
  it("falls back to Vietnam for guests or unavailable country", () => { expect(homeFallbackCountry(null)).toBe("VN"); expect(homeFallbackCountry("invalid-country")).toBe("VN"); });
  it("refreshes quietly after returning to the foreground", async () => {
    const get = vi.fn(), watch = vi.fn(() => 12), clear = vi.fn();
    vi.stubGlobal("navigator", { permissions: { query: async () => ({ state: "granted" }) }, geolocation: { getCurrentPosition: get, watchPosition: watch, clearWatch: clear } });
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    const stop = startHomeLocation(vi.fn()); await Promise.resolve(); expect(get).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, "hidden", { configurable: true, value: true }); document.dispatchEvent(new Event("visibilitychange")); expect(clear).toHaveBeenCalledWith(12);
    Object.defineProperty(document, "hidden", { configurable: true, value: false }); document.dispatchEvent(new Event("visibilitychange")); await Promise.resolve(); expect(get).toHaveBeenCalledTimes(2); stop();
  });
  it("does not call geolocation after denial", async () => {
    const get = vi.fn(), position = vi.fn();
    vi.stubGlobal("navigator", { permissions: { query: async () => ({ state: "denied" }) }, geolocation: { getCurrentPosition: get, clearWatch: vi.fn() } });
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    const stop = startHomeLocation(position); await Promise.resolve(); expect(get).not.toHaveBeenCalled(); expect(position).toHaveBeenCalledWith(null); stop();
  });
});