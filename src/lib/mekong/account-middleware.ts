import { createMiddleware } from "@tanstack/react-start";
import { ownerAccessAllowed } from "./owner-access";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
export const requireActiveAccount = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ context, next }) => {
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
