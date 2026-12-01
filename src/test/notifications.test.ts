import { describe, expect, it } from "vitest";
import { badgeCount, notificationText } from "@/lib/mekong/notifications";
describe("notifications", () => {
  it("groups actors into one sentence", () => {
    expect(notificationText({ type: "reaction", actor_count: 5, emoji: "❤️😍", post_id: "p" }, "an", false)).toBe("@an và 4 người khác đã thả ❤️😍 vào khoảnh khắc của bạn");
  });
  it("caps the badge at 99+", () => { expect(badgeCount(120)).toBe("99+"); expect(badgeCount(7)).toBe("7"); });
});
