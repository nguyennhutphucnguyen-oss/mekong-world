export async function signAuthorizedMedia(path: string | null) {
  if (!path) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage
    .from("community-media")
    .createSignedUrl(path, 300);
  if (error) throw new Error("Media unavailable");
  return data.signedUrl;
}

export type ProfileMediaReference = { ownerId: string; path: string | null | undefined };
export async function signProfileMedia(references: ProfileMediaReference[]) {
  const { ownsProfilePath } = await import("./validation");
  const unique = [...new Set(references.filter(r => r.path && ownsProfilePath(r.path, r.ownerId)).map(r => r.path).filter((p): p is string => Boolean(p)))];
  if (!unique.length) return {} as Record<string, string>;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const verified = await supabaseAdmin.rpc("owned_profile_media_paths", { _refs: references.filter(r => r.path).map(r => ({ ownerId: r.ownerId, path: r.path ?? "" })) });
  if (verified.error) throw new Error("Profile media ownership unavailable");
  const allowed = verified.data.map(row => row.path).filter(path => unique.includes(path));
  if (!allowed.length) return {} as Record<string, string>;
  const { data } = await supabaseAdmin.storage.from("profile-media").createSignedUrls(allowed, 300);
  const out: Record<string, string> = {};
  for (const item of data ?? []) if (item.path && item.signedUrl) out[item.path] = item.signedUrl;
  return out;
}
