import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { ownsProfilePath } from "./validation";
import { notificationPostAllowed } from "./notification-target";
import { NOTIFICATION_TYPES, notificationPreview } from "./notifications";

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
    const commentIds=[...new Set(r.data.map(n=>n.comment_id).filter((id):id is string=>!!id))];
    const [people, posts,comments] = await Promise.all([
      actorIds.length ? context.supabase.from("profiles").select("id,username,handle:public_handle,avatar_path").in("id", actorIds) : Promise.resolve({ error: null, data: [] as { id: string; username: string; handle: string; avatar_path: string | null }[] }),
      postIds.length ? context.supabase.from("posts").select("id,user_id,status,media_path,media_type,forum_country,is_gallery,is_flow,is_draft,media_visibility,audience").in("id", postIds) : Promise.resolve({ error: null, data: [] as { id: string; user_id: string; status: string; media_path: string | null; media_type: string | null; forum_country: string | null; is_gallery: boolean; is_flow: boolean; is_draft:boolean; media_visibility:string; audience:string }[] }),
      commentIds.length?context.supabase.from("comments").select("id,post_id,body").in("id",commentIds).eq("status","published"):Promise.resolve({error:null,data:[] as {id:string;post_id:string;body:string}[]}),
    ]);
    // Recipient-scoped notification rows authorize this narrow privacy check and profile signing.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ids=[...new Set([...actorIds,...(posts.data??[]).map(p=>p.user_id)])];
    const [blocks, controls, following]=ids.length?await Promise.all([
      supabaseAdmin.from("member_blocks").select("user_id,blocked_id").or(`and(user_id.eq.${context.userId},blocked_id.in.(${ids.join(",")})),and(blocked_id.eq.${context.userId},user_id.in.(${ids.join(",")}))`).limit(200),
      supabaseAdmin.from("account_controls").select("user_id").eq("suspended",true).in("user_id",ids).limit(100),
      context.supabase.from("follows").select("following_id").eq("follower_id",context.userId).in("following_id",ids).limit(100),
    ]):[{data:[],error:null},{data:[],error:null},{data:[],error:null}];
    if(blocks.error||controls.error||following.error||people.error||posts.error||comments.error)throw new Error("Notifications unavailable");
    const blocked=new Set((blocks.data??[]).map(b=>b.user_id===context.userId?b.blocked_id:b.user_id));
    const suspended=new Set((controls.data??[]).map(c=>c.user_id));
    const follows=new Set((following.data??[]).map(f=>f.following_id));
    const prof=(people.data??[]).filter(p=>!blocked.has(p.id)&&!suspended.has(p.id));
    const paths=prof.filter(p=>p.avatar_path&&ownsProfilePath(p.avatar_path,p.id)).flatMap(p=>p.avatar_path?[p.avatar_path]:[]);
    const signed=paths.length?await supabaseAdmin.storage.from("profile-media").createSignedUrls(paths,300):{data:[],error:null};
    const avatars=Object.fromEntries((signed.data??[]).flatMap(s=>s.path&&s.signedUrl?[[s.path,s.signedUrl]]:[]));
    const { signAuthorizedMedia } = await import("./media.server");
    const thumbs:Record<string,string|null>={};
    for(const p of posts.data??[]){const allowed=!suspended.has(p.user_id)&&notificationPostAllowed(p,context.userId,follows.has(p.user_id),blocked.has(p.user_id));thumbs[p.id]=allowed&&p.media_path&&p.media_type!=="video"?await signAuthorizedMedia(p.media_path).catch(()=>null):null;}
    const actors=Object.fromEntries(prof.map(p=>[p.id,{username:p.username,handle:p.handle,avatarUrl:p.avatar_path?avatars[p.avatar_path]??null:null,following:follows.has(p.id)}]));
    const postMeta = Object.fromEntries((posts.data ?? []).map(p => [p.id, { forum_country: p.forum_country, is_gallery: p.is_gallery, is_flow: p.is_flow }]));
    const commentMap=new Map((comments.data??[]).map(c=>[c.id,c]));
    return { rows: r.data.map(n => {const comment=n.comment_id?commentMap.get(n.comment_id):null;return { ...n, preview:comment?.post_id===n.post_id?notificationPreview(comment.body):"", actor_ids: n.actor_ids.filter(id=>!!actors[id]).slice(0, 3), thumb: n.post_id ? thumbs[n.post_id] ?? null : null, post: n.post_id ? postMeta[n.post_id] ?? null : null };}), actors, more: r.data.length === PAGE };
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
