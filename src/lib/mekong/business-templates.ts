import { LANGUAGE_CODES } from "./languages";
import { weekScheduleSchema } from "./opening-hours";
import { z } from "zod";
/** Client-safe business registration templates: groups, per-category field specs and server-checked schemas. */
export type FieldKind = "text" | "textarea" | "number" | "money" | "select" | "multi" | "bool" | "time" | "list";
export type FieldSpec = { key: string; vi: string; en: string; kind: FieldKind; required?: boolean; min?: number; options?: readonly (readonly [string, string, string])[]; fields?: FieldSpec[]; photo?: boolean; note?: [string, string] };
export type Family = "food" | "stay" | "flight" | "transport" | "self_drive" | "tour" | "attraction" | "service";
export type Template = { id: string; vi: string; en: string; group: string; family: Family; category: string; stars?: boolean };
export const TEMPLATE_GROUPS = [
  { id: "stay", vi: "Lưu trú", en: "Stay" }, { id: "food", vi: "Ăn uống", en: "Food & drink" }, { id: "move", vi: "Di chuyển", en: "Getting around" },
  { id: "tour", vi: "Tour & trải nghiệm", en: "Tours & experiences" }, { id: "other", vi: "Dịch vụ khác", en: "Other services" },
] as const;
export const TEMPLATES: readonly Template[] = [
  { id: "hotel", vi: "Khách sạn", en: "Hotel", group: "stay", family: "stay", category: "hotels", stars: true },
  { id: "homestay", vi: "Homestay", en: "Homestay", group: "stay", family: "stay", category: "homestays" },
  { id: "resort", vi: "Resort", en: "Resort", group: "stay", family: "stay", category: "hotels", stars: true },
  { id: "hostel", vi: "Hostel", en: "Hostel", group: "stay", family: "stay", category: "hotels" },
  { id: "serviced_apartment", vi: "Căn hộ dịch vụ", en: "Serviced apartment", group: "stay", family: "stay", category: "hotels" },
  { id: "restaurant", vi: "Nhà hàng", en: "Restaurant", group: "food", family: "food", category: "food" },
  { id: "cafe", vi: "Quán cà phê", en: "Café", group: "food", family: "food", category: "coffee" },
  { id: "bar", vi: "Bar/Pub", en: "Bar/Pub", group: "food", family: "food", category: "food" },
  { id: "specialties", vi: "Đặc sản & quà lưu niệm", en: "Specialties & souvenirs", group: "food", family: "food", category: "specialties" },
  { id: "flight_agent", vi: "Đại lý vé máy bay", en: "Flight ticket agent", group: "move", family: "flight", category: "flight-agents" },
  { id: "bus_tickets", vi: "Vé xe khách/nhà xe", en: "Bus tickets/coach operator", group: "move", family: "transport", category: "services" },
  { id: "self_drive", vi: "Cho thuê xe tự lái (xe máy / ô tô)", en: "Self-drive rental (motorbike / car)", group: "move", family: "self_drive", category: "services" },
  { id: "transfer", vi: "Đưa đón sân bay/taxi", en: "Airport transfer/taxi", group: "move", family: "transport", category: "services" },
  { id: "boat", vi: "Tàu thuyền/du thuyền", en: "Boats/cruises", group: "move", family: "transport", category: "experiences" },
  { id: "tour_company", vi: "Công ty lữ hành/Tour", en: "Tour operator", group: "tour", family: "tour", category: "experiences" },
  { id: "guide", vi: "Hướng dẫn viên", en: "Tour guide", group: "tour", family: "tour", category: "experiences" },
  { id: "workshop", vi: "Trải nghiệm/Workshop", en: "Experience/workshop", group: "tour", family: "tour", category: "experiences" },
  { id: "attraction", vi: "Điểm tham quan/khu du lịch", en: "Attraction/tourist area", group: "tour", family: "attraction", category: "culture" },
  { id: "spa", vi: "Spa/Massage", en: "Spa/massage", group: "other", family: "service", category: "services" },
  { id: "sim", vi: "SIM/eSIM du lịch", en: "Travel SIM/eSIM", group: "other", family: "service", category: "services" },
  { id: "photography", vi: "Chụp ảnh du lịch", en: "Travel photography", group: "other", family: "service", category: "services" },
  { id: "shopping", vi: "Mua sắm", en: "Shopping", group: "other", family: "service", category: "services" },
];
export const templateById = (id: string | null | undefined) => TEMPLATES.find(t => t.id === id) ?? null;
/** Existing businesses without a template: infer from their stored category; nothing else changes. */
export function inferTemplate(categorySlug: string | null | undefined) {
  return ({ coffee: "cafe", food: "restaurant", specialties: "specialties", hotels: "hotel", homestays: "homestay", "flight-agents": "flight_agent", experiences: "workshop", culture: "attraction" } as Record<string, string>)[categorySlug ?? ""] ?? "spa";
}
const yes = (vi: string, en: string, key: string) => [key, vi, en] as const;
const AMENITY_FOOD = [yes("Wi-Fi", "Wi-Fi", "wifi"), yes("Máy lạnh", "Air conditioning", "ac"), yes("Chỗ đậu xe", "Parking", "parking"), yes("View đẹp", "Nice view", "view"), yes("Phù hợp làm việc", "Good for working", "work"), yes("Thân thiện thú cưng", "Pet friendly", "pets"), yes("Có món chay", "Vegetarian options", "vegetarian"), yes("Có món halal", "Halal options", "halal")] as const;
const AMENITY_STAY = [yes("Wi-Fi", "Wi-Fi", "wifi"), yes("Ăn sáng", "Breakfast", "breakfast"), yes("Hồ bơi", "Pool", "pool"), yes("Bếp", "Kitchen", "kitchen"), yes("Máy giặt", "Washing machine", "laundry"), yes("Đưa đón", "Transfers", "transfer"), yes("Máy lạnh", "Air conditioning", "ac")] as const;
const F = (key: string, vi: string, en: string, kind: FieldKind, extra: Partial<FieldSpec> = {}): FieldSpec => ({ key, vi, en, kind, ...extra });
export const FAMILY_FIELDS: Record<Family, FieldSpec[]> = {
  food: [F("style", "Phong cách/ẩm thực", "Style/cuisine", "text", { required: true }), F("price_range", "Khoảng giá mỗi người", "Price per person", "text", { required: true }),
    F("menu", "Thực đơn", "Menu", "list", { required: true, min: 3, photo: true, fields: [F("name", "Tên món", "Item", "text", { required: true }), F("price", "Giá", "Price", "money", { required: true })] }),
    F("amenities", "Tiện ích", "Amenities", "multi", { options: AMENITY_FOOD }), F("seats", "Số chỗ ngồi", "Seats", "number"), F("reservations", "Nhận đặt bàn", "Takes reservations", "bool"), F("delivery", "Giao hàng", "Delivery", "bool")],
  stay: [F("stars", "Hạng sao", "Star rating", "select", { options: [1, 2, 3, 4, 5].map(n => [String(n), `${n}★`, `${n}★`] as const) }),
    F("rooms", "Loại phòng", "Room types", "list", { required: true, min: 1, photo: true, fields: [F("name", "Tên phòng", "Room", "text", { required: true }), F("max_guests", "Số khách tối đa", "Max guests", "number", { required: true }), F("bed", "Loại giường", "Bed type", "text"), F("price", "Giá/đêm", "Price/night", "money", { required: true }), F("count", "Số phòng", "Rooms", "number")] }),
    F("check_in", "Giờ nhận phòng", "Check-in", "time", { required: true }), F("check_out", "Giờ trả phòng", "Check-out", "time", { required: true }),
    F("amenities", "Tiện nghi", "Amenities", "multi", { options: AMENITY_STAY }), F("cancellation", "Chính sách huỷ", "Cancellation policy", "textarea", { required: true }), F("deposit", "Đặt cọc", "Deposit", "text"), F("rules", "Quy định (thú cưng, hút thuốc, giờ yên tĩnh)", "House rules (pets, smoking, quiet hours)", "textarea")],
  flight: [F("legal_name", "Tên pháp lý", "Legal name", "text", { required: true }), F("airlines", "Hãng bay phân phối", "Airlines sold", "text", { required: true }),
    F("ticket_types", "Loại vé", "Ticket types", "multi", { required: true, options: [yes("Nội địa", "Domestic", "domestic"), yes("Quốc tế", "International", "international")] }),
    F("routes", "Tuyến/khu vực thế mạnh", "Strong routes/regions", "text"), F("service_fee", "Phí dịch vụ", "Service fee", "text"), F("response_time", "Thời gian phản hồi báo giá", "Quote response time", "text", { required: true }),
    F("change_policy", "Chính sách đổi/hoàn", "Change/refund policy", "textarea"), F("iata", "Mã IATA/giấy phép (tuỳ chọn)", "IATA code/licence (optional)", "text")],
  transport: [F("vehicles", "Loại phương tiện & số chỗ", "Vehicle types & seats", "text", { required: true }), F("area", "Tuyến hoặc khu vực phục vụ", "Routes or service area", "text", { required: true }),
    F("prices", "Bảng giá", "Price table", "list", { required: true, min: 1, fields: [F("label", "Chuyến/hạng mục", "Trip/item", "text", { required: true }), F("price", "Giá", "Price", "money", { required: true }), F("unit", "Đơn vị", "Unit", "select", { options: [yes("Theo chuyến", "Per trip", "trip"), yes("Theo ngày", "Per day", "day")] })] }),
    F("with_driver", "Có tài xế", "With driver", "bool"), F("licence_deposit", "Yêu cầu bằng lái/đặt cọc", "Licence/deposit requirements", "text"), F("hours", "Giờ hoạt động", "Operating hours", "text")],
  self_drive: [
    F("vehicles", "Danh sách xe", "Vehicles", "list", { required: true, min: 1, photo: true, fields: [
      F("type", "Loại xe", "Type", "select", { required: true, options: [yes("Xe máy", "Motorbike", "motorbike"), yes("Ô tô", "Car", "car")] }), F("model", "Hãng & dòng xe", "Make & model", "text", { required: true }), F("year", "Năm", "Year", "number"), F("seats", "Số chỗ", "Seats", "number"),
      F("gearbox", "Hộp số", "Gearbox", "select", { options: [yes("Số sàn", "Manual", "manual"), yes("Tự động", "Automatic", "automatic")] }), F("fuel", "Nhiên liệu", "Fuel", "text"),
      F("price_day", "Giá/ngày", "Price/day", "money", { required: true }), F("price_week", "Giá/tuần", "Price/week", "money"), F("quantity", "Số lượng xe", "Units", "number")] }),
    F("required_docs", "Giấy tờ khách cần có", "Customer documents required", "multi", { required: true, options: [yes("Bằng lái hạng phù hợp", "Valid licence class", "licence"), yes("IDP cho khách nước ngoài", "IDP for foreign visitors", "idp"), yes("CCCD/hộ chiếu để xác minh", "ID card/passport for verification", "id_check")],
      note: ["Doanh nghiệp KHÔNG được giữ hộ chiếu của khách làm tài sản đặt cọc.", "Businesses must NOT keep a customer's passport as a deposit."] }),
    F("deposit_pi", "Đặt cọc (π)", "Deposit (π)", "number"), F("insurance", "Bảo hiểm", "Insurance", "bool"), F("insurance_scope", "Phạm vi bảo hiểm", "Insurance coverage", "text"),
    F("km_limit", "Giới hạn km/ngày", "Km limit/day", "number"), F("fuel_policy", "Chính sách xăng", "Fuel policy", "text"), F("delivery", "Giao/nhận xe tận nơi", "Delivery & pick-up", "bool"), F("delivery_fee", "Phí giao/nhận", "Delivery fee", "money"),
    F("helmet_raincoat", "Kèm mũ bảo hiểm/áo mưa (xe máy)", "Helmet/raincoat included (motorbike)", "bool"), F("min_age", "Độ tuổi tối thiểu", "Minimum age", "number"), F("allowed_area", "Khu vực được phép đi", "Allowed area", "text"), F("pickup_hours", "Giờ nhận/trả xe", "Pick-up/return hours", "text")],
  tour: [F("packages", "Gói", "Packages", "list", { required: true, min: 1, fields: [F("name", "Tên gói", "Package", "text", { required: true }), F("duration", "Thời lượng", "Duration", "text", { required: true }), F("price", "Giá/khách", "Price/guest", "money", { required: true }),
      F("summary", "Lịch trình tóm tắt", "Itinerary summary", "textarea"), F("includes", "Bao gồm", "Includes", "text"), F("excludes", "Không bao gồm", "Excludes", "text"), F("pickup", "Điểm đón", "Pick-up point", "text"), F("min_guests", "Số khách tối thiểu", "Min guests", "number"), F("max_guests", "Số khách tối đa", "Max guests", "number")] }),
    F("guide_languages", "Ngôn ngữ hướng dẫn", "Guiding languages", "text", { required: true }), F("licence", "Giấy phép lữ hành/thẻ HDV (tuỳ chọn)", "Tour licence/guide card (optional)", "text")],
  attraction: [F("ticket_adult", "Giá vé người lớn", "Adult ticket", "money", { required: true }), F("ticket_child", "Giá vé trẻ em", "Child ticket", "money"), F("visit_hours", "Giờ mở cửa", "Opening hours", "text", { required: true }), F("visit_duration", "Thời gian tham quan gợi ý", "Suggested visit time", "text"), F("amenities", "Tiện ích", "Amenities", "text")],
  service: [F("services", "Dịch vụ/sản phẩm", "Services/products", "list", { required: true, min: 1, fields: [F("name", "Tên", "Name", "text", { required: true }), F("price", "Giá", "Price", "money", { required: true }), F("duration", "Thời lượng", "Duration", "text")] })],
};
const str = z.string().trim().max(500);
const longStr = z.string().trim().max(2000);
const num = z.number().finite().min(0).max(1e12);
function fieldSchema(f: FieldSpec): z.ZodType {
  switch (f.kind) {
    case "text": case "time": return f.required ? str.min(1) : str.optional();
    case "select": { const keys = (f.options ?? []).map(o => o[0]); const one = z.string().refine(v => keys.includes(v)); return f.required ? one : z.union([one, z.literal("")]).optional(); }
    case "textarea": return f.required ? longStr.min(1) : longStr.optional();
    case "number": case "money": return f.required ? num : num.optional();
    case "bool": return z.boolean().optional();
    case "multi": { const keys = (f.options ?? []).map(o => o[0]); const arr = z.array(z.string().refine(v => keys.includes(v))).max(keys.length); return f.required ? arr.min(1) : arr.optional(); }
    case "list": {
      const item = z.object({ ...Object.fromEntries((f.fields ?? []).map(s => [s.key, fieldSchema(s)])), ...(f.photo ? { photo: z.string().max(300).optional() } : {}) });
      const arr = z.array(item).max(60); return f.required ? arr.min(f.min ?? 1) : arr.optional();
    }
  }
}
const schemas = new Map<Family, z.ZodType>();
/** Server-checked schema for a template family; the same required list drives the checklist and approval sheet. */
export function familySchema(family: Family) {
  let s = schemas.get(family);
  if (!s) { s = z.object(Object.fromEntries(FAMILY_FIELDS[family].map(f => [f.key, fieldSchema(f)]))); schemas.set(family, s); }
  return s;
}
export type DetailIssue = { key: string; vi: string; en: string };
/** Required category fields still missing or invalid for this template. */
export function missingDetails(templateId: string | null | undefined, details: unknown): DetailIssue[] {
  const t = templateById(templateId); if (!t) return [{ key: "template", vi: "Loại hình doanh nghiệp", en: "Business type" }];
  const r = familySchema(t.family).safeParse(details ?? {});
  if (r.success) return [];
  const keys = new Set(r.error.issues.map(i => String(i.path[0] ?? "")));
  return FAMILY_FIELDS[t.family].filter(f => keys.has(f.key)).map(f => ({ key: f.key, vi: f.vi, en: f.en }));
}
/** Drops empty optional values so stored JSON contains only what the merchant entered. */
export function cleanDetails(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cleanDetails).filter(v => v !== undefined);
  if (value && typeof value === "object") { const out: Record<string, unknown> = {}; for (const [k, v] of Object.entries(value)) { const c = cleanDetails(v); if (c !== undefined && c !== "" && !(Array.isArray(c) && !c.length)) out[k] = c; } return out; }
  return typeof value === "number" && !Number.isFinite(value) ? undefined : value;
}
export const WEEKDAYS = [["mon", "T2", "Mon"], ["tue", "T3", "Tue"], ["wed", "T4", "Wed"], ["thu", "T5", "Thu"], ["fri", "T6", "Fri"], ["sat", "T7", "Sat"], ["sun", "CN", "Sun"]] as const;
export type DayHours = { mode: "open" | "24h" | "closed"; open?: string; close?: string };
export const weekHoursSchema = z.record(z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]), z.object({ mode: z.enum(["open", "24h", "closed"]), open: z.string().regex(/^\d{2}:\d{2}$/).optional(), close: z.string().regex(/^\d{2}:\d{2}$/).optional() }));
/** Compact text summary ("T2–T6 07:00–21:00; CN Đóng cửa") stored in the legacy opening_hours column. */
export function hoursSummary(h: Partial<Record<string, DayHours>>, vi = true) {
  const label = (d: DayHours | undefined) => !d ? "" : d.mode === "24h" ? (vi ? "Mở 24h" : "Open 24h") : d.mode === "closed" ? (vi ? "Đóng cửa" : "Closed") : d.open && d.close ? `${d.open}–${d.close}` : "";
  const parts: string[] = []; let i = 0;
  while (i < WEEKDAYS.length) {
    const l = label(h[WEEKDAYS[i]![0]]); let j = i;
    while (j + 1 < WEEKDAYS.length && label(h[WEEKDAYS[j + 1]![0]]) === l) j++;
    if (l) { const a = WEEKDAYS[i]![vi ? 1 : 2], b = WEEKDAYS[j]![vi ? 1 : 2]; parts.push(`${i === j ? a : `${a}–${b}`} ${l}`); }
    i = j + 1;
  }
  return parts.join("; ").slice(0, 500);
}
export const generalSchema = z.object({
  email: z.union([z.literal(""), z.email().max(200)]).optional(), website: z.union([z.literal(""), z.url().max(500).refine(u => u.startsWith("https://"))]).optional(),
  languages: z.string().max(200).optional(), served_languages: z.array(z.enum(LANGUAGE_CODES)).max(30).optional(), hours_v2: weekScheduleSchema.optional(), logo_path: z.string().max(300).optional(), hours: weekHoursSchema.optional(),
  pi_payments: z.boolean().optional(),
});
export const businessExtrasSchema = z.object({
  place_id: z.uuid(), template: z.string().regex(/^[a-z_]{2,40}$/).refine(t => !!templateById(t), "Unknown business type"),
  details: z.record(z.string(), z.unknown()), general: generalSchema,
  private: z.object({ licence_number: z.string().trim().max(80), licence_path: z.string().max(300).nullable(), representative_name: z.string().trim().max(120) }).optional(),
});
