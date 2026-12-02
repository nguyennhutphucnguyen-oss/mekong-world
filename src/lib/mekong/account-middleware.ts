import { createMiddleware } from "@tanstack/react-start";
import { ownerAccessAllowed } from "./owner-access";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { developerLoginAllowed } from "./developer-login";
export const requireActiveAccount = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ context, next }) => {
    const test=await context.supabase.rpc("account_is_test",{_user:context.userId});
    if(test.error)throw new Error("Account verification unavailable");
    if(test.data){
      const {developerRequest}=await import("./developer-request.server"),request=developerRequest(process.env["VITE_PUBLIC_SITE_URL"]);const allowed=developerLoginAllowed({enabled:process.env["DEV_LOGIN_ENABLED"],configured:!!process.env["DEV_LOGIN_CODE"],...request,origin:new URL(request.requestUrl).origin,publicUrl:process.env["VITE_PUBLIC_SITE_URL"]});
      const lease=await context.supabase.rpc("preview_test_session_allowed");
      if(!allowed)throw new Error(process.env["DEV_LOGIN_ENABLED"]!=="true"||!process.env["DEV_LOGIN_CODE"]?"TEST_LOGIN_DISABLED":"TEST_HOST_REFUSED");
      if(lease.error)throw new Error("Account verification unavailable");
      if(!lease.data)throw new Error("TEST_SESSION_EXPIRED");
    }
    const active = await context.supabase.rpc("account_active_touch");
    if (active.error || active.data !== true)
      throw new Error("Account suspended. Contact the founder to review your account.");
    return next();
  });
export const requireAdministrator = createMiddleware({ type: "function" })
  .middleware([requireActiveAccount])
  .server(async ({ context, next }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "owner",
    });
    if (!ownerAccessAllowed(role)) throw new Error("Owner permission required");
    return next();
  });
export const requireFounder = createMiddleware({ type: "function" })
  .middleware([requireAdministrator])
  .server(async ({ context, next }) => {
    const founder = await context.supabase.rpc("is_founder");
    if (founder.error || founder.data !== true) throw new Error("Founder permission required");
    return next();
  });

export const requireFreshAccount = createMiddleware({ type: "function" })
  .middleware([requireActiveAccount])
  .server(async ({ context, next }) => {
    const fresh = await context.supabase.rpc("recent_account_login");
    if (fresh.error || fresh.data !== true) throw new Error("Please sign in again before changing account security.");
    return next();
  });
