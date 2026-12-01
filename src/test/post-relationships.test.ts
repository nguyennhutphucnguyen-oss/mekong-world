import { describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { postSelect } from "@/lib/mekong/post-select";

describe("post author relationship resolution", () => {
  it("loads the author rather than an added reviewer relation", async () => {
    const client = createClient("https://database.example.test", "test-publishable", {
      auth: { persistSession: false },
      global: { fetch: async (input) => {
        const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
        const select = url.searchParams.get("select") ?? "";
        if (/\bprofiles\s*\(/.test(select)) return Response.json({ code: "PGRST201", message: "More than one relationship" }, { status: 300 });
        const author = select.includes("profiles!posts_user_id_fkey(");
        const commentAuthor = select.includes("profiles!comments_user_id_fkey(");
        return Response.json([{ id: "post-1", user_id: "author-1", profiles: { handle: author ? "author" : "reviewer" }, comments: [{ user_id: "commenter-1", profiles: { handle: commentAuthor ? "commenter" : "moderator" } }] }]);
      } },
    });
    const result = await client.from("posts").select(postSelect);
    expect(result.error).toBeNull();
    expect(result.data?.[0]?.profiles.handle).toBe("author");
    expect(result.data?.[0]?.comments[0]?.profiles.handle).toBe("commenter");
  });
});