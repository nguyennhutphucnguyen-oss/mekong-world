import { describe, expect, it } from "vitest";
import { nextReaction, reactionOf, reactionSummary } from "@/lib/mekong/reactions";
import { DEFAULT_REUSE, reusePreferences } from "@/lib/mekong/reuse-defaults";
import { canManagePost } from "@/lib/mekong/post-menu";
describe("emoji reactions", () => {
  it("one reaction per member", () => {
    const s = reactionSummary([{ user_id: "a", reaction: "love" }, { user_id: "a", reaction: "wow" }, { user_id: "b", reaction: "haha" }]);
    expect(s.total).toBe(2);
  });
  it("changing a reaction keeps the count", () => {
    expect(nextReaction("love", "fire")).toEqual({ action: "change", reaction: "fire" });
    const before = reactionSummary([{ user_id: "a", reaction: "love" }]).total;
    const after = reactionSummary([{ user_id: "a", reaction: "fire" }]).total;
    expect(after).toBe(before);
  });
  it("tapping the same reaction removes it; first tap adds", () => {
    expect(nextReaction("wow", "wow").action).toBe("remove");
    expect(nextReaction(null, "love").action).toBe("add");
  });
  it("old likes without a reaction map to love", () => {
    expect(reactionOf(undefined)).toBe("love");
    expect(reactionOf(null)).toBe("love");
    expect(reactionSummary([{ user_id: "a" }]).top).toEqual(["love"]);
  });
});
describe("account content defaults", () => {
  it("Flow feature and Flow music start off for new members", () => {
    expect(reusePreferences(null).allow_flow).toBe(false);
    expect(reusePreferences(null).allow_music).toBe(false);
    expect(DEFAULT_REUSE.allow_cover).toBe(true);
  });
  it("saved choices are kept", () => expect(reusePreferences({ allow_flow: true }).allow_flow).toBe(true));
});
describe("post menu", () => {
  it("edit/delete only for the author", () => {
    expect(canManagePost("u1", "u1")).toBe(true);
    expect(canManagePost("u2", "u1")).toBe(false);
    expect(canManagePost(undefined, "u1")).toBe(false);
  });
});
