import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdministrator, requireActiveAccount, requireFounder } from "./account-middleware";
import { countrySchema } from "./global-places";
import { placeSchema, taxonomySchema, itemSchema, claimSchema } from "./place-validation";
const listSchema = z.object({
  page: z.number().int().min(0).max(100000),
  search: z.string().trim().max(100),
  status: z.enum(["all", "published", "hidden", "trash"]),
  businesses: z.boolean(),
});
export const getPlaceManagement = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .inputValidator((input) => listSchema.parse(input))
  .handler(async ({ data, context }) => {
    let query = context.supabase.from("places").select("*", { count: "exact" });
    if (data.businesses) query = query.eq("is_business", true);
    query =
      data.status === "trash" ? query.not("deleted_at", "is", null) : query.is("deleted_at", null);
    if (data.status === "published" || data.status === "hidden")
      query = query.eq("is_published", data.status === "published");
    if (data.search) query = query.ilike("name", `%${data.search}%`);
    const [places, categories, regions] = await Promise.all([
      query
        .order("featured", { ascending: false })
        .order("name")
        .order("id")
        .range(data.page * 25, data.page * 25 + 24),
      context.supabase
        .from("place_categories")
        .select("*")
        .order("sort_order")
        .order("name")
        .limit(200),
      context.supabase.from("geographic_regions").select("*").order("name").limit(500),
    ]);
    for (const r of [places, categories, regions])
      if (r.error) throw new Error("Unable to load place management");
    const rows = places.data ?? [];
    const { signPlacePhotos } = await import("./place-media.server");
    const photos = await signPlacePhotos(rows.map((p) => p.cover_path), true);
    return {
      places: rows.map((p) => ({
        ...p,
        cover_url: p.cover_path ? (photos[p.cover_path] ?? null) : null,
      })),
      total: places.count ?? 0,
      categories: categories.data ?? [],
      regions: regions.data ?? [],
    };
  });
export const checkPlaceDuplicates = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .inputValidator((input) =>
    z
      .object({
        name: z.string().trim().min(1).max(120),
        address: z.string().max(500),
        latitude: z.number().min(-90).max(90).nullable(),
        longitude: z.number().min(-180).max(180).nullable(),
        id: z.uuid().nullable(),country:countrySchema.default("VN"),city:z.string().max(100).default(""),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("place_duplicates_global", {
      _name: data.name,_country:data.country,_city:data.city,
      _address: data.address,
      ...(data.latitude === null ? {} : { _lat: data.latitude }),
      ...(data.longitude === null ? {} : { _lng: data.longitude }),
      ...(data.id ? { _exclude: data.id } : {}),
    });
    if (r.error) throw new Error("Unable to check duplicates");
    return r.data;
  });
export const savePlace = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .inputValidator((input) => placeSchema.parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const category = await db
      .from("place_categories")
      .select("slug,active")
      .eq("id", data.category_id)
      .single();
    if (
      !category.data ||
      !category.data.active ||
      ["tourism", "shopping"].includes(category.data.slug)
    )
      throw new Error("Select an active public category");
    if (data.region_id) {
      const region = await db
        .from("geographic_regions")
        .select("active")
        .eq("id", data.region_id)
        .single();
      if (!region.data?.active) throw new Error("Select an active region");
    }
    const existing = data.id
      ? await db
          .from("places")
          .select("cover_path,gallery_paths,deleted_at")
          .eq("id", data.id)
          .single()
      : null;
    if (data.id && (!existing?.data || existing.data.deleted_at))
      throw new Error("Restore this place before editing");
    const duplicates = await db.rpc("place_duplicates_global", {
      _country:data.country_code,_city:data.city,
      _name: data.name,
      _address: data.address,
      ...(data.latitude === null ? {} : { _lat: data.latitude }),
      ...(data.longitude === null ? {} : { _lng: data.longitude }),
      ...(data.id ? { _exclude: data.id } : {}),
    });
    if (duplicates.error) throw new Error("Unable to check duplicates");
    if (duplicates.data.length && !data.duplicate_acknowledged)
      throw new Error("Possible duplicate place. Review the matches and confirm before saving.");
    const oldPaths = new Set([
      existing?.data?.cover_path,
      ...(existing?.data?.gallery_paths ?? []),
    ]);
    const paths = [
      ...new Set([data.cover_path, ...data.gallery_paths].filter((p): p is string => Boolean(p))),
    ];
    for (const path of paths)
      if (
        !oldPaths.has(path) &&
        !new RegExp(`^${context.userId}/[a-f0-9-]+\\.(jpg|png|webp)$`).test(path)
      )
        throw new Error("Use photos uploaded by this account");
    if (paths.length) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const checks = await Promise.all(
        paths.map((path) => supabaseAdmin.storage.from("place-media").info(path)),
      );
      if (checks.some((r) => r.error))
        throw new Error("A selected photo is unavailable. Upload it again.");
    }
    const { id, duplicate_acknowledged, ...values } = data;
    const record = { ...values, category: category.data.slug };
    const result = id
      ? await db.from("places").update(record).eq("id", id).select("id").single()
      : await db.from("places").insert(record).select("id").single();
    if (result.error) throw new Error(result.error.message);
    if(paths.length) {
      const { checkSharedMedia } = await import("./media-check.server");
      const checks=[];
      for(const path of paths) checks.push(await checkSharedMedia(db,{bucket:"place-media",path,userId:context.userId,entityId:result.data.id,entityType:"place",revision:0,source:"original",type:"image"}));
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const state=checks.some(c=>c.decision==="reject")?"rejected":checks.some(c=>c.decision!=="approve")?"review":"approved";
      let update=supabaseAdmin.from("places").update({media_review_state:state}).eq("id",result.data.id);
      update=data.cover_path?update.eq("cover_path",data.cover_path):update.is("cover_path",null);
      const recorded=await update;
      if(recorded.error)throw new Error("Place saved; media remains private pending checks");
    }
    return result.data;
  });
