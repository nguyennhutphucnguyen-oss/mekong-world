import { describe, expect, it } from "vitest";
import { orderComments } from "@/lib/mekong/comment-order";
const comments = [
  { id: "older", created_at: "2026-12-01T00:00:00Z", comment_reactions: [{ user_id: "one" }, { user_id: "two" }] },
  { id: "newer", created_at: "2026-12-02T00:00:00Z", comment_reactions: [{ user_id: "one" }] },
];
describe("existing-comment ordering", () => {
  it("shows newest first", () => expect(orderComments(comments, "newest").map(row => row.id)).toEqual(["newer", "older"]));
  it("shows oldest first without mutating the original records", () => {
    expect(orderComments(comments, "oldest").map(row => row.id)).toEqual(["older", "newer"]);
    expect(comments[0]?.id).toBe("older");
  });
  it("ranks by distinct member reactions, not duplicate rows", () => {
    const duplicated = [...comments, { id: "duplicates", created_at: "2026-12-03T00:00:00Z", comment_reactions: [{ user_id: "one" }, { user_id: "one" }, { user_id: "one" }] }];
    expect(orderComments(duplicated, "likes").map(row => row.id)).toEqual(["older", "duplicates", "newer"]);
  });
});