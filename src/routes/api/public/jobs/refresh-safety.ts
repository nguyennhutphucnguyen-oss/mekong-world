import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
export const Route = createFileRoute("/api/public/jobs/refresh-safety")({ server: { handlers: { POST: async ({ request }) => {
  const auth = await authenticateCronRequest(request); if (auth) return auth;
  const { refreshSafetySources } = await import("@/lib/mekong/safety-refresh.server");
  try { const result = await refreshSafetySources(); return Response.json({ result }); } catch { return Response.json({ error: "Safety refresh unavailable" }, { status: 503 }); }
} } } });