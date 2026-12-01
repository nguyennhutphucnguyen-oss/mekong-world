/** Public target for "Open in Pi Browser": PiNet link first, then the configured public site; never a preview host. */
export function piBrowserTarget(pinet: string | undefined, publicSite: string | undefined, path: string): string | null {
  for (const raw of [pinet, publicSite]) {
    const v = raw?.trim().replace(/\/+$/, "");
    if (!v || !/^https:\/\//.test(v)) continue;
    try { const u = new URL(v); if (/(^|\.)(lovableproject\.com)$|^(id-preview--|preview--)|localhost|127\.0\.0\.1/.test(u.hostname)) continue; return u.origin + (path.startsWith("/") ? path : `/${path}`); } catch { /* invalid */ }
  }
  return null;
}
/** Pi Browser deep link: pi://<host><path?query>. */
export const piDeepLink = (https: string) => { const u = new URL(https); return `pi://${u.host}${u.pathname}${u.search}`; };
export const PI_BROWSER_STORES = { ios: "https://apps.apple.com/app/pi-browser/id1560911608", android: "https://play.google.com/store/apps/details?id=pi.browser" };
