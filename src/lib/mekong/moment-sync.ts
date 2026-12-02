import type { QueryClient } from "@tanstack/react-query";
import { HOME_POST_PUBLISHED } from "./home-news";

// All views reference the same original posts; refresh their cached projections together.
const MOMENT_QUERY_ROOTS = [
  "discovery", "community-feed", "community-moment", "member-shares", "gallery", "forum", "world-directory", "flow",
  "beauty-flow-settings", "private", "passport-identity",
  "place-feedback", "global-explore", "home-covers",
  "flow-media",
  "media-download",
] as const;

export function refreshMomentQueries(client: QueryClient, publishedPostId?: string): void {
  if (publishedPostId && typeof window !== "undefined") window.dispatchEvent(new CustomEvent(HOME_POST_PUBLISHED, { detail: { id: publishedPostId } }));
  for (const key of MOMENT_QUERY_ROOTS) {
    void client.invalidateQueries({ queryKey: [key] });
  }
}