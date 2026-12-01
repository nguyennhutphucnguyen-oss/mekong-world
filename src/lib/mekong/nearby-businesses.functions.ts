import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
/** Public: published places near a point (coordinates used for this query only, never stored). */
export const getNearbyBusinesses = createServerFn({ method: "GET" }).inputValidator(i => z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }).parse(i)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { boundingBox, rankNearby, NEARBY_WIDE_KM } = await import("./nearby-businesses");
  const { signPlacePhotos } = await import("./place-media.server");
  const b = boundingBox(data, NEARBY_WIDE_KM);
  const r = await supabaseAdmin.from("places").select("id,name,name_vi,city,category_id,cover_path,latitude,longitude,business_status,is_demo,deleted_at,price_vnd,currency_code,verified,owner_id,place_categories(slug,name,name_vi)")
    .eq("is_published", true).eq("is_demo", false).is("deleted_at", null).gte("latitude", b.minLat).lte("latitude", b.maxLat).gte("longitude", b.minLon).lte("longitude", b.maxLon).limit(300);
  if (r.error) return { places: [], error: "Places unavailable" };
  const ranked = rankNearby(r.data, data);
  const covers = await signPlacePhotos(ranked.map(p => p.cover_path)).catch(() => ({} as Record<string, string>));
  return { error: null, places: ranked.map(p => ({ id: p.id, name: p.name, name_vi: p.name_vi, city: p.city, verified_business: !!(p.verified && p.owner_id), distance_km: Math.round(p.distance_km * 10) / 10, category: p.place_categories ? { slug: p.place_categories.slug, name: p.place_categories.name, name_vi: p.place_categories.name_vi } : null, cover_url: p.cover_path ? covers[p.cover_path] ?? null : null })) };
});
