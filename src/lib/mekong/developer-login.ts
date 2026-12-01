/** Preview classification never grants privileges; the server independently checks owner identity. */
export function developerHostAllowed(url: string, publicUrl?: string) {
  try {
    const parsed = new URL(url), host = parsed.hostname.toLowerCase();
    if (publicUrl && host === new URL(publicUrl).hostname.toLowerCase()) return false;
    if (host === "mekong-mosaic-guide.lovable.app") return false;
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return true;
    if (parsed.protocol !== "https:") return false;
    if (/(^|\.)lovableproject(?:-dev)?\.com$/.test(host)) return true;
    const suffix = /\.(?:lovable\.app|gpt-eng\.com|gptengineer\.run)$/;
    if (!suffix.test(host)) return false;
    const labels = host.replace(suffix, "").split(".");
    const first = labels[0] ?? "";
    return (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first) && labels.length <= 2)
      || (/^live--[0-9a-f-]{36}(?:-thr_[a-z0-9]+)?$/.test(first) && labels.length === 2)
      || (/^project--[0-9a-f-]{36}-dev$/.test(first) && labels.length === 1);
  } catch { return false; }
}
export function developerLoginAllowed(input: { enabled: string | undefined; configured: boolean; requestUrl: string; origin: string | undefined; publicUrl?: string | undefined; piBrowser: boolean }) {
  if (input.enabled !== "true" || !input.configured || input.piBrowser || !input.origin) return false;
  try {
    return new URL(input.requestUrl).origin === new URL(input.origin).origin
      && developerHostAllowed(input.requestUrl, input.publicUrl)
      && developerHostAllowed(input.origin, input.publicUrl);
  } catch { return false; }
}/** TEMPORARY owner-only Google sign-in on development hosts; flag defaults on until removed before contest submission. */
export function tempOwnerGoogleAllowed(input: { flag: string | undefined; requestUrl: string; publicUrl?: string | undefined; piBrowser: boolean }) {
  if ((input.flag ?? "true").trim().toLowerCase() === "false" || input.piBrowser) return false;
  return developerHostAllowed(input.requestUrl, input.publicUrl);
}
