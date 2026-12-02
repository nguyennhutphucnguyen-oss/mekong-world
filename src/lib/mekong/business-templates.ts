import { LANGUAGE_CODES } from "./languages";
import { weekScheduleSchema } from "./opening-hours";
import { z } from "zod";
/** Client-safe business registration templates: groups, per-category field specs and server-checked schemas. */
export type FieldKind = "text" | "textarea" | "number" | "money" | "select" | "multi" | "bool" | "time" | "list" | "tags" | "band" | "stars" | "policy" | "langs" | "hours";
export type FieldSpec = { key: string; vi: string; en: string; kind: FieldKind; required?: boolean; min?: number; options?: readonly (readonly [string, string, string])[]; fields?: FieldSpec[]; photo?: boolean; note?: [string, string]; groups?: readonly { vi: string; en: string; keys: readonly string[] }[]; max?: number; other?: boolean; search?: boolean; legacy?: boolean; placeholder?: [string, string] };
export type Family = "food" | "stay" | "flight" | "transport" | "self_drive" | "tour" | "attraction" | "service" | "other";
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
  { id: "other", vi: "Khác", en: "Other", group: "other", family: "other", category: "services" },
];
/** Step-1 picker: 16 types in 4 groups. Retired ids stay valid for saved listings and map to a tile below. */
export const PICKER_GROUPS = [
  { id: "stay", vi: "Lưu trú", en: "Stay", items: [["hotel", "Khách sạn", "Hotel"], ["homestay", "Homestay / Hostel", "Homestay / Hostel"], ["resort", "Resort", "Resort"], ["serviced_apartment", "Căn hộ dịch vụ", "Serviced apartment"]] },
  { id: "food", vi: "Ăn uống", en: "Food & drink", items: [["restaurant", "Nhà hàng", "Restaurant"], ["cafe", "Cà phê", "Café"], ["bar", "Bar / Pub", "Bar / Pub"], ["specialties", "Đặc sản & quà lưu niệm", "Specialties & souvenirs"]] },
  { id: "tour", vi: "Trải nghiệm", en: "Experiences", items: [["tour_company", "Tour / Lữ hành", "Tours / Travel"], ["attraction", "Điểm tham quan", "Attraction"], ["workshop", "Workshop", "Workshop"], ["spa", "Spa / Massage", "Spa / Massage"]] },
  { id: "move", vi: "Di chuyển & dịch vụ", en: "Transport & services", items: [["flight_agent", "Vé máy bay / xe khách", "Flight / bus tickets"], ["self_drive", "Thuê xe / Taxi", "Car rental / Taxi"], ["boat", "Tàu thuyền", "Boats"], ["other", "Khác", "Other"]] },
] as const;
export const LEGACY_PICK: Record<string, string> = { hostel: "homestay", guide: "tour_company", bus_tickets: "flight_agent", transfer: "self_drive", sim: "other", photography: "other", shopping: "other" };
export const pickerId = (id: string) => LEGACY_PICK[id] ?? id;
export const templateById = (id: string | null | undefined) => TEMPLATES.find(t => t.id === id) ?? null;
/** Existing businesses without a template: infer from their stored category; nothing else changes. */
export function inferTemplate(categorySlug: string | null | undefined) {
  return ({ coffee: "cafe", food: "restaurant", specialties: "specialties", hotels: "hotel", homestays: "homestay", "flight-agents": "flight_agent", experiences: "workshop", culture: "attraction" } as Record<string, string>)[categorySlug ?? ""] ?? "spa";
}
const yes = (vi: string, en: string, key: string) => [key, vi, en] as const;
const AMENITY_FOOD = [yes("Wi-Fi", "Wi-Fi", "wifi"), yes("Máy lạnh", "Air conditioning", "ac"), yes("Chỗ đậu xe", "Parking", "parking"), yes("View đẹp", "Nice view", "view"), yes("Phù hợp làm việc", "Good for working", "work"), yes("Thân thiện thú cưng", "Pet friendly", "pets"), yes("Có món chay", "Vegetarian options", "vegetarian"), yes("Có món halal", "Halal options", "halal")] as const;
const AMENITY_STAY = [yes("Wi-Fi", "Wi-Fi", "wifi"), yes("Ăn sáng", "Breakfast", "breakfast"), yes("Hồ bơi", "Pool", "pool"), yes("Bếp", "Kitchen", "kitchen"), yes("Máy giặt", "Washing machine", "laundry"), yes("Đưa đón", "Transfers", "transfer"), yes("Máy lạnh", "Air conditioning", "ac")] as const;

