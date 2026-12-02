import { countryFromProfile } from "./countries";
import type { HomePosition } from "./home-discovery";
import { shouldRefreshNearby } from "./nearby-businesses";
export const HOME_LOCATION_PERMISSION = "mekong-home-location-permission";
export function shouldRequestHomeLocation(permission: PermissionState | null, previous: string | null) {
  return permission === "granted" || (permission !== "denied" && (previous === null || (permission === null && previous === "granted")));
}
export function homeFallbackCountry(profileCountry: string | null | undefined) {
  return countryFromProfile(profileCountry ?? "") ?? "VN";
}

/** Called only from the Home effect. Fixes stay transient; permission refusal never emits UI errors. */
export function startHomeLocation(onPosition: (point: HomePosition | null) => void) {
  let stopped = false, watch: number | null = null, generation = 0, watching = false;
  let last: { point: HomePosition; at: number } | null = null;
  const read = () => { try { return localStorage.getItem(HOME_LOCATION_PERMISSION); } catch { return "asked"; } };
  const save = (value: string) => { try { localStorage.setItem(HOME_LOCATION_PERMISSION, value); } catch { /* no persistent storage */ } };
  const clearWatch = () => { if (watch !== null) navigator.geolocation?.clearWatch(watch); watch = null; watching = false; };
  async function refresh() {
    const run = ++generation; clearWatch();
    if (stopped || document.hidden || !navigator.geolocation) { last = null; onPosition(null); return; }
    let state: PermissionState | null = null;
    try { state = (await navigator.permissions.query({ name: "geolocation" })).state; } catch { /* older browsers */ }
    if (stopped || run !== generation || document.hidden) return;
    if (!shouldRequestHomeLocation(state, read())) { last = null; onPosition(null); return; }
    if (state !== "granted") save("asked");
    const success = (p: GeolocationPosition) => {
      if (stopped || run !== generation || document.hidden) return;
      save("granted");
      const point = { latitude: p.coords.latitude, longitude: p.coords.longitude }, at = Date.now();
      if (shouldRefreshNearby(last, point, at)) { last = { point, at }; onPosition(point); }
      if (!watching) { watching = true; watch = navigator.geolocation.watchPosition(success, failure, { enableHighAccuracy: false, maximumAge: 0, timeout: 20000 }); }
    };
    const failure = (error: GeolocationPositionError) => {
      if (stopped || run !== generation) return;
      last = null; onPosition(null); if (error.code === 1) { save("denied"); clearWatch(); }
    };
    navigator.geolocation.getCurrentPosition(success, failure, { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 });
    // A granted permission can be watched without producing another prompt.
    if (state === "granted") { watching = true; watch = navigator.geolocation.watchPosition(success, failure, { enableHighAccuracy: false, maximumAge: 0, timeout: 20000 }); }
  }
  const foreground = () => { if (document.hidden) { generation++; clearWatch(); } else void refresh(); };
  void refresh(); document.addEventListener("visibilitychange", foreground);
  return () => { stopped = true; generation++; clearWatch(); document.removeEventListener("visibilitychange", foreground); };
}