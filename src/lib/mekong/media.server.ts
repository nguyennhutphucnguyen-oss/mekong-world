export async function signAuthorizedMedia(path: string | null) {
  if (!path) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage
    .from("community-media")
    .createSignedUrl(path, 300);
  if (error) throw new Error("Media unavailable");
  return data.signedUrl;
}
