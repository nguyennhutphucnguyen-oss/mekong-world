import { z } from "zod";
import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import booleanIntersects from "@turf/boolean-intersects";
import pointToLineDistance from "@turf/point-to-line-distance";
import { point, polygon, lineString } from "@turf/helpers";
import { countrySchema, distanceKm } from "./global-places";
import { coordinatesSchema } from "./weather";
export const SAFETY_KINDS = ["storm", "flood", "disaster", "war", "riot", "terrorism", "transport", "advisory"] as const;
const position = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const ring = z.array(position).min(4).max(1000).refine(r => { const a = r[0], b = r[r.length - 1]; return !!a && !!b && a[0] === b[0] && a[1] === b[1]; }, "Close each affected-area polygon ring");
export const areaSchema = z.discriminatedUnion("type", [
  coordinatesSchema.extend({ type: z.literal("point"), radius_km: z.number().min(0).max(50) }),
  z.object({ type: z.literal("country"), country_code: countrySchema }),
  z.object({ type: z.literal("Polygon"), coordinates: z.array(ring).min(1).max(20) }),
]);
export type SafetyArea = z.infer<typeof areaSchema>;
export const safetyAlertSchema = z.object({ id: z.uuid(), source_id: z.uuid(), external_key: z.string(), title: z.string().min(1).max(500), summary: z.string().min(1).max(5000), translations: z.record(z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/), z.string().max(5000)), kind: z.enum(SAFETY_KINDS), severity: z.enum(["information", "warning", "severe"]), source_url: z.string().url(), source_name: z.string(), source_time: z.iso.datetime({ offset: true }), verified_at: z.iso.datetime({ offset: true }), expires_at: z.iso.datetime({ offset: true }), starts_at: z.iso.datetime({ offset: true }), area: areaSchema, area_label: z.string().min(1).max(300), active: z.boolean(), verification: z.enum(["official_feed", "founder_review"]), revision: z.number().int() });
export type SafetyAlert = z.infer<typeof safetyAlertSchema>;
export const publicSourceUrl = z.string().max(1500).refine(value => { try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password && /^[a-z][a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) && !/(^|\.)(localhost|local|internal)$/.test(u.hostname); } catch { return false; } }, "Use a public HTTPS source URL");
export function sourceUrlMatches(value: string, host: string) { const p = publicSourceUrl.safeParse(value); return p.success && new URL(value).hostname === host.toLowerCase(); }
export const sourceEditSchema = z.object({ id: z.uuid().nullable(), revision: z.number().int().min(0), name: z.string().trim().min(1).max(150), host: z.string().regex(/^[a-z][a-z0-9.-]+\.[a-z]{2,}$/), source_url: publicSourceUrl, adapter: z.enum(["manual", "gdacs", "govuk", "met"]), license: z.string().trim().min(4).max(1000), active: z.boolean(), contact: z.string().max(300).refine(v => v === "" || z.email().safeParse(v).success || publicSourceUrl.safeParse(v).success, "Use a public business email or contact page"), terms_accepted_at: z.iso.datetime({ offset: true }).nullable() }).refine(s => sourceUrlMatches(s.source_url, s.host), "Source hostname mismatch").refine(s => s.adapter !== "met" || !s.active || (!!s.contact && !!s.terms_accepted_at), "MET Norway requires human terms acceptance and public contact");
export const alertEditSchema = safetyAlertSchema.omit({ id: true, external_key: true, source_name: true, verified_at: true, verification: true }).extend({ id: z.uuid().nullable(), source_url: publicSourceUrl, evidence: z.string().trim().min(10).max(2000), source_verified: z.literal(true) }).superRefine((a, ctx) => { if (Date.parse(a.source_time) > Date.now() + 300000 || Date.parse(a.expires_at) <= Date.parse(a.source_time) || Date.parse(a.expires_at) <= Date.parse(a.starts_at)) ctx.addIssue({ code: "custom", message: "Use valid source and expiry timestamps" }); });
export type SafetyPoint = { latitude: number | null; longitude: number | null; country_code?: string | undefined; date?: string };
export function areaMatches(area: SafetyArea, location: SafetyPoint, planned = false) {
  if (area.type === "country") return planned && location.country_code === area.country_code;
  if (location.latitude === null || location.longitude === null) return false;
  if (area.type === "point") return distanceKm(area, { latitude: location.latitude, longitude: location.longitude }) <= area.radius_km;
  return booleanPointInPolygon(point([location.longitude, location.latitude]), polygon(area.coordinates));
}
export const routeEvidenceSchema = z.object({ coordinates: z.array(position).min(2).max(5000), source_url: publicSourceUrl, verified_at: z.iso.datetime({ offset: true }), expires_at: z.iso.datetime({ offset: true }) });
export function routeMatches(area: SafetyArea, evidence: z.infer<typeof routeEvidenceSchema> | null, now = Date.now()) {
  if (!evidence || Date.parse(evidence.expires_at) <= now || Date.parse(evidence.verified_at) > now || area.type === "country") return false;
  const route = lineString(evidence.coordinates);
  return area.type === "Polygon" ? booleanIntersects(route, polygon(area.coordinates)) : pointToLineDistance(point([area.longitude, area.latitude]), route, { units: "kilometers", method: "geodesic" }) <= area.radius_km;
}
export function relevantAlerts(alerts: SafetyAlert[], actual: SafetyPoint | null, destinations: SafetyPoint[], now = Date.now(), route: z.infer<typeof routeEvidenceSchema> | null = null) {
  const seen = new Set<string>();
  return alerts.filter(a => {
    if (!a.active || Date.parse(a.expires_at) <= now || Date.parse(a.source_time) > now + 300000) return false;
    const ongoing = Date.parse(a.starts_at) <= now;
    const matched = (actual && ongoing && areaMatches(a.area, actual)) || destinations.some(p => { const time = p.date ? Date.parse(`${p.date}T12:00:00Z`) : now; return time >= Date.parse(a.starts_at) && time < Date.parse(a.expires_at) && areaMatches(a.area, p, true); }) || (ongoing && routeMatches(a.area, route, now));
    // Same original source link is one in-app update, not repeated stories.
    if (!matched || seen.has(a.source_url)) return false;
    seen.add(a.source_url); return true;
  }).sort((a, b) => ["severe", "warning", "information"].indexOf(a.severity) - ["severe", "warning", "information"].indexOf(b.severity) || b.source_time.localeCompare(a.source_time));
}
export function notificationDay(time = Date.now()) { return new Date(time).toISOString().slice(0, 10); }
export function maySendDailyNotification(lastDay: string | null, alerts: SafetyAlert[], configured: boolean, time = Date.now()) { return configured && alerts.length > 0 && lastDay !== notificationDay(time); }
export const PUSH_DELIVERY_ENABLED = false;