import { describe, expect, it } from "vitest";
import { testCustomerHostAllowed, testCustomerLoginAllowed, testCustomerBrowserRequestUrl } from "@/lib/mekong/test-customer-access";
import { developerLoginAllowed } from "@/lib/mekong/developer-login";

describe("temporary customer access survives preview-only owner gating", () => {
  it.each(["http://localhost:8080", "https://id-preview--d26d2101-edd2-4ec5-890a-d755d981059c.lovable.app", "https://mekong-mosaic-guide.lovable.app"])("admits same-origin customer login at %s", origin => {
    expect(testCustomerHostAllowed(origin)).toBe(true);
    expect(testCustomerLoginAllowed({ requestUrl: origin + "/welcome", origin })).toBe(true);
  });
  it("allows only the configured https custom origin", () => {
    expect(testCustomerHostAllowed("https://test.mekong.example", "https://test.mekong.example")).toBe(true);
    expect(testCustomerHostAllowed("https://evil.example")).toBe(false);
    expect(testCustomerHostAllowed("http://mekong-mosaic-guide.lovable.app")).toBe(false);
  });
  it("refuses missing and cross-site origin", () => {
    expect(testCustomerLoginAllowed({ requestUrl: "https://mekong-mosaic-guide.lovable.app", origin: undefined })).toBe(false);
    expect(testCustomerLoginAllowed({ requestUrl: "https://mekong-mosaic-guide.lovable.app", origin: "https://evil.example" })).toBe(false);
  });
  it("resolves published browser origins only over same-origin loopback transport", () => {
    const request = { requestUrl: "http://localhost:8080/_serverFn/login", referer: "https://mekong-mosaic-guide.lovable.app/welcome", origin: "https://mekong-mosaic-guide.lovable.app", fetchSite: "same-origin" };
    expect(testCustomerBrowserRequestUrl(request)).toBe("https://mekong-mosaic-guide.lovable.app/_serverFn/login");
    expect(testCustomerBrowserRequestUrl({ ...request, fetchSite: "cross-site" })).toBe(request.requestUrl);
  });
  it("does not enable published owner-code login", () => {
    expect(developerLoginAllowed({ enabled: "true", configured: true, requestUrl: "https://mekong-mosaic-guide.lovable.app", origin: "https://mekong-mosaic-guide.lovable.app", piBrowser: false })).toBe(false);
  });
});