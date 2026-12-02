import { getRequest, getRequestHeader } from "@tanstack/react-start/server";
import { testCustomerBrowserRequestUrl } from "./test-customer-access";

export function testCustomerRequest(publicUrl?: string) {
  const origin = getRequestHeader("origin");
  const requestUrl = testCustomerBrowserRequestUrl({ requestUrl: getRequest().url, origin, referer: getRequestHeader("referer"), fetchSite: getRequestHeader("sec-fetch-site"), publicUrl });
  return { requestUrl, origin, host: new URL(requestUrl).hostname };
}