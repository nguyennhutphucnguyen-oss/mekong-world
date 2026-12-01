import { describe, it, expect } from "vitest";
import { identityOf } from "@/lib/mekong/identity";
describe("founder identity", () => {
  it("founder keeps an explorer rank", () => {
    const id = identityOf({ user_id: "u", kind: "founder", explorer: 12, businesses: [] });
    expect(id.kind).toBe("founder");
    if (id.kind === "founder") expect(id.level).toBe(1);
  });
});
