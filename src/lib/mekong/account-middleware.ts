import { createMiddleware } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
export const requireActiveAccount = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ context, next }) => {
    const active = await context.supabase.rpc("account_is_active");
    if (active.error || active.data !== true)
      throw new Error("Account suspended. Contact the founder to review your account.");
    return next();
  });
export const requireAdministrator = createMiddleware({ type: "function" })
  .middleware([requireActiveAccount])
  .server(async ({ context, next }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || role.data !== true) throw new Error("Administrator permission required");
    return next();
  });
