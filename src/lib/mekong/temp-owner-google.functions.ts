import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, getRequestUrl, setResponseHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { tempOwnerGoogleAllowed } from "./developer-login";
const allowedHere = () => tempOwnerGoogleAllowed({ flag: process.env["TEMP_OWNER_GOOGLE_LOGIN"], requestUrl: getRequestUrl().toString(), publicUrl: process.env["VITE_PUBLIC_SITE_URL"], piBrowser: /PiBrowser|Pi Browser/i.test(getRequestHeader("user-agent") ?? "") });
export const tempOwnerGoogleAvailable = createServerFn({ method: "GET" }).handler(() => { setResponseHeader("Cache-Control", "private, no-store"); return allowedHere(); });
/** Accepts a Google session only for the single server-side owner on a development host. */
export const verifyTempOwnerGoogle = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  setResponseHeader("Cache-Control", "private, no-store");
  if (!allowedHere()) return { ok: false };
  const owner = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "owner" });
  return { ok: !owner.error && owner.data === true };
});
