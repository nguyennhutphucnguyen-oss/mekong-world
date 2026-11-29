import { describe, expect, it } from "vitest";
import { ownsProfilePath, passportRank, profileSchema } from "@/lib/mekong/validation";
describe("profile rules", () => {
  it("ranks passport points", () => {
    expect(passportRank(0).id).toBe("explorer");
    expect(passportRank(50).id).toBe("navigator");
    expect(passportRank(150).id).toBe("ambassador");
    expect(passportRank(300).id).toBe("legend");
  });
  it("only accepts own photo folder", () => {
    expect(ownsProfilePath("u1/avatar.jpg", "u1")).toBe(true);
    expect(ownsProfilePath("u2/avatar.jpg", "u1")).toBe(false);
    expect(ownsProfilePath("u1/../u2/a.jpg", "u1")).toBe(false);
  });
  it("normalizes and validates @username", () => {
    const base = { username: "A", country: "VN", bio: "", language: "en" as const, is_private: false };
    expect(profileSchema.parse({ ...base, handle: "Mekong_Fan" }).handle).toBe("mekong_fan");
    expect(() => profileSchema.parse({ ...base, handle: "a b" })).toThrow();
  });
});
