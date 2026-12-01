import { describe, expect, it } from "vitest";
import { TEMPLATES, missingDetails, familySchema, hoursSummary, inferTemplate, templateById, FAMILY_FIELDS } from "@/lib/mekong/business-templates";
import { businessChecklist } from "@/lib/mekong/business-hub";
describe("business registration templates", () => {
  it("covers every requested group and the separate self-drive category", () => {
    expect(templateById("self_drive")).toMatchObject({ group: "move", family: "self_drive", vi: "Cho thuê xe tự lái (xe máy / ô tô)" });
    expect(templateById("transfer")?.family).toBe("transport");
    expect(TEMPLATES.filter(t => t.group === "move").map(t => t.id)).toEqual(["flight_agent", "bus_tickets", "self_drive", "transfer", "boat"]);
  });
  it("cafés need style, price range and at least 3 menu items", () => {
    expect(missingDetails("cafe", {}).map(i => i.key)).toEqual(["style", "price_range", "menu"]);
    const two = { style: "Specialty", price_range: "30–60k", menu: [{ name: "A", price: 1 }, { name: "B", price: 2 }] };
    expect(missingDetails("cafe", two).map(i => i.key)).toEqual(["menu"]);
    expect(missingDetails("cafe", { ...two, menu: [...two.menu, { name: "C", price: 3 }] })).toEqual([]);
  });
  it("hotels need rooms, check-in/out and a cancellation policy", () => {
    expect(missingDetails("hotel", {}).map(i => i.key)).toEqual(["rooms", "check_in", "check_out", "cancellation"]);
  });
  it("self-drive needs a vehicle with daily price and required customer documents", () => {
    expect(missingDetails("self_drive", {}).map(i => i.key)).toEqual(["vehicles", "required_docs"]);
    expect(missingDetails("self_drive", { vehicles: [{ type: "motorbike", model: "Honda Vision" }], required_docs: ["licence"] }).map(i => i.key)).toEqual(["vehicles"]);
    expect(missingDetails("self_drive", { vehicles: [{ type: "motorbike", model: "Honda Vision", price_day: 150000 }], required_docs: ["licence", "idp"] })).toEqual([]);
    expect(familySchema("self_drive").safeParse({ vehicles: [{ type: "boat", model: "x", price_day: 1 }], required_docs: ["licence"] }).success).toBe(false);
    expect(FAMILY_FIELDS.self_drive.find(f => f.key === "required_docs")?.note?.[0]).toContain("KHÔNG được giữ hộ chiếu");
  });
  it("services need at least one priced service", () => { expect(missingDetails("spa", { services: [{ name: "Massage", price: 300000 }] })).toEqual([]); });
  it("checklist and approval use the same required list", () => {
    const base = { name: "A", description: "B", cover: true, photos: 4, located: true, hours: "x", pricedItems: 5, contact: "1", links: 0, piDeclared: false };
    expect(businessChecklist({ ...base, template: "cafe", details: {} }).find(c => c.key === "catalog")?.done).toBe(false);
    expect(businessChecklist(base).find(c => c.key === "catalog")?.done).toBe(true);
  });
  it("maps existing businesses without losing their category", () => { expect(inferTemplate("coffee")).toBe("cafe"); expect(inferTemplate("hotels")).toBe("hotel"); expect(inferTemplate("flight-agents")).toBe("flight_agent"); });
  it("summarises weekday hours compactly", () => {
    const h = { mon: { mode: "open", open: "07:00", close: "21:00" }, tue: { mode: "open", open: "07:00", close: "21:00" }, sun: { mode: "closed" } } as const;
    expect(hoursSummary(h)).toBe("T2–T3 07:00–21:00; CN Đóng cửa");
  });
});
