export async function signPlacePhotos(paths: (string | null)[]) {
  const unique = [...new Set(paths.filter((path): path is string => Boolean(path)))];
  if (unique.length === 0) return {} as Record<string, string>;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const result = await supabaseAdmin.storage.from("place-media").createSignedUrls(unique, 300);
  if (result.error) throw new Error("Place photos unavailable");
  const urls: Record<string, string> = {};
  for (const photo of result.data)
    if (photo.path && photo.signedUrl && !photo.error) urls[photo.path] = photo.signedUrl;
  return urls;
}
