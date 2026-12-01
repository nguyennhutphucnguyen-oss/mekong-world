/** Single public origin for every shared/copied link. Set VITE_PUBLIC_SITE_URL (e.g. a custom domain); never leaks a Lovable preview host. */
export const PUBLISHED_ORIGIN = "https://mekong-mosaic-guide.lovable.app";
export function resolveSiteOrigin(configured: string | undefined, current: string | undefined) {
  const env = configured?.trim().replace(/\/+$/, "");
  if (env && /^https:\/\//.test(env)) return env;
  if (!current || /(^https?:\/\/)(id-preview--|preview--)|lovableproject\.com|localhost|127\.0\.0\.1/.test(current)) return PUBLISHED_ORIGIN;
  return current;
}
export function siteOrigin() {
  return resolveSiteOrigin(import.meta.env["VITE_PUBLIC_SITE_URL"] as string | undefined, typeof window === "undefined" ? undefined : window.location.origin);
}
export const siteUrl = (path: string) => siteOrigin() + (path.startsWith("/") ? path : `/${path}`);
