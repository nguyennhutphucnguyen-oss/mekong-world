import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { NOTIFICATION_TYPES } from "./notifications";

const PAGE = 20;

export const listNotifications = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(i => z.object({ before: z.string().datetime({ offset: true }).optional(), unread: z.boolean() }).parse(i))
  .handler(async ({ data, context }) => {
    let q = context.supabase.from("notifications").select("id,type,actor_id,actor_ids,post_id,comment_id,place_id,quote_id,emoji,actor_count,read_at,updated_at")
      .eq("user_id", context.userId).order("updated_at", { ascending: false }).limit(PAGE);
    if (data.unread) q = q.is("read_at", null);
    if (data.before) q = q.lt("updated_at", data.before);
    const r = await q; if (r.error) throw new Error("Notifications unavailable");
    const actorIds = [...new Set(r.data.flatMap(n => n.actor_ids.slice(0, 3)))];
    const postIds = [...new Set(r.data.map(n => n.post_id).filter((x): x is string => !!x))];
    const [people, posts] = await Promise.all([
      actorIds.length ? context.supabase.from("profiles").select("id,username,handle,avatar_path").in("id", actorIds) : Promise.resolve({ data: [] as { id: string; username: string; handle: string; avatar_path: string | null }[] }),
      postIds.length ? context.supabase.from("posts").select("id,user_id,status,media_path,media_type,forum_country,is_gallery,is_flow").in("id", postIds) : Promise.resolve({ data: [] as { id: string; user_id: string; status: string; media_path: string | null; media_type: string | null; forum_country: string | null; is_gallery: boolean; is_flow: boolean }[] }),
    ]);
    const { signProfileMedia, signAuthorizedMedia } = await import("./media.server");
    const prof = people.data ?? [];
    const avatars = await signProfileMedia(prof.map(p => ({ ownerId: p.id, path: p.avatar_path }))).catch(() => ({} as Record<string, string>));
    const thumbs: Record<string, string | null> = {};
    for (const p of posts.data ?? []) {
      const visible = p.status === "published" || p.user_id === context.userId;
      thumbs[p.id] = visible && p.media_path && p.media_type !== "video" ? await signAuthorizedMedia(p.media_path).catch(() => null) : null;
    }
    const actors = Object.fromEntries(prof.map(p => [p.id, { username: p.username, handle: p.handle, avatarUrl: p.avatar_path ? avatars[p.avatar_path] ?? null : null }]));
    const postMeta = Object.fromEntries((posts.data ?? []).map(p => [p.id, { forum_country: p.forum_country, is_gallery: p.is_gallery, is_flow: p.is_flow }]));
    return { rows: r.data.map(n => ({ ...n, actor_ids: n.actor_ids.slice(0, 3), thumb: n.post_id ? thumbs[n.post_id] ?? null : null, post: n.post_id ? postMeta[n.post_id] ?? null : null })), actors, more: r.data.length === PAGE };
  });

export const countUnreadNotifications = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  const r = await context.supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", context.userId).is("read_at", null);
  if (r.error) throw new Error("Notifications unavailable"); return r.count ?? 0;
});

export const markNotificationsRead = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(i => z.object({ ids: z.array(z.uuid()).max(100).optional() }).parse(i))
  .handler(async ({ data, context }) => {
    let q = context.supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", context.userId).is("read_at", null);
    if (data.ids) q = q.in("id", data.ids);
    const r = await q; if (r.error) throw new Error("Could not mark as read"); return true;
  });

export const getNotificationPreferences = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  const r = await context.supabase.from("notification_preferences").select("muted_types").eq("user_id", context.userId).maybeSingle();
  if (r.error) throw new Error("Settings unavailable"); return r.data?.muted_types ?? [];
});

export const setNotificationPreferences = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(i => z.object({ muted: z.array(z.enum(NOTIFICATION_TYPES)).max(NOTIFICATION_TYPES.length) }).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.from("notification_preferences").upsert({ user_id: context.userId, muted_types: [...new Set(data.muted)], updated_at: new Date().toISOString() });
    if (r.error) throw new Error("Settings could not be saved"); return true;
  });

export const recordShare = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(i => z.union([z.object({ post_id: z.uuid() }), z.object({ profile_id: z.uuid() })]).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("record_share", { _post: "post_id" in data ? data.post_id : null, _profile: "profile_id" in data ? data.profile_id : null } as never);
    return !r.error && r.data === true;
  });
