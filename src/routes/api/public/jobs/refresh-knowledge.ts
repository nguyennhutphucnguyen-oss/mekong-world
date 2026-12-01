import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
export const Route = createFileRoute("/api/public/jobs/refresh-knowledge")({server: {handlers: {POST: async ({request}) => {
  const denied = await authenticateCronRequest(request); if (denied) return denied;
  const {refreshKnowledge} = await import("@/lib/mekong/knowledge.server");
  const work = refreshKnowledge(2, "scheduled");
  // The scheduler stops waiting after a few seconds; when the runtime supplies waitUntil, the run continues after the reply.
  // Each step is cached and receipted, so an interrupted run resumes on the next schedule either way.
  const keep = (request as Request & { waitUntil?: (p: Promise<unknown>) => void }).waitUntil;
  if (typeof keep === "function") { keep.call(request, work.catch(error => console.warn("Knowledge refresh unavailable", error instanceof Error ? error.message : "unknown"))); return Response.json({accepted: true}, {status: 202}); }
  try { return Response.json(await work); } catch(error) { console.warn("Knowledge refresh unavailable", error instanceof Error ? error.message : "unknown"); return Response.json({error: "Knowledge refresh unavailable"}, {status: 503}); }
}}}});
