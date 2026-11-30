import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdministrator } from "./account-middleware";
import { memberActionSchema, memberListSchema, membersResultSchema } from "./admin-validation";

export const getAdminOverview = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const [members, places, pending, published, hidden, reports, media, suspended, founder, rewarded] =
      await Promise.all([
        db.from("profiles").select("id", { count: "exact", head: true }),
        db.from("places").select("id", { count: "exact", head: true }),
        db.from("posts").select("id", { count: "exact", head: true }).eq("status", "pending").eq("is_draft", false),
        db.from("posts").select("id", { count: "exact", head: true }).eq("status", "published"),
        db.from("posts").select("id", { count: "exact", head: true }).eq("status", "hidden"),
        db.from("reports").select("id", { count: "exact", head: true }).eq("resolved", false),
        db
          .from("posts")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending")
          .eq("is_draft", false)
          .not("media_path", "is", null),
        db
          .from("account_controls")
          .select("user_id", { count: "exact", head: true })
          .eq("suspended", true),
        db.rpc("is_founder"),
        db.from("posts").select("id", { count: "exact", head: true }).eq("status", "published").eq("reward_eligible", true),
      ]);
    for (const result of [
      members,
      places,
      pending,
      published,
      hidden,
      reports,
      media,
      suspended,
      founder,
      rewarded,
    ])
      if (result.error) throw new Error("Unable to load management overview");
    return {
      members: members.count ?? 0,
      places: places.count ?? 0,
      pending: pending.count ?? 0,
      published: published.count ?? 0,
      hidden: hidden.count ?? 0,
      reports: reports.count ?? 0,
      media: media.count ?? 0,
      suspended: suspended.count ?? 0,
      isFounder: founder.data === true,
      rewarded: rewarded.count ?? 0,
    };
  });
export const getAdminMembers = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .inputValidator((input) => memberListSchema.parse(input))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("admin_members", {
      _search: data.search,
      _offset: data.page * 25,
      _filter: data.filter,
    });
    if (result.error) throw new Error("Unable to load members");
    return membersResultSchema.parse(result.data);
  });
export const manageMember = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .inputValidator((input) => memberActionSchema.parse(input))
  .handler(async ({ data, context }) => {
    const founder = await context.supabase.rpc("is_founder");
    if (founder.error || founder.data !== true) throw new Error("Founder permission required");
    const result = await context.supabase.rpc("manage_member", {
      _user_id: data.user_id,
      _action: data.action,
      _reason: data.reason,
      _profile: data.profile ?? {},
    });
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });
export const getAdminRecords = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .inputValidator((input) =>
    z
      .object({
        page: z.number().int().min(0).max(100000),
        module: z.enum(["posts", "media", "reports", "places"]),
        filter: z.enum(["all", "pending", "published", "hidden", "open", "resolved"]),
        galleryOnly: z.boolean().optional(),
        forumOnly: z.boolean().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const from = data.page * 25;
    if (data.module === "places") {
      const result = await db
        .from("places")
        .select("*", { count: "exact" })
        .order("name")
        .order("id")
        .range(from, from + 24);
      if (result.error) throw new Error("Unable to load destinations");
      return { posts: [], reports: [], places: result.data, total: result.count ?? 0 };
    }
    if (data.module === "reports") {
      let query = db
        .from("reports")
        .select("*,posts!reports_post_id_fkey(body,business_name,status),comments!reports_comment_id_fkey(body,status)", { count: "exact" });
      if (data.filter === "open" || data.filter === "resolved")
        query = query.eq("resolved", data.filter === "resolved");
      const result = await query
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, from + 24);
      if (result.error) throw new Error("Unable to load reports");
      return { posts: [], reports: result.data, places: [], total: result.count ?? 0 };
    }
    let query = db
      .from("posts")
      .select("*,profiles!posts_user_id_fkey(username)", { count: "exact" }).eq("is_draft", false);
    if (data.module === "media") query = query.not("media_path", "is", null);
    if (data.galleryOnly) query = query.eq("is_gallery", true);
    if (data.forumOnly) query = query.not("forum_country", "is", null);
    if (["pending", "published", "hidden"].includes(data.filter))
      query = query.eq("status", data.filter);
    const result = await query
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + 24);
    if (result.error) throw new Error("Unable to load moments");
    return { posts: result.data, reports: [], places: [], total: result.count ?? 0 };
  });
export const getAdminAudit = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .inputValidator((input) =>
    z
      .object({
        page: z.number().int().min(0),
        entity: z.enum(["all", "member", "posts", "places", "reports"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    let query = context.supabase.from("admin_audit_logs").select("*", { count: "exact" });
    if (data.entity !== "all") query = query.eq("entity_type", data.entity);
    const result = await query
      .order("created_at", { ascending: false })
      .order("id")
      .range(data.page * 25, data.page * 25 + 24);
    if (result.error) throw new Error("Unable to load audit history");
    return { logs: result.data, total: result.count ?? 0 };
  });
