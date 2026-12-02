import { developerHostAllowed } from "./developer-login";

/** Customer passwords use registered enabled slots, not the preview-only owner-code flag. */
export function testCustomerHostAllowed(url: string, publicUrl?: string) {
  try {
    const parsed = new URL(url);
    if (developerHostAllowed(url, publicUrl)) return true;
    if (parsed.protocol !== "https:") return false;
    return parsed.origin === "https://mekong-mosaic-guide.lovable.app"
      || (!!publicUrl && parsed.origin === new URL(publicUrl).origin);
  } catch { return false; }
}

export function testCustomerLoginAllowed(input: { requestUrl: string; origin: string | undefined; publicUrl?: string | undefined }) {
  try {
    return !!input.origin && new URL(input.requestUrl).origin === new URL(input.origin).origin
      && testCustomerHostAllowed(input.requestUrl, input.publicUrl);
  } catch { return false; }
}

export function testCustomerBrowserRequestUrl(input: { requestUrl: string; origin?: string | undefined; referer?: string | undefined; fetchSite?: string | undefined; publicUrl?: string | undefined }) {
  try {
    const request = new URL(input.requestUrl);
    if (!["localhost", "127.0.0.1", "[::1]"].includes(request.hostname) || input.fetchSite !== "same-origin" || !input.referer) return request.toString();
    const browser = new URL(input.referer);
    if (!testCustomerHostAllowed(browser.origin, input.publicUrl) || (input.origin && new URL(input.origin).origin !== browser.origin)) return request.toString();
    return new URL(request.pathname + request.search, browser.origin).toString();
  } catch { return input.requestUrl; }
}