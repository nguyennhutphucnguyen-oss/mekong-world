import { describe, expect, it } from "vitest";
import { NEWS_PAGE_SIZE, NEWS_POLL_MS, HOME_NEWS_PREVIEW_SIZE, uniqueNews } from "@/lib/mekong/home-news";
import { homeSearchSchema } from "@/lib/mekong/home-discovery";
import { QueryClient } from "@tanstack/react-query";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
import { HOME_POST_PUBLISHED } from "@/lib/mekong/home-news";
describe("global Home news feed", () => {
  it("uses ten posts per page", () => expect(NEWS_PAGE_SIZE).toBe(10));
  it("checks for new posts every thirty seconds", () => expect(NEWS_POLL_MS).toBe(30000));
  it("limits Home to six newest posts", () => expect(HOME_NEWS_PREVIEW_SIZE).toBe(6));
  it("accepts Latest and Following without breaking old feed links", () => { expect(homeSearchSchema.parse({ feed: "latest" }).feed).toBe("latest"); expect(homeSearchSchema.parse({ feed: "following" }).feed).toBe("following"); expect(homeSearchSchema.parse({ feed: "for_you" }).feed).toBe("for_you"); });
  it("deduplicates overlapping pages without changing newest-first order", () => expect(uniqueNews([{ post: { id: "new" } }, { post: { id: "old" } }, { post: { id: "new" } }]).map(r => r.post.id)).toEqual(["new", "old"]));
  it("announces an own published post immediately without announcing ordinary interactions", () => {
    const ids: string[] = [], onPost = (event: Event) => ids.push((event as CustomEvent<{ id: string }>).detail.id);
    window.addEventListener(HOME_POST_PUBLISHED, onPost);
    const client = new QueryClient(); refreshMomentQueries(client); expect(ids).toEqual([]);
    refreshMomentQueries(client, "new-original-post"); expect(ids).toEqual(["new-original-post"]);
    window.removeEventListener(HOME_POST_PUBLISHED, onPost); client.clear();
  });
});