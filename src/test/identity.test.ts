import { describe, expect, it } from "vitest";
import { identityOf } from "@/lib/mekong/identity";
describe("identity badges", () => {
  it("verified business owners are business accounts", () => expect(identityOf({ user_id: "u", kind: "business", explorer: 40, businesses: [{ id: "p", name: "Cafe", name_vi: null }] }).kind).toBe("business"));
  it("founder shows founder", () => expect(identityOf({ user_id: "u", kind: "founder", explorer: 5, businesses: [] }).kind).toBe("founder"));
  it("others are individuals with explorer rank", () => expect(identityOf({ user_id: "u", kind: "individual", explorer: 3, businesses: [] }).kind).toBe("individual"));
  it("rank boundaries", () => {
    const at = (n: number) => { const i = identityOf({ user_id: "u", kind: "individual", explorer: n, businesses: [] }); return i.kind === "individual" ? [i.rank.rank.vi, i.level] : null; };
    expect(at(0)).toEqual(["Tân Thám Hiểm", 0]); expect(at(9)).toEqual(["Tân Thám Hiểm", 0]); expect(at(10)).toEqual(["Lữ Hành Khám Phá", 1]);
    expect(at(29)).toEqual(["Lữ Hành Khám Phá", 1]); expect(at(30)).toEqual(["Nhà Thám Hiểm Ưu Tú", 2]); expect(at(50)).toEqual(["Nhà Thám Hiểm Chuyên Nghiệp", 3]);
    expect(at(100)).toEqual(["Nhà Thám Hiểm Quốc Tế", 4]); expect(at(200)).toEqual(["Nhà Thám Hiểm Toàn Cầu", 5]); expect(at(300)).toEqual(["Đại Sứ Khám Phá", 6]); expect(at(499)).toEqual(["Đại Sứ Khám Phá", 6]); expect(at(500)).toEqual(["Huyền Thoại Thám Hiểm", 7]);
  });
  it("progress text inputs", () => { const i = identityOf({ user_id: "u", kind: "individual", explorer: 25, businesses: [] }); expect(i.kind === "individual" && i.rank.remaining).toBe(5); });
});
