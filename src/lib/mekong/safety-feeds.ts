import { XMLParser, XMLValidator } from "fast-xml-parser";
import { countryFromProfile } from "./countries";
import { sourceUrlMatches, safetyAlertSchema, type SafetyAlert } from "./safety";
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", parseTagValue: false, processEntities: false });
const record = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
const array = (v: unknown): unknown[] => Array.isArray(v) ? v : v ? [v] : [];
function text(v: unknown): string { if (typeof v === "string") return v; if (Array.isArray(v)) return v.map(text).join(" "); return Object.entries(record(v)).filter(([k]) => !k.startsWith("@_")).map(([, value]) => text(value)).join(" "); }
function clean(v: unknown) { return text(v).replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim(); }
function stamp(v: unknown) { const n = Date.parse(text(v)); return Number.isFinite(n) ? new Date(n).toISOString() : null; }
export function parseSafetyFeed(xml: string, adapter: "gdacs" | "govuk", source: { id: string; name: string; host: string }, now = Date.now()): Omit<SafetyAlert, "id" | "revision">[] {
  if (xml.length > 2000000 || /<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) throw new Error("Invalid official feed");
  const root = record(parser.parse(xml));
  const container = adapter === "gdacs" ? record(record(root["rss"])["channel"]) : record(root["feed"]);
  if (!Object.keys(container).length) throw new Error("Official feed format changed");
  const items = array(container[adapter === "gdacs" ? "item" : "entry"]);
  if (items.length > 1000) throw new Error("Official feed exceeds supported limit");
  const seen = new Set<string>();
  return items.flatMap(raw => {
    const r = record(raw), title = clean(r["title"]), summary = clean(r[adapter === "gdacs" ? "description" : "summary"]);
    const source_time = stamp(r[adapter === "gdacs" ? "gdacs:datemodified" : "updated"] ?? r["pubDate"]);
    if (!source_time || Date.parse(source_time) > now + 300000 || !title || !summary) return [];
    const links = array(r["link"]).map(record);
    let source_url = adapter === "gdacs" ? text(r["link"]).replace(/^http:\/\/www\.gdacs\.org\//, "https://www.gdacs.org/") : text(links.find(l => l["@_rel"] === "alternate")?.["@_href"]);
    source_url = source_url.replace(/&amp;/g, "&");
    if (!sourceUrlMatches(source_url, source.host)) return [];
    const common = { source_id: source.id, title: title.slice(0, 500), summary: summary.slice(0, 5000), translations: {}, source_url, source_name: source.name, source_time, verified_at: new Date(now).toISOString(), active: true, verification: "official_feed" as const };
    let candidate: unknown;
    if (adapter === "gdacs") {
      const lat = Number(text(record(r["geo:Point"])["geo:lat"])), lon = Number(text(record(r["geo:Point"])["geo:long"]));
      if (!text(record(r["geo:Point"])["geo:lat"]) || !text(record(r["geo:Point"])["geo:long"])) return [];
      const level = text(r["gdacs:alertlevel"]), type = text(r["gdacs:eventtype"]), external_key = `${type}:${text(r["gdacs:eventid"])}`;
      if (level !== "Orange" && level !== "Red") return [];
      const end = stamp(r["gdacs:todate"]), start = stamp(r["gdacs:fromdate"]) ?? source_time;
      // Earthquakes have instantaneous end times; 72h relevance is an app display TTL, not an invented official duration.
      const expiry = Math.max(end ? Date.parse(end) : 0, Date.parse(source_time) + 72 * 3600000);
      candidate = { ...common, external_key, kind: type === "TC" ? "storm" : type === "FL" ? "flood" : "disaster", severity: level === "Red" ? "severe" : "warning", starts_at: start, expires_at: new Date(expiry).toISOString(), area: { type: "point", latitude: lat, longitude: lon, radius_km: 50 }, area_label: `${clean(r["gdacs:country"]) || title} · within 50 km of official event point; footprint unknown` };
    } else {
      const country = countryFromProfile(title);
      if (!country) return [];
      candidate = { ...common, external_key: source_url, title: `Travel advice update · ${title}`, kind: "advisory", severity: "information", starts_at: source_time, expires_at: new Date(Date.parse(source_time) + 7 * 86400000).toISOString(), area: { type: "country", country_code: country }, area_label: `${title} · country advisory; read official regional details` };
    }
    const p = safetyAlertSchema.omit({ id: true, revision: true }).safeParse(candidate);
    if (!p.success || Date.parse(p.data.expires_at) <= now || seen.has(p.data.external_key)) return [];
    seen.add(p.data.external_key); return [p.data];
  });
}