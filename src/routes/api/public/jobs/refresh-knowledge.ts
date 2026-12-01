import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
export const Route = createFileRoute("/api/public/jobs/refresh-knowledge")({server: {handlers: {POST: async ({request}) => {
  const denied = await authenticateCronRequest(request); if (denied) return denied;
  const {refreshKnowledge} = await import("@/lib/mekong/knowledge.server");
  try { return Response.json(await refreshKnowledge(1, "scheduled")); } catch(error) { console.warn("Knowledge refresh unavailable", error instanceof Error ? error.message : "unknown"); return Response.json({error: "Knowledge refresh unavailable"}, {status: 503}); }
}}}});
