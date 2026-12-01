import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, getRequestUrl, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { developerLoginAllowed } from "./developer-login";
export const developerLoginAvailable = createServerFn({method:"GET"}).handler(() => {
  setResponseHeader("Cache-Control","private, no-store");
  return developerLoginAllowed({enabled:process.env["DEV_LOGIN_ENABLED"],configured:!!process.env["DEV_LOGIN_CODE"],requestUrl:getRequestUrl().toString(),origin:new URL(getRequestUrl()).origin,publicUrl:process.env["VITE_PUBLIC_SITE_URL"],piBrowser:/PiBrowser|Pi Browser/i.test(getRequestHeader("user-agent") ?? "")});
});
export const developerQuickLogin = createServerFn({method:"POST"}).inputValidator(input => z.object({code:z.string().max(512)}).strict().parse(input)).handler(async ({data}) => {
  setResponseHeader("Cache-Control","private, no-store");
  const requestUrl = getRequestUrl().toString(), origin = getRequestHeader("origin");
  const allowed = developerLoginAllowed({enabled:process.env["DEV_LOGIN_ENABLED"],configured:!!process.env["DEV_LOGIN_CODE"],requestUrl,origin,publicUrl:process.env["VITE_PUBLIC_SITE_URL"],piBrowser:/PiBrowser|Pi Browser/i.test(getRequestHeader("user-agent") ?? "")});
  const {supabaseAdmin} = await import("@/integrations/supabase/client.server");
  const reservation = await supabaseAdmin.rpc("reserve_dev_login",{_host:new URL(requestUrl).hostname,_permitted:allowed});
  const attempt = reservation.data?.[0];
  if (reservation.error || !attempt?.admitted || !allowed) throw new Error("Developer login unavailable or temporarily locked");
  try {
    const {constantTimeCodeMatches,issueDeveloperOwnerSession} = await import("./developer-login.server");
    const expected = process.env["DEV_LOGIN_CODE"];
    if (!expected || !await constantTimeCodeMatches(data.code,expected)) throw new Error("Developer login unavailable");
    const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Developer login unavailable");
    const {publicDatabase} = await import("./public-db.server");
    const result = await issueDeveloperOwnerSession(supabaseAdmin,publicDatabase(url,key));
    const recorded = await supabaseAdmin.from("dev_login_attempts").update({outcome:"success",user_id:result.user_id}).eq("id",attempt.attempt_id);
    if (recorded.error) throw new Error("Developer login unavailable");
    return {access_token:result.access_token,refresh_token:result.refresh_token};
  } catch {
    await supabaseAdmin.from("dev_login_attempts").update({outcome:"failed"}).eq("id",attempt.attempt_id);
    throw new Error("Developer login unavailable or verification failed");
  }
});