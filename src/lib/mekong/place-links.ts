import { z } from "zod";
/** Official delivery storefront domains; a link must be https on one of these hosts (or a subdomain). */
export const DELIVERY_PROVIDERS = [
  { id: "grabfood", name: "GrabFood", hosts: ["grab.com", "grab.onelink.me"] },
  { id: "shopeefood", name: "ShopeeFood", hosts: ["shopeefood.vn", "shopee.vn", "foody.vn"] },
  { id: "befood", name: "beFood", hosts: ["be.com.vn"] },
  { id: "xanhsm", name: "Xanh SM Ngon", hosts: ["xanhsm.com", "greensm.com"] },
  { id: "gofood", name: "GoFood", hosts: ["gojek.com", "gofood.co.id"] },
  { id: "foodpanda", name: "foodpanda", hosts: ["foodpanda.com", "foodpanda.sg", "foodpanda.my", "foodpanda.co.th", "foodpanda.com.kh", "foodpanda.la", "foodpanda.ph", "foodpanda.com.tw", "foodpanda.hk", "foodpanda.pk"] },
  { id: "lineman", name: "LINE MAN", hosts: ["lineman.line.me", "lineman.app"] },
  { id: "ubereats", name: "Uber Eats", hosts: ["ubereats.com"] },
  { id: "doordash", name: "DoorDash", hosts: ["doordash.com"] },
  { id: "deliveroo", name: "Deliveroo", hosts: ["deliveroo.co.uk", "deliveroo.fr", "deliveroo.com", "deliveroo.ae", "deliveroo.it", "deliveroo.be", "deliveroo.sg", "deliveroo.hk"] },
  { id: "justeat", name: "Just Eat", hosts: ["just-eat.co.uk", "just-eat.com", "lieferando.de", "thuisbezorgd.nl", "menulog.com.au"] },
  { id: "wolt", name: "Wolt", hosts: ["wolt.com"] },
  { id: "glovo", name: "Glovo", hosts: ["glovoapp.com"] },
  { id: "swiggy", name: "Swiggy", hosts: ["swiggy.com"] },
  { id: "zomato", name: "Zomato", hosts: ["zomato.com"] },
  { id: "talabat", name: "talabat", hosts: ["talabat.com"] },
  { id: "rappi", name: "Rappi", hosts: ["rappi.com", "rappi.com.mx", "rappi.com.co", "rappi.com.br"] },
  { id: "ifood", name: "iFood", hosts: ["ifood.com.br"] },
  { id: "baemin", name: "Baemin", hosts: ["baemin.com"] },
  { id: "meituan", name: "Meituan", hosts: ["meituan.com"] },
  { id: "eleme", name: "Ele.me", hosts: ["ele.me"] },
] as const;
function host(url: string): string | null { try { const u = new URL(url); return u.protocol === "https:" ? u.hostname.toLowerCase() : null; } catch { return null; } }
const onHost = (h: string, d: string) => h === d || h.endsWith(`.${d}`);
/** Returns the delivery provider for an official https storefront link, or null. */
export function deliveryProvider(url: string) { const h = host(url); return h ? DELIVERY_PROVIDERS.find(p => p.hosts.some(d => onHost(h, d))) ?? null : null; }
const deliveryLinksBase = z.array(z.string().trim().max(500).refine(u => !!deliveryProvider(u), "Use an official https delivery storefront link"))
  .max(6).transform(list => [...new Set(list)].map(url => ({ provider: deliveryProvider(url)!.id, url })));
/** Accepts raw URLs or already-parsed {provider,url} entries, so client and server parses agree. */
export const deliveryLinksSchema = z.preprocess(v => Array.isArray(v) ? v.map(x => x && typeof x === "object" && "url" in x ? (x as { url: unknown }).url : x) : v, deliveryLinksBase);
export const roomBookingSchema = z.string().trim().max(500).refine(u => u === "" || !!host(u), "Use an https booking link").default("");
export const FOOD_CATEGORIES = ["food", "coffee"] as const, STAY_CATEGORIES = ["hotels", "homestays"] as const;
export const offersDelivery = (category: string) => (FOOD_CATEGORIES as readonly string[]).includes(category);
export const offersRooms = (category: string) => (STAY_CATEGORIES as readonly string[]).includes(category);
/** Reads stored links back, keeping only entries that still validate. */
export function storedDeliveryLinks(value: unknown): { provider: string; name: string; url: string }[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(v => { const url = v && typeof v === "object" && "url" in v && typeof v.url === "string" ? v.url : ""; const p = deliveryProvider(url); return p ? [{ provider: p.id, name: p.name, url }] : []; });
}
export interface Point { latitude: number; longitude: number }
/** Booking link for a ride provider; only Uber documents pickup/drop-off prefill, others open their official page. */
export function rideLink(provider: { name: string; source_url: string }, destination: Point & { name: string; address: string }, pickup: Point | null): { url: string; prefilled: boolean } {
  if (/uber/i.test(provider.name)) {
    const q = new URLSearchParams({ action: "setPickup" });
    if (pickup) { q.set("pickup[latitude]", String(pickup.latitude)); q.set("pickup[longitude]", String(pickup.longitude)); } else q.set("pickup", "my_location");
    q.set("dropoff[latitude]", String(destination.latitude)); q.set("dropoff[longitude]", String(destination.longitude)); q.set("dropoff[nickname]", destination.name); q.set("dropoff[formatted_address]", destination.address);
    return { url: `https://m.uber.com/ul/?${q.toString()}`, prefilled: true };
  }
  return { url: provider.source_url, prefilled: false };
}
/** tel: link from free-text contact, or null when no plausible phone number is present. */
export function phoneLink(contact: string): string | null { const m = contact.match(/\+?\d[\d ().-]{5,}\d/); if (!m) return null; const digits = m[0].replace(/[^\d+]/g, ""); return digits.replace(/\D/g, "").length >= 6 ? `tel:${digits}` : null; }