export const changePlaceState = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .inputValidator((input) =>
    z
      .object({
        id: z.uuid(),
        action: z.enum(["hide", "restore", "delete", "feature", "unfeature", "verify", "unverify"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const values =
      data.action === "delete"
        ? { deleted_at: new Date().toISOString(), is_published: false, featured: false }
        : data.action === "restore"
          ? { deleted_at: null, is_published: true }
          : data.action === "hide"
            ? { is_published: false }
            : data.action === "feature" || data.action === "unfeature"
              ? { featured: data.action === "feature" }
              : { verified: data.action === "verify" };
    let query = context.supabase.from("places").update(values).eq("id", data.id);
    if (data.action !== "restore") query = query.is("deleted_at", null);
    if (data.action === "verify") query = query.eq("is_business", true);
    const r = await query.select("id").single();
    if (r.error) throw new Error("Place unavailable for this action");
    return true;
  });
export const saveTaxonomy = createServerFn({ method: "POST" })
  .middleware([requireFounder])
  .inputValidator((input) => taxonomySchema.parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    if (data.table === "place_categories") {
      if (!data.slug || ["tourism", "shopping"].includes(data.slug))
        throw new Error("Tourism and Shopping are excluded public categories");
      const values = {
        name: data.name,
        name_vi: data.name_vi,
        active: data.active,
        sort_order: data.sort_order,
        slug: data.slug,
      };
      if (data.id) {
        const old = await db.from("place_categories").select("slug").eq("id", data.id).single();
        if (old.data?.slug !== data.slug)
          throw new Error("Category identifier is permanent; edit its labels instead");
      }
      const r = data.id
        ? await db.from("place_categories").update(values).eq("id", data.id).select("id").single()
        : await db.from("place_categories").insert(values).select("id").single();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    }
    if (data.id && data.parent_id === data.id) throw new Error("A region cannot contain itself");
    if (data.parent_id) {
      const rows = await db
        .from("geographic_regions")
        .select("id,parent_id")
        .order("id")
        .limit(1000);
      if (rows.error) throw new Error("Unable to validate region hierarchy");
      const parents = new Map(rows.data.map((r) => [r.id, r.parent_id]));
      const visited = new Set<string>();
      let next: string | null = data.parent_id;
      while (next) {
        if (next === data.id || visited.has(next))
          throw new Error("Region hierarchy cannot form a cycle");
        if (!parents.has(next)) throw new Error("Parent region unavailable");
        visited.add(next);
        next = parents.get(next) ?? null;
      }
    }
    const values = {
      name: data.name,
      name_vi: data.name_vi,
      active: data.active,
      kind: data.kind,
      parent_id: data.parent_id,
    };
    const r = data.id
      ? await db.from("geographic_regions").update(values).eq("id", data.id).select("id").single()
      : await db.from("geographic_regions").insert(values).select("id").single();
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
export const getPlaceItems = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => z.uuid().parse(input))
  .handler(async ({ data, context }) => {
    const role=await context.supabase.rpc("has_role",{_user_id:context.userId,_role:"admin"});
    const owned=await context.supabase.from("places").select("owner_id,verified").eq("id",data).single();
    if(role.data!==true&&!(owned.data?.owner_id===context.userId&&owned.data.verified))throw new Error("Administrator or verified owner required");
    const r = await context.supabase
      .from("place_items")
      .select("*")
      .eq("place_id", data)
      .order("sort_order")
      .order("id")
      .limit(200);
    if (r.error) throw new Error("Unable to load catalog");
    return r.data;
  });
export const savePlaceItem = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => itemSchema.parse(input))
  .handler(async ({ data, context }) => {
    const role=await context.supabase.rpc("has_role",{_user_id:context.userId,_role:"admin"});
    if(role.data!==true){
      const owned=await context.supabase.from("places").select("owner_id,verified").eq("id",data.place_id).single();
      if(owned.data?.owner_id!==context.userId||!owned.data.verified)throw new Error("Verified owner required");
      const {checkCommunityContent}=await import("./moderation.server");
      const checked=await checkCommunityContent({text:JSON.stringify(data),context:"Verified-owner factual business catalog. Allow normal menu/product/services information; do not infer ownership or endorse claims.",mediaChecksComplete:true});
      if(checked.decision!=="approve")throw new Error(checked.reason);
      const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
      const r=await supabaseAdmin.rpc("owner_catalog_change",{_user:context.userId,_action:"save",_values:data});if(r.error)throw new Error(r.error.message);return z.object({id:z.uuid()}).parse(r.data);
    }
    const place = await context.supabase
      .from("places")
      .select("id")
      .eq("id", data.place_id)
      .is("deleted_at", null)
      .single();
    if (!place.data) throw new Error("Place unavailable");
    const { id, ...values } = data;
    const r = id
      ? await context.supabase
          .from("place_items")
          .update(values)
          .eq("id", id)
          .eq("place_id", data.place_id)
          .select("id")
          .single()
      : await context.supabase.from("place_items").insert(values).select("id").single();
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
export const deletePlaceItem = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => z.uuid().parse(input))
  .handler(async ({ data, context }) => {
    const role=await context.supabase.rpc("has_role",{_user_id:context.userId,_role:"admin"});
    if(role.data!==true){const {supabaseAdmin}=await import("@/integrations/supabase/client.server");const result=await supabaseAdmin.rpc("owner_catalog_change",{_user:context.userId,_action:"delete",_values:{id:data}});if(result.error)throw new Error("Verified owner required");return true;}
    const r = await context.supabase
      .from("place_items")
      .delete()
      .eq("id", data)
      .select("id")
      .single();
    if (r.error) throw new Error("Catalog item unavailable");
    return true;
  });
export const submitBusinessClaim = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => claimSchema.parse(input))
  .handler(async ({ data, context }) => {
    const r = await context.supabase
      .from("business_claims")
      .insert({ ...data, user_id: context.userId })
      .select("id")
      .single();
    if (r.error)
      throw new Error(
        "Claim could not be submitted. Check whether this business is available or you already have a pending claim.",
      );
    return r.data;
  });
export const getMyPlaceClaims = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => z.uuid().parse(input))
  .handler(async ({ data, context }) => {
    const r = await context.supabase
      .from("business_claims")
      .select("id,status,review_note,created_at")
      .eq("place_id", data)
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(10);
    if (r.error) throw new Error("Unable to load your claims");
    return r.data;
  });
export const getBusinessClaims = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .inputValidator((input) =>
    z
      .object({
        page: z.number().int().min(0),
        status: z.enum(["pending", "approved", "rejected"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase
      .from("business_claims")
      .select("*,places(name),profiles!business_claims_user_id_fkey(username)", { count: "exact" })
      .eq("status", data.status)
      .order("created_at", { ascending: false })
      .order("id")
      .range(data.page * 25, data.page * 25 + 24);
    if (r.error) throw new Error("Unable to load ownership claims");
    return { claims: r.data, total: r.count ?? 0 };
  });
export const reviewBusinessClaim = createServerFn({ method: "POST" })
  .middleware([requireFounder])
  .inputValidator((input) =>
    z
      .object({ id: z.uuid(), approve: z.boolean(), note: z.string().trim().min(10).max(500), evidence_kind:z.enum(["unclassified","official_record","business_contact","independent_attestation"]) })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("review_business_claim", {
      _id: data.id,
      _approve: data.approve,
      _note: data.note,
      _evidence_kind:data.evidence_kind,
    });
    if (r.error) throw new Error(r.error.message);
    return true;
  });
export const getPublicPlace = createServerFn({ method: "GET" })
  .inputValidator((input) => z.uuid().parse(input))
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Connection unavailable");
    const { publicDatabase } = await import("./public-db.server");
    const db = publicDatabase(url, key);
    const [place, items] = await Promise.all([
      db
        .from("places")
        .select("*")
        .eq("id", data)
        .eq("is_published", true)
        .is("deleted_at", null)
        .maybeSingle(),
      db
        .from("place_items")
        .select("*")
        .eq("place_id", data)
        .order("sort_order")
        .order("id")
        .limit(200),
    ]);
    if (place.error || items.error) throw new Error("Place unavailable");
    if (!place.data) return null;
    const { signPlacePhotos } = await import("./place-media.server");
    const photos = await signPlacePhotos([place.data.cover_path, ...place.data.gallery_paths]);
    return {
      place: {
        ...place.data,
        cover_url: place.data.cover_path ? (photos[place.data.cover_path] ?? null) : null,
      },
      gallery: place.data.gallery_paths
        .map((path) => photos[path])
        .filter((url): url is string => Boolean(url)),
      items: items.data,
    };
  });
export const getAdminPlacePhotos = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .inputValidator((input) => z.uuid().parse(input))
  .handler(async ({ data, context }) => {
    const place = await context.supabase
      .from("places")
      .select("cover_path,gallery_paths")
      .eq("id", data)
      .single();
    if (place.error) throw new Error("Place unavailable");
    const { signPlacePhotos } = await import("./place-media.server");
    return signPlacePhotos([place.data.cover_path, ...place.data.gallery_paths], true);
  });
export const getPlaceFeedback = createServerFn({ method: "GET" })
  .inputValidator((input) =>
    z.object({ placeId: z.uuid(), page: z.number().int().min(0) }).parse(input),
  )
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Connection unavailable");
    const { publicDatabase } = await import("./public-db.server");
    const db = publicDatabase(url, key);
    const r = await db
      .from("posts")
      .select(
        "*, profiles!posts_user_id_fkey(username, handle, avatar_path), likes(user_id, metric_eligible, reaction), comments(metric_eligible, id, body, user_id, parent_id, created_at, status, profiles!comments_user_id_fkey(username, handle, avatar_path))",
        { count: "exact" },
      )
      .eq("place_id", data.placeId)
      .eq("status", "published")
      .eq("metric_eligible", true)
      .order("created_at", { ascending: false })
      .order("id")
      .range(data.page * 20, data.page * 20 + 19);
    if (r.error) throw new Error("Feedback unavailable");
    return { posts: r.data, total: r.count ?? 0 };
  });
