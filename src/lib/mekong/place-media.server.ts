export async function signPlacePhotos(paths: (string | null)[], adminPreview = false) {
  const unique = [...new Set(paths.filter((path): path is string => Boolean(path)))];
  if (unique.length === 0) return {} as Record<string, string>;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const approved = adminPreview ? unique : (await supabaseAdmin.from("media_occurrences").select("path,media_assets!inner(safety,policy_version)").in("path",unique).eq("bucket","place-media").eq("decision","approve").eq("media_assets.safety","approve").eq("media_assets.policy_version","media-v1")).data?.map(r=>r.path) ?? [];
  if(!approved.length) return {} as Record<string,string>;
  const result = await supabaseAdmin.storage.from("place-media").createSignedUrls(approved, 300);
  if (result.error) throw new Error("Place photos unavailable");
  const urls: Record<string, string> = {};
  for (const photo of result.data)
    if (photo.path && photo.signedUrl && !photo.error) urls[photo.path] = photo.signedUrl;
  return urls;
}
