import { createServerFn } from "@tanstack/react-start";
import { connectionsSchema, canViewConnections, connectionPage, CONNECTION_PAGE_SIZE } from "./connections";
import type { Database } from "@/integrations/supabase/types";

export const getConnections = createServerFn({ method: "GET" })
  .inputValidator((input) => connectionsSchema.parse(input))
  .handler(async ({ data }) => {
    const { getRequestHeader, setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "private, no-store");
    const authorization = getRequestHeader("Authorization");
    let viewerId: string | null = null;
    // A supplied token must be verified, never treated as a guest or caller-provided owner.
    if (authorization) {
      if (!authorization.startsWith("Bearer ")) throw new Error("Your session expired. Sign in again.");
      const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
      if (!url || !key) throw new Error("Connections unavailable");
      const { publicDatabase } = await import("./public-db.server");
      const verified = await publicDatabase(url, key).auth.getUser(authorization.slice(7));
      if (verified.error || !verified.data.user) throw new Error("Your session expired. Sign in again.");
      viewerId = verified.data.user.id;
      const { createClient } = await import("@supabase/supabase-js");
      const viewer = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: authorization } } });
      const active = await viewer.rpc("account_is_active");
      if (active.error || active.data !== true) throw new Error("Your account session is unavailable. Sign in again.");
    }
    // Public profile projections already use a privileged, narrow read. Authorize the
    // subject's list explicitly before reading it; do not broaden existing follows RLS.
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const profile = await db.from("profiles").select("id, is_private").eq("id", data.userId).maybeSingle();
    if (profile.error) throw new Error("Connections unavailable");
    if (!profile.data) return { state: "missing" as const, people: [], hasMore: false };
    if (!canViewConnections(profile.data.is_private, profile.data.id, viewerId)) return { state: "private" as const, people: [], hasMore: false };
    if (viewerId) {
      const blocked = await db.rpc("privacy_blocked", { _a: viewerId, _b: data.userId });
      if (blocked.error) throw new Error("Connections unavailable");
      if (blocked.data) return { state: "private" as const, people: [], hasMore: false };
    }
    const rows = await db.from("follows")
      .select("follower_id, following_id, created_at, follower:profiles!follows_follower_id_fkey(id, username, handle:public_handle, avatar_path), followed:profiles!follows_following_id_fkey(id, username, handle:public_handle, avatar_path)")
      .eq(data.tab === "followers" ? "following_id" : "follower_id", data.userId)
      .order("created_at", { ascending: false }).order("follower_id").order("following_id")
      .range(data.offset, data.offset + CONNECTION_PAGE_SIZE);
    if (rows.error) throw new Error("Connections unavailable");
    const page = connectionPage(rows.data);
    const people = page.people.flatMap(row => { const p = data.tab === "followers" ? row.follower : row.followed; return p ? [p] : []; });
    const ids = people.map(p => p.id);
    const following = viewerId && ids.length ? await db.from("follows").select("following_id").eq("follower_id", viewerId).in("following_id", ids) : { data: [], error: null };
    if (following.error) throw new Error("Connections unavailable");
    const followed = new Set((following.data ?? []).map(f => f.following_id));
    const { signProfileMedia } = await import("./media.server");
    const avatars = await signProfileMedia(people.map(p => ({ ownerId: p.id, path: p.avatar_path })));
    return { state: "ok" as const, hasMore: page.hasMore, people: people.map(p => ({ id: p.id, username: p.username, handle: p.handle, avatarUrl: p.avatar_path ? avatars[p.avatar_path] ?? null : null, following: followed.has(p.id) })) };
  });
