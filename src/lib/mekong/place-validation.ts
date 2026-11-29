import { z } from "zod";
export const PUBLIC_CATEGORY_SLUGS = [
  "food",
  "coffee",
  "specialties",
  "flowers",
  "crafts",
  "hotels",
  "homestays",
  "culture",
  "festivals",
  "experiences",
  "services",
] as const;
export const FIAT_CODES =
  "AED AFN ALL AMD ANG AOA ARS AUD AWG AZN BAM BBD BDT BGN BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XOF XPF YER ZAR ZMW ZWG".split(
    " ",
  );
export function isPublicCategory(slug: string, active: boolean) {
  return active && !["tourism", "shopping"].includes(slug);
}
export function normalizedPlaceText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
export function isDuplicatePlace(
  a: { name: string; address: string; latitude: number | null; longitude: number | null },
  b: { name: string; address: string; latitude: number | null; longitude: number | null },
) {
  const sameName =
    normalizedPlaceText(a.name) !== "" &&
    normalizedPlaceText(a.name) === normalizedPlaceText(b.name);
  const sameAddress =
    normalizedPlaceText(a.address) !== "" &&
    normalizedPlaceText(a.address) === normalizedPlaceText(b.address);
  const nearby =
    a.latitude !== null &&
    a.longitude !== null &&
    b.latitude !== null &&
    b.longitude !== null &&
    Math.hypot(a.latitude - b.latitude, a.longitude - b.longitude) < 0.001;
  return sameName || (sameAddress && nearby);
}
export function validMapsUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (url.hostname === "maps.app.goo.gl" ||
        url.hostname === "maps.google.com" ||
        (["google.com", "www.google.com"].includes(url.hostname) &&
          url.pathname.startsWith("/maps")))
    );
  } catch {
    return false;
  }
}
const text = (max: number) => z.string().trim().max(max);
export const placeSchema = z
  .object({
    id: z.uuid().nullable(),
    name: text(120).min(1),
    name_vi: text(120).min(1),
    category_id: z.uuid(),
    region_id: z.uuid().nullable(),
    city: text(100).min(1),
    province: text(100).min(1),
    description: text(5000),
    description_vi: text(5000),
    translations: z
      .record(
        z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/),
        z.object({ name: text(120), description: text(5000) }),
      )
      .default({}),
    address: text(500),
    opening_hours: text(1000),
    contact: text(500),
    google_maps_url: text(500).refine(validMapsUrl, "Use a secure Google Maps link"),
    latitude: z.number().min(-90).max(90).nullable(),
    longitude: z.number().min(-180).max(180).nullable(),
    cover_path: text(300).nullable(),
    gallery_paths: z.array(text(300).min(1)).max(12),
    is_business: z.boolean(),
    is_published: z.boolean(),
    is_demo: z.boolean(),
    featured: z.boolean(),
    duplicate_acknowledged: z.boolean().default(false),
  })
  .refine(
    (p) => (p.latitude === null) === (p.longitude === null),
    "Supply both latitude and longitude",
  );
export const taxonomySchema = z.object({
  table: z.enum(["place_categories", "geographic_regions"]),
  id: z.uuid().nullable(),
  name: text(100).min(1),
  name_vi: text(100).min(1),
  slug: text(30)
    .regex(/^[a-z][a-z0-9-]*$/)
    .optional(),
  active: z.boolean(),
  sort_order: z.number().int().min(0).max(999).default(0),
  kind: z.enum(["country", "region", "province", "city", "district"]).default("city"),
  parent_id: z.uuid().nullable().default(null),
});
export const itemSchema = z.object({
  id: z.uuid().nullable(),
  place_id: z.uuid(),
  kind: z.enum(["menu", "product", "service"]),
  name: text(120).min(1),
  name_vi: text(120),
  description: text(1500),
  description_vi: text(1500),
  price_amount: z.number().min(0).max(999999999999).nullable(),
  currency_code: z
    .string()
    .refine((code) => FIAT_CODES.includes(code), "Use an original fiat currency code"),
  active: z.boolean(),
  sort_order: z.number().int().min(0).max(999),
});
export const claimSchema = z.object({
  place_id: z.uuid(),
  evidence: text(2000).min(20),
  contact: text(300).min(3),
});
export function originalPrice(amount: number | null, currency: string, locale = "en") {
  return amount === null
    ? locale === "vi"
      ? "Liên hệ để biết giá"
      : "Price on request"
    : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 4 }).format(amount)} ${currency}`;
}
export type PlaceInput = z.infer<typeof placeSchema>;
export type ItemInput = z.infer<typeof itemSchema>;