const o3 = (rows: string) => rows.split("|").map(x => { const [k, vi, en] = x.split("~"); return [k!, vi!, en ?? vi!] as const; });
export const CUISINE = o3("cafe_trad~Cà phê truyền thống~Traditional coffee|specialty~Specialty/rang xay~Specialty/roastery|garden~Cà phê sân vườn~Garden café|view~Cà phê view~Café with a view|work~Cà phê làm việc~Work-friendly café|tea~Trà & trà sữa~Tea & milk tea|pastry~Bánh ngọt~Pastries|acoustic~Acoustic/nhạc sống~Acoustic/live music|vn~Món Việt~Vietnamese|mekong~Miền Tây/đặc sản địa phương~Mekong/local specialties|seafood~Hải sản~Seafood|hotpot~Lẩu & nướng~Hotpot & grill|veg~Chay~Vegetarian|kr~Hàn~Korean|jp~Nhật~Japanese|th~Thái~Thai|cn~Trung~Chinese|eu~Âu/Ý~European/Italian|halal~Halal~Halal|street~Ăn vặt/đường phố~Street food|buffet~Buffet~Buffet|cocktail~Cocktail~Cocktails|craft~Bia thủ công~Craft beer|rooftop~Rooftop~Rooftop|sports~Pub thể thao~Sports pub|live~Nhạc sống~Live music");
const CUISINE_GROUPS = [{ vi: "Cà phê", en: "Café", keys: ["cafe_trad", "specialty", "garden", "view", "work", "tea", "pastry", "acoustic"] }, { vi: "Nhà hàng", en: "Restaurant", keys: ["vn", "mekong", "seafood", "hotpot", "veg", "kr", "jp", "th", "cn", "eu", "halal", "street", "buffet"] }, { vi: "Bar", en: "Bar", keys: ["cocktail", "craft", "rooftop", "sports", "live"] }] as const;
export const PRICE_BANDS = o3("1~₫ Bình dân~₫ Budget|2~₫₫ Trung bình~₫₫ Moderate|3~₫₫₫ Cao cấp~₫₫₫ Upscale|4~₫₫₫₫ Sang trọng~₫₫₫₫ Luxury");
export const CANCEL_PRESETS = o3("flexible~Linh hoạt — huỷ miễn phí đến 24 giờ trước~Flexible — free cancellation up to 24 hours before|moderate~Vừa phải — huỷ miễn phí đến 5 ngày trước~Moderate — free cancellation up to 5 days before|strict~Nghiêm ngặt — hoàn 50% nếu huỷ trước 7 ngày~Strict — 50% refund if cancelled 7+ days before");
export const AIRLINES = o3("VN~Vietnam Airlines|VJ~Vietjet Air|QH~Bamboo Airways|VU~Vietravel Airlines|0V~VASCO|SQ~Singapore Airlines|TR~Scoot|TG~Thai Airways|FD~Thai AirAsia|AK~AirAsia|MH~Malaysia Airlines|GA~Garuda Indonesia|PR~Philippine Airlines|5J~Cebu Pacific|KE~Korean Air|OZ~Asiana Airlines|7C~Jeju Air|VJC~T'way Air|JL~Japan Airlines|NH~ANA|CX~Cathay Pacific|CI~China Airlines|BR~EVA Air|CA~Air China|MU~China Eastern|CZ~China Southern|EK~Emirates|QR~Qatar Airways|EY~Etihad Airways|TK~Turkish Airlines|AF~Air France|LH~Lufthansa|BA~British Airways|KL~KLM|QF~Qantas|AI~Air India|6E~IndiGo|K6~Cambodia Angkor Air|QV~Lao Airlines|8M~Myanmar Airways International");
const BEDS = o3("single~Giường đơn~Single|double~Giường đôi~Double|twin~2 giường đơn~Twin|queen~Queen~Queen|king~King~King|bunk~Giường tầng~Bunk bed|floor~Nệm sàn~Floor mattress");
const FUELS = o3("petrol~Xăng~Petrol|diesel~Dầu diesel~Diesel|electric~Điện~Electric|hybrid~Hybrid~Hybrid");
const FUEL_POLICY = o3("full~Nhận đầy, trả đầy~Full to full|same~Nhận sao, trả vậy~Same to same|km~Tính theo km~Charged per km");
const RESPONSE = o3("1h~Trong 1 giờ~Within 1 hour|4h~Trong 4 giờ~Within 4 hours|24h~Trong 24 giờ~Within 24 hours|48h~Trong 48 giờ~Within 48 hours");
const VISIT = o3("30m~30 phút~30 minutes|1h~1 giờ~1 hour|2h~2 giờ~2 hours|half~Nửa ngày~Half a day|full~Cả ngày~Full day");
const SERVICE_TIME = o3("30m~30 phút~30 minutes|60m~60 phút~60 minutes|90m~90 phút~90 minutes|120m~120 phút~120 minutes|half~Nửa ngày~Half a day|full~Cả ngày~Full day");
const TRANSPORT_VEHICLES = o3("car4~Xe 4 chỗ~4-seat car|car7~Xe 7 chỗ~7-seat car|van16~Xe 16 chỗ~16-seat van|bus29~Xe 29 chỗ~29-seat bus|bus45~Xe 45 chỗ~45-seat coach|limo~Limousine~Limousine|sleeper~Xe giường nằm~Sleeper bus|motorbike~Xe máy~Motorbike|boat~Tàu/thuyền~Boat");
const ATTRACTION_AMENITY = o3("parking~Chỗ đậu xe~Parking|wc~Nhà vệ sinh~Toilets|food~Khu ăn uống~Food area|wheelchair~Lối đi xe lăn~Wheelchair access|guide~Có hướng dẫn~Guided tours|kids~Khu trẻ em~Kids area|wifi~Wi-Fi~Wi-Fi");

const F = (key: string, vi: string, en: string, kind: FieldKind, extra: Partial<FieldSpec> = {}): FieldSpec => ({ key, vi, en, kind, ...extra });
export const FAMILY_FIELDS: Record<Family, FieldSpec[]> = {
  food: [F("style", "Phong cách/ẩm thực", "Style/cuisine", "tags", { required: true, options: CUISINE, groups: CUISINE_GROUPS, max: 3, other: true, legacy: true }), F("price_range", "Khoảng giá mỗi người", "Price per person", "band", { required: true, options: PRICE_BANDS, legacy: true }),
    F("menu", "Thực đơn", "Menu", "list", { required: true, min: 3, photo: true, fields: [F("name", "Tên món", "Item", "text", { required: true }), F("price", "Giá", "Price", "money", { required: true })] }),
    F("amenities", "Tiện ích", "Amenities", "multi", { options: AMENITY_FOOD }), F("seats", "Số chỗ ngồi", "Seats", "number"), F("reservations", "Nhận đặt bàn", "Takes reservations", "bool"), F("delivery", "Giao hàng", "Delivery", "bool")],
  stay: [F("stars", "Hạng sao", "Star rating", "stars", { options: [1, 2, 3, 4, 5].map(n => [String(n), `${n}★`, `${n}★`] as const) }),
    F("rooms", "Loại phòng", "Room types", "list", { required: true, min: 1, photo: true, fields: [F("name", "Tên phòng", "Room", "text", { required: true }), F("max_guests", "Số khách tối đa", "Max guests", "number", { required: true }), F("bed", "Loại giường", "Bed type", "select", { options: BEDS, legacy: true }), F("price", "Giá/đêm", "Price/night", "money", { required: true }), F("count", "Số phòng", "Rooms", "number")] }),
    F("check_in", "Giờ nhận phòng", "Check-in", "time", { required: true }), F("check_out", "Giờ trả phòng", "Check-out", "time", { required: true }),
    F("amenities", "Tiện nghi", "Amenities", "multi", { options: AMENITY_STAY }), F("cancellation", "Chính sách huỷ", "Cancellation policy", "policy", { required: true, options: CANCEL_PRESETS }), F("deposit", "Đặt cọc", "Deposit", "text", { placeholder: ["VD: 30% khi đặt phòng", "e.g. 30% when booking"] }), F("rules", "Quy định (thú cưng, hút thuốc, giờ yên tĩnh)", "House rules (pets, smoking, quiet hours)", "textarea")],
  flight: [F("legal_name", "Tên pháp lý", "Legal name", "text", { required: true }), F("airlines", "Hãng bay phân phối", "Airlines sold", "tags", { required: true, options: AIRLINES, search: true, other: true, legacy: true }),
    F("ticket_types", "Loại vé", "Ticket types", "multi", { required: true, options: [yes("Nội địa", "Domestic", "domestic"), yes("Quốc tế", "International", "international"), yes("Một chiều", "One-way", "oneway"), yes("Khứ hồi", "Return", "return"), yes("Vé đoàn", "Group tickets", "group"), yes("Hạng thương gia", "Business class", "business")] }),
    F("routes", "Tuyến/khu vực thế mạnh", "Strong routes/regions", "text"), F("service_fee", "Phí dịch vụ", "Service fee", "text"), F("response_time", "Thời gian phản hồi báo giá", "Quote response time", "select", { required: true, options: RESPONSE, legacy: true }),
    F("change_policy", "Chính sách đổi/hoàn", "Change/refund policy", "policy", { options: CANCEL_PRESETS }), F("iata", "Mã IATA/giấy phép (tuỳ chọn)", "IATA code/licence (optional)", "text")],
  transport: [F("vehicles", "Loại phương tiện & số chỗ", "Vehicle types & seats", "multi", { required: true, options: TRANSPORT_VEHICLES, legacy: true }), F("area", "Tuyến hoặc khu vực phục vụ", "Routes or service area", "text", { required: true }),
    F("prices", "Bảng giá", "Price table", "list", { required: true, min: 1, fields: [F("label", "Chuyến/hạng mục", "Trip/item", "text", { required: true }), F("price", "Giá", "Price", "money", { required: true }), F("unit", "Đơn vị", "Unit", "select", { options: [yes("Theo chuyến", "Per trip", "trip"), yes("Theo ngày", "Per day", "day")] })] }),
    F("with_driver", "Có tài xế", "With driver", "bool"), F("licence_deposit", "Yêu cầu bằng lái/đặt cọc", "Licence/deposit requirements", "text"), F("hours", "Giờ hoạt động", "Operating hours", "text")],
  self_drive: [
    F("vehicles", "Danh sách xe", "Vehicles", "list", { required: true, min: 1, photo: true, fields: [
      F("type", "Loại xe", "Type", "select", { required: true, options: [yes("Xe máy", "Motorbike", "motorbike"), yes("Ô tô", "Car", "car")] }), F("model", "Hãng & dòng xe", "Make & model", "text", { required: true }), F("year", "Năm", "Year", "number"), F("seats", "Số chỗ", "Seats", "number"),
      F("gearbox", "Hộp số", "Gearbox", "select", { options: [yes("Số sàn", "Manual", "manual"), yes("Tự động", "Automatic", "automatic")] }), F("fuel", "Nhiên liệu", "Fuel", "select", { options: FUELS, legacy: true }),
      F("price_day", "Giá/ngày", "Price/day", "money", { required: true }), F("price_week", "Giá/tuần", "Price/week", "money"), F("quantity", "Số lượng xe", "Units", "number")] }),
    F("required_docs", "Giấy tờ khách cần có", "Customer documents required", "multi", { required: true, options: [yes("Bằng lái hạng phù hợp", "Valid licence class", "licence"), yes("IDP cho khách nước ngoài", "IDP for foreign visitors", "idp"), yes("CCCD/hộ chiếu để xác minh", "ID card/passport for verification", "id_check")],
      note: ["Doanh nghiệp KHÔNG được giữ hộ chiếu của khách làm tài sản đặt cọc.", "Businesses must NOT keep a customer's passport as a deposit."] }),
    F("deposit_pi", "Đặt cọc (π)", "Deposit (π)", "number"), F("insurance", "Bảo hiểm", "Insurance", "bool"), F("insurance_scope", "Phạm vi bảo hiểm", "Insurance coverage", "text"),
    F("km_limit", "Giới hạn km/ngày", "Km limit/day", "number"), F("fuel_policy", "Chính sách xăng", "Fuel policy", "select", { options: FUEL_POLICY, legacy: true }), F("delivery", "Giao/nhận xe tận nơi", "Delivery & pick-up", "bool"), F("delivery_fee", "Phí giao/nhận", "Delivery fee", "money"),
    F("helmet_raincoat", "Kèm mũ bảo hiểm/áo mưa (xe máy)", "Helmet/raincoat included (motorbike)", "bool"), F("min_age", "Độ tuổi tối thiểu", "Minimum age", "number"), F("allowed_area", "Khu vực được phép đi", "Allowed area", "text"), F("pickup_hours", "Giờ nhận/trả xe", "Pick-up/return hours", "text")],
  tour: [F("packages", "Gói", "Packages", "list", { required: true, min: 1, fields: [F("name", "Tên gói", "Package", "text", { required: true }), F("duration", "Thời lượng (giờ)", "Duration (hours)", "hours", { required: true, legacy: true }), F("price", "Giá/khách", "Price/guest", "money", { required: true }),
      F("summary", "Lịch trình tóm tắt", "Itinerary summary", "textarea"), F("includes", "Bao gồm", "Includes", "text"), F("excludes", "Không bao gồm", "Excludes", "text"), F("pickup", "Điểm đón", "Pick-up point", "text"), F("min_guests", "Số khách tối thiểu", "Min guests", "number"), F("max_guests", "Số khách tối đa", "Max guests", "number")] }),
    F("guide_languages", "Ngôn ngữ hướng dẫn", "Guiding languages", "langs", { required: true, legacy: true }), F("licence", "Giấy phép lữ hành/thẻ HDV (tuỳ chọn)", "Tour licence/guide card (optional)", "text")],
  attraction: [F("ticket_adult", "Giá vé người lớn", "Adult ticket", "money", { required: true }), F("ticket_child", "Giá vé trẻ em", "Child ticket", "money"), F("visit_hours", "Giờ mở cửa", "Opening hours", "text", { required: true }), F("visit_duration", "Thời gian tham quan gợi ý", "Suggested visit time", "select", { options: VISIT, legacy: true }), F("amenities", "Tiện ích", "Amenities", "multi", { options: ATTRACTION_AMENITY, legacy: true })],
  other: [F("other_type", "Tên loại hình", "Business type name", "text", { required: true }), F("services", "Dịch vụ/sản phẩm", "Services/products", "list", { required: true, min: 1, fields: [F("name", "Tên", "Name", "text", { required: true }), F("price", "Giá", "Price", "money", { required: true })] })],
  service: [F("services", "Dịch vụ/sản phẩm", "Services/products", "list", { required: true, min: 1, fields: [F("name", "Tên", "Name", "text", { required: true }), F("price", "Giá", "Price", "money", { required: true }), F("duration", "Thời lượng", "Duration", "select", { options: SERVICE_TIME, legacy: true })] })],
};
const str = z.string().trim().max(500);
const longStr = z.string().trim().max(2000);
const num = z.number().finite().min(0).max(1e12);
function fieldSchema(f: FieldSpec): z.ZodType {
  const base = kindSchema(f);
  // Older listings saved free text for fields that are now choices; keep them valid until edited.
  return f.legacy ? (f.required ? z.union([base, str.min(1)]) : z.union([base, str]).optional()) : base;
}
function kindSchema(f: FieldSpec): z.ZodType {
  const keys = (f.options ?? []).map(o => o[0]);
  switch (f.kind) {
    case "tags": { const arr = z.array(z.string().max(60).refine(v => keys.includes(v) || (!!f.other && v.startsWith("other:") && v.length > 6))).max(f.max ?? 60).refine(a => a.filter(v => v.startsWith("other:")).length <= 1); return f.required ? arr.min(1) : arr.optional(); }
    case "band": { const b = z.object({ band: z.string().refine(v => keys.includes(v)), from: num.optional(), to: num.optional() }).refine(v => v.from === undefined || v.to === undefined || v.to >= v.from); return f.required ? b : b.optional(); }
    case "stars": case "policy": { const one = f.kind === "policy" ? longStr.min(1) : z.string().refine(v => keys.includes(v)); return f.required ? one : z.union([one, z.literal("")]).optional(); }
    case "langs": { const arr = z.array(z.enum(LANGUAGE_CODES)).max(30); return f.required ? arr.min(1) : arr.optional(); }
    case "hours": { const h = z.number().min(0.5).max(720); return f.required ? h : h.optional(); }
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
  templates: z.array(z.string().refine(t => !!templateById(t))).max(5).optional(),
  details: z.record(z.string(), z.unknown()), general: generalSchema,
  private: z.object({ licence_number: z.string().trim().max(80), licence_path: z.string().max(300).nullable(), representative_name: z.string().trim().max(120) }).optional(),
});
