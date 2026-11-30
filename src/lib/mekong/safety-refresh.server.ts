import { parseSafetyFeed } from "./safety-feeds";
export async function readBoundedText(response: Response, max: number) {
  if (!response.body) throw new Error("Provider response missing");
  const reader = response.body.getReader(), chunks: Uint8Array[] = []; let size = 0;
  while (true) { const p = await reader.read(); if (p.done) break; size += p.value.byteLength; if (size > max) { await reader.cancel(); throw new Error("Provider response too large"); } chunks.push(p.value); }
  const bytes = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; } return new TextDecoder().decode(bytes);
}
export async function refreshSafetySources() {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const sources = await db.from("travel_safety_sources").select("id,name,adapter,host,source_url").eq("active", true).in("adapter", ["gdacs", "govuk"]).order("id").limit(10);
  if (sources.error) throw new Error("Safety sources unavailable");
  const results = await Promise.all(sources.data.map(async s => {
    if (s.adapter !== "gdacs" && s.adapter !== "govuk") return { source: s.name, state: "unsupported", imported: 0 };
    const expected = s.adapter === "gdacs" ? "https://www.gdacs.org/xml/rss.xml" : "https://www.gov.uk/foreign-travel-advice.atom";
    if (s.source_url !== expected) return { source: s.name, state: "invalid_source", imported: 0 };
    const lease = await db.rpc("claim_travel_source", { _id: s.id });
    if (lease.error || lease.data !== true) return { source: s.name, state: "cached_or_busy", imported: 0 };
    try {
      const response = await fetch(expected, { signal: AbortSignal.timeout(12000), redirect: "manual", headers: { Accept: "application/rss+xml, application/atom+xml, application/xml", "User-Agent": "MEKONG-WORLD/12C" } });
      if (!response.ok) throw new Error(`Official source unavailable (HTTP ${response.status})`);
      const rows = parseSafetyFeed(await readBoundedText(response, 2000000), s.adapter, s);
      const reviewed = await db.from("travel_safety_alerts").select("external_key").eq("source_id", s.id).eq("verification", "founder_review").order("id").limit(1000);
      if (reviewed.error) throw new Error("Safety review status unavailable");
      const locked = new Set(reviewed.data.map(r => r.external_key)), automatic = rows.filter(r => !locked.has(r.external_key));
      if (automatic.length) { const r = await db.from("travel_safety_alerts").upsert(automatic, { onConflict: "source_id,external_key" }); if (r.error) throw new Error("Safety updates could not be stored"); }
      // Preserve founder-reviewed edits; retire automatic records absent from a fresh official feed.
      let retire = db.from("travel_safety_alerts").update({ active: false }).eq("source_id", s.id).eq("verification", "official_feed");
      if (rows.length) retire = retire.not("external_key", "in", `(${rows.map(r => `"${r.external_key.replaceAll('"', '')}"`).join(",")})`);
      const retired = await retire; if (retired.error) throw new Error("Safety retirement unavailable");
      const checked = new Date().toISOString();
      await db.from("travel_safety_sources").update({ status: "available", last_success_at: checked, next_check_at: new Date(Date.now() + 23 * 3600000).toISOString(), lease_until: null, last_error: null }).eq("id", s.id);
      return { source: s.name, state: "available", imported: rows.length };
    } catch (e) {
      const error = e instanceof Error && e.message.startsWith("Official source") ? e.message : "Official source or validated feed unavailable";
      await db.from("travel_safety_sources").update({ status: "unavailable", last_error: error, next_check_at: new Date(Date.now() + 3600000).toISOString(), lease_until: null }).eq("id", s.id);
      return { source: s.name, state: "unavailable", imported: 0 };
    }
  }));
  // Expiry is query-derived, not a destructive alert-history purge. Old coarse weather cells contain no member identity.
  await db.from("travel_weather_cache").delete().lt("checked_at", new Date(Date.now() - 30 * 86400000).toISOString());
  await db.from("travel_safety_preferences").update({ latitude: null, longitude: null, gps_checked_at: null, gps_expires_at: null }).lt("gps_expires_at", new Date().toISOString());
  return results;
}