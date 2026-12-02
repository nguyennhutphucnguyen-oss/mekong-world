import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { developerLoginAllowed } from "./developer-login";
export const developerLoginAvailable = createServerFn({method:"GET"}).handler(async () => {
  setResponseHeader("Cache-Control","private, no-store");
  const {developerRequest}=await import("./developer-request.server"),request=developerRequest(process.env["VITE_PUBLIC_SITE_URL"]);
  return developerLoginAllowed({enabled:process.env["DEV_LOGIN_ENABLED"],configured:!!process.env["DEV_LOGIN_CODE"],...request,origin:new URL(request.requestUrl).origin,publicUrl:process.env["VITE_PUBLIC_SITE_URL"]});
});
export const developerQuickLogin = createServerFn({method:"POST"}).inputValidator(input => z.object({code:z.string().max(512)}).strict().parse(input)).handler(async ({data}) => {
  setResponseHeader("Cache-Control","private, no-store");
  const {developerRequest}=await import("./developer-request.server"),request=developerRequest(process.env["VITE_PUBLIC_SITE_URL"]);
  const allowed = developerLoginAllowed({enabled:process.env["DEV_LOGIN_ENABLED"],configured:!!process.env["DEV_LOGIN_CODE"],...request,publicUrl:process.env["VITE_PUBLIC_SITE_URL"]});
  const {supabaseAdmin} = await import("@/integrations/supabase/client.server");
  const reservation = await supabaseAdmin.rpc("reserve_dev_login",{_host:request.host,_permitted:allowed});
  const attempt = reservation.data?.[0];
  if (!allowed) throw new Error(process.env["DEV_LOGIN_ENABLED"]!=="true"||!process.env["DEV_LOGIN_CODE"]?"TEST_LOGIN_DISABLED":"TEST_LOGIN_REFUSED");
  if (reservation.error || !attempt) throw new Error("TEST_LOGIN_UNAVAILABLE");
  if (!attempt.admitted) throw new Error("TEST_LOGIN_LOCKED");
  try {
    const {constantTimeCodeMatches,issueDeveloperOwnerSession} = await import("./developer-login.server");
    const expected = process.env["DEV_LOGIN_CODE"];
    if (!expected || !await constantTimeCodeMatches(data.code,expected)) throw new Error("TEST_LOGIN_CODE");
    const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Developer login unavailable");
    const {publicDatabase} = await import("./public-db.server");
    const result = await issueDeveloperOwnerSession(supabaseAdmin,publicDatabase(url,key));
    const recorded = await supabaseAdmin.from("dev_login_attempts").update({outcome:"success",user_id:result.user_id}).eq("id",attempt.attempt_id);
    if (recorded.error) throw new Error("Developer login unavailable");
    return {access_token:result.access_token,refresh_token:result.refresh_token};
  } catch (error) {
    await supabaseAdmin.from("dev_login_attempts").update({outcome:"failed"}).eq("id",attempt.attempt_id);
    throw new Error(error instanceof Error&&error.message==="TEST_LOGIN_CODE"?"TEST_LOGIN_CODE":"TEST_LOGIN_UNAVAILABLE");
  }
});