import type { QueryClient } from "@tanstack/react-query";

// All views reference the same original posts; refresh their cached projections together.
const MOMENT_QUERY_ROOTS = [
  "discovery", "community-feed", "member-shares", "gallery", "forum", "world-directory", "flow",
  "beauty-flow-settings", "private", "passport-identity",
  "place-feedback", "global-explore", "home-covers",
  "flow-media",
  "media-download",
] as const;

export function refreshMomentQueries(client: QueryClient): void {
  for (const key of MOMENT_QUERY_ROOTS) {
    void client.invalidateQueries({ queryKey: [key] });
  }
}