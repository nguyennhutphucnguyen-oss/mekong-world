import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
export const Route = createFileRoute("/api/public/jobs/refresh-knowledge")({server: {handlers: {POST: async ({request}) => {
  const denied = await authenticateCronRequest(request); if (denied) return denied;
  // Scheduled guide enrichment is retired; keep authentication and the route for stale callback safety.
  return Response.json({ skipped: "Country Guide scheduled enrichment disabled" });
}}}});
