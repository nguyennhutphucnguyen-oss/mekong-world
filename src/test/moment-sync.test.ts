import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";

describe("Original-post synchronization", () => {
  it("invalidates all post projections, including paginated country counts and private profile reads", () => {
    const client = new QueryClient();
    const keys = [
      ["discovery"], ["gallery", { page: 2 }], ["forum", "VN", 0],
      ["forum", "FR", 1], ["world-directory"], ["flow", 0],
      ["beauty-flow-settings"], ["private", "member", "posts"],
      ["passport-identity", "member"], ["place-feedback", "place"],
      ["global-explore", { country: "VN" }],
      ["flow-media", "original-id", 1], ["home-covers", "VN"],
      ["media-download", "original-id"],
      ["community-moment", "original-id", "member"],
    ];
    for (const key of keys) client.setQueryData(key, { previous: true });
    refreshMomentQueries(client);
    for (const key of keys) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    client.clear();
  });

  it("does not discard cached data or refresh unrelated weather and conversations", () => {
    const client = new QueryClient();
    client.setQueryData(["gallery"], { originalId: "original-post" });
    client.setQueryData(["public-safety"], { alerts: [] });
    client.setQueryData(["conversation"], { text: "transient" });
    refreshMomentQueries(client);
    expect(client.getQueryData(["gallery"])).toEqual({ originalId: "original-post" });
    expect(client.getQueryState(["public-safety"])?.isInvalidated).toBe(false);
    expect(client.getQueryState(["conversation"])?.isInvalidated).toBe(false);
    client.clear();
  });
});