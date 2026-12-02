import { getRequest, getRequestHeader } from "@tanstack/react-start/server";
import { developerBrowserRequestUrl } from "./developer-login";

/** Use the actual request URL, not the reconstructed URL's localhost fallback or forwarded headers. */
export function developerRequest(publicUrl?:string) {
  const origin=getRequestHeader("origin");
  const requestUrl=developerBrowserRequestUrl({requestUrl:getRequest().url,origin,referer:getRequestHeader("referer"),fetchSite:getRequestHeader("sec-fetch-site"),publicUrl});
  return {requestUrl,origin,host:new URL(requestUrl).hostname,piBrowser:/PiBrowser|Pi Browser/i.test(getRequestHeader("user-agent")??"")};
}