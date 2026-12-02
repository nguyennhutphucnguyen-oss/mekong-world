import { describe, expect, it } from "vitest";
import { canViewConnections, connectionPage, connectionsSchema, nextFollowCount } from "@/lib/mekong/connections";
describe("follow list privacy and pagination", () => {
  it("updates counts immediately for follow and unfollow without negative counts", () => { expect(nextFollowCount(7, false)).toBe(8); expect(nextFollowCount(7, true)).toBe(6); expect(nextFollowCount(0, true)).toBe(0); });
  it("hides private lists from other accounts and guests", () => { expect(canViewConnections(true, "owner", "other")).toBe(false); expect(canViewConnections(true, "owner", null)).toBe(false); });
  it("allows the owner to read their private lists", () => expect(canViewConnections(true, "owner", "owner")).toBe(true));
  it("allows public lists", () => expect(canViewConnections(false, "owner", null)).toBe(true));
  it("returns only 20 people and detects a further page", () => { const page = connectionPage(Array.from({ length: 21 }, (_, i) => i)); expect(page.people).toHaveLength(20); expect(page.people[19]).toBe(19); expect(page.hasMore).toBe(true); });
  it("ends pagination at 20 or fewer records", () => { expect(connectionPage(Array.from({ length: 20 }, (_, i) => i)).hasMore).toBe(false); expect(connectionPage([])).toEqual({ people: [], hasMore: false }); });
  it("accepts both tabs and rejects caller-supplied ownership", () => { const base = { userId: "123e4567-e89b-42d3-a456-426614174000", offset: 20 }; expect(connectionsSchema.parse({ ...base, tab: "following" }).offset).toBe(20); expect(connectionsSchema.parse({ ...base, tab: "followers" }).tab).toBe("followers"); expect(connectionsSchema.safeParse({ ...base, tab: "followers", viewerId: base.userId }).success).toBe(false); expect(connectionsSchema.safeParse({ ...base, tab: "followers", offset: -1 }).success).toBe(false); });
});
