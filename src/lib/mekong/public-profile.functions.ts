import { createServerFn } from "@tanstack/react-start";
import { requireActiveAccount } from "./account-middleware";
import { z } from "zod";
import { postSelect } from "./data.functions";
import { visibleToVisitor, publicHandle } from "./public-profile";

export const getPublicProfile = createServerFn({ method: "GET" })
  .inputValidator((i) => z.object({ handle: z.string().trim().min(1).max(100).regex(/^[\p{L}\p{N}_.-]+$/u) }).parse(i))
  .handler(async ({ data }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const h = data.handle.replace(/^@/, "");
    const link = await db.from("pi_identity_links").select("user_id, pi_username").ilike("pi_username", h).maybeSingle();
    const prof = link.data
      ? await db.from("profiles").select("id, username, handle:public_handle, bio, country, country_code, avatar_path, cover_path, is_private").eq("id", link.data.user_id).maybeSingle()
      : await db.from("profiles").select("id, username, handle:public_handle, bio, country, country_code, avatar_path, cover_path, is_private").ilike("handle", h).maybeSingle();
    if (!prof.data) return { state: "missing" as const };
    const p = prof.data;
    const control = await db.from("account_controls").select("suspended").eq("user_id", p.id).maybeSingle();
    if (control.data?.suspended) return { state: "unavailable" as const };
    const pi = link.data ?? (await db.from("pi_identity_links").select("user_id, pi_username").eq("user_id", p.id).maybeSingle()).data;
    const [posts, followers, following, checkins] = await Promise.all([
      db.from("posts").select(postSelect).eq("user_id", p.id).eq("audience","public").eq("status", "published").eq("is_draft", false).order("created_at", { ascending: false }).limit(60),
      db.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", p.id),
      db.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", p.id),
      db.from("explorer_checkins").select("canonical_key, place_id").eq("user_id", p.id).eq("status", "verified").limit(1000),
    ]);
    if (posts.error) throw new Error("Profile unavailable");
    const visible = posts.data.filter(visibleToVisitor);
    const { signProfileMedia } = await import("./media.server");
    const urls = await signProfileMedia([{ ownerId: p.id, path: p.avatar_path }, { ownerId: p.id, path: p.cover_path }]).catch(() => ({} as Record<string, string>));
    return {
      state: "ok" as const,
      profile: { id: p.id, username: p.username, handle: publicHandle(pi?.pi_username, p.handle), bio: p.bio, country: p.country_code, piVerified: !!pi, isPrivate: p.is_private,
        avatarUrl: p.avatar_path ? urls[p.avatar_path] ?? null : null, coverUrl: p.cover_path ? urls[p.cover_path] ?? null : null },
      stats: { followers: followers.count ?? 0, following: following.count ?? 0, explorer: new Set((checkins.data ?? []).map(c => c.canonical_key ?? c.place_id)).size },
      moments: visible.filter(x => !x.is_feedback),
      reviews: visible.filter(x => x.is_feedback),
    };
  });

export const getMemberProfilePosts = createServerFn({method:"GET"}).middleware([requireActiveAccount]).inputValidator(i=>z.uuid().parse(i)).handler(async({data,context})=>{
 const blocked=await context.supabase.rpc("privacy_blocked",{_a:context.userId,_b:data});
 if(blocked.error)throw new Error("Profile unavailable");
 if(blocked.data)return {blocked:true,posts:[],avatars:{} as Record<string,string>};
 const r=await context.supabase.from("posts").select(postSelect).eq("user_id",data).eq("status","published").eq("is_draft",false).eq("media_visibility","public").neq("audience","only_me").order("created_at",{ascending:false}).limit(60);
 if(r.error)throw new Error("Profile unavailable");
 const {signProfileMedia}=await import("./media.server");
 const avatars=await signProfileMedia(r.data.flatMap(p=>[{ownerId:p.user_id,path:p.profiles?.avatar_path},...p.comments.map(c=>({ownerId:c.user_id,path:c.profiles?.avatar_path}))]));
 return {blocked:false,posts:r.data,avatars};
});
