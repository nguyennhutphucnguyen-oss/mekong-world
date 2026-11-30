import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/jobs/refresh-rates")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { refreshSharedRates } = await import("@/lib/mekong/pricing-refresh.server");
        const refreshed = await refreshSharedRates();
        return Response.json({ success: true, refreshed });
      },
    },
  },
});