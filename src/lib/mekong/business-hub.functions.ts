import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount, requireFounder } from "./account-middleware";
import { businessChecklist, checklistPercent } from "./business-hub";

/** Businesses the member owns or registered; the founder sees every business. Read-only summary for the merchant centre. */
export const getManagedBusinesses = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  const founder = (await context.supabase.rpc("is_founder")).data === true;
  let q = context.supabase.from("places").select("id,name,city,country_code,verified,is_published,is_business,owner_id,contributor_id,listing_decision,listing_reason,cover_path,gallery_paths,description,description_vi,latitude,longitude,opening_hours,contact,service_links,delivery_links,room_booking_url,accepted_cryptocurrencies,media_review_state,is_test,business_template,category_details,reliable_rating,reliable_rating_count,place_categories(slug,name,name_vi)")
    .eq("is_business", true).is("deleted_at", null).order("updated_at", { ascending: false }).limit(200);
  if (!founder) q = q.or(`owner_id.eq.${context.userId},contributor_id.eq.${context.userId}`);
  const r = await q; if (r.error) throw new Error("Businesses unavailable");
  const ids = r.data.map(p => p.id);
  const [claims, items] = await Promise.all([
    founder ? Promise.resolve({ data: [] as { place_id: string; status: string; review_note: string | null }[] }) : context.supabase.from("business_claims").select("place_id,status,review_note").eq("user_id", context.userId),
    ids.length ? context.supabase.from("place_items").select("place_id,price_amount").in("place_id", ids).eq("active", true).not("price_amount", "is", null).limit(2000) : Promise.resolve({ data: [] as { place_id: string }[] }),
  ]);
  const claimOf = new Map((claims.data ?? []).map(c => [c.place_id, c]));
  const priced = new Map<string, number>(); for (const i of items.data ?? []) priced.set(i.place_id, (priced.get(i.place_id) ?? 0) + 1);
  const { signPlacePhotos } = await import("./place-media.server");
  const covers = await signPlacePhotos(r.data.map(p => p.cover_path), founder);
  return {
    founder,
    rows: r.data.map(p => {
      const claim = claimOf.get(p.id), mine = p.owner_id === context.userId, contributor = p.contributor_id === context.userId && !p.owner_id && !p.verified;
      const status: "verified" | "pending" | "rejected" = p.verified && (mine || founder) ? "verified"
        : claim?.status === "rejected" || p.listing_decision === "reject" ? "rejected" : "pending";
      const cat = p.place_categories as { slug: string; name: string; name_vi: string | null } | null;
      const links = (Array.isArray(p.service_links) ? p.service_links.length : 0) + (Array.isArray(p.delivery_links) ? p.delivery_links.length : 0) + (p.room_booking_url ? 1 : 0);
      const photoCount = (p.cover_path ? 1 : 0) + (p.gallery_paths?.length ?? 0);
      const checklist = businessChecklist({ name: p.name, description: p.description || p.description_vi, cover: !!p.cover_path, photos: photoCount, located: p.latitude !== null && p.longitude !== null, hours: p.opening_hours, pricedItems: priced.get(p.id) ?? 0, contact: p.contact, links, piDeclared: (p.accepted_cryptocurrencies ?? []).length > 0, template: p.business_template, details: p.category_details });
      return { id: p.id, name: p.name, city: p.city, country_code: p.country_code, published: p.is_published, mine, contributor, status,
        reason: status === "rejected" ? claim?.review_note || p.listing_reason || "" : "",
        category: cat?.slug ?? "", categoryName: cat?.name ?? "", categoryNameVi: cat?.name_vi ?? "",
        coverUrl: p.cover_path ? covers[p.cover_path] ?? null : null, rating: p.reliable_rating, ratingCount: p.reliable_rating_count ?? 0,
        mediaState: p.media_review_state ?? "unchecked", photoCount, checklist, isTest: p.is_test, template: p.business_template, details: p.category_details };
    }),
  };
});

/** Latest published reviews of a managed business, with whether the owner has replied. */
export const getBusinessReviews = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).inputValidator((i: unknown) => {
  const v = i as { place_id?: unknown }; if (typeof v?.place_id !== "string" || !/^[0-9a-f-]{36}$/.test(v.place_id)) throw new Error("Invalid business"); return { place_id: v.place_id };
}).handler(async ({ data, context }) => {
  const founder = (await context.supabase.rpc("is_founder")).data === true;
  const p = await context.supabase.from("places").select("owner_id,contributor_id").eq("id", data.place_id).maybeSingle();
  if (!p.data || !(founder || p.data.owner_id === context.userId || p.data.contributor_id === context.userId)) throw new Error("Business access required");
  const posts = await context.supabase.from("posts").select("id,user_id,body,rating,created_at").eq("place_id", data.place_id).eq("is_feedback", true).eq("status", "published").eq("is_draft", false).order("created_at", { ascending: false }).limit(50);
  if (posts.error) throw new Error("Reviews unavailable");
  const owner = p.data.owner_id, postIds = posts.data.map(x => x.id), userIds = [...new Set(posts.data.map(x => x.user_id))];
  const [replies, profiles] = await Promise.all([
    owner && postIds.length ? context.supabase.from("comments").select("post_id").in("post_id", postIds).eq("user_id", owner) : Promise.resolve({ data: [] as { post_id: string }[] }),
    userIds.length ? context.supabase.from("profiles").select("id,username,handle:public_handle").in("id", userIds) : Promise.resolve({ data: [] as { id: string; username: string; handle: string | null }[] }),
  ]);
  const replied = new Set((replies.data ?? []).map(c => c.post_id)), who = new Map((profiles.data ?? []).map(x => [x.id, x]));
  return posts.data.map(x => ({ id: x.id, body: (x.body ?? "").slice(0, 280), rating: x.rating, created_at: x.created_at, replied: replied.has(x.id), author: who.get(x.user_id)?.username ?? "" }));
});

/** App-owner decision; the RPC rechecks the owner role, records audit and notifies the merchant. */
export const reviewBusiness = createServerFn({ method: "POST" }).middleware([requireFounder])
  .inputValidator(i => z.object({ place_id: z.uuid(), approve: z.boolean(), reason: z.string().trim().max(500) }).refine(v => v.approve || v.reason.length >= 5, "A rejection reason is required").parse(i))
  .handler(async ({ data, context }) => {
    const { requireAppLockVerification } = await import("./app-lock.server"); await requireAppLockVerification(context, "admin");
    const r = await context.supabase.rpc("owner_review_business", { _place: data.place_id, _approve: data.approve, _reason: data.reason });
    if (r.error) throw new Error(r.error.message);
    return { status: r.data as "verified" | "rejected" };
  });
/** Pending businesses for the owner console queue, with the shared checklist percentage. */
export const getApprovalQueue = createServerFn({ method: "GET" }).middleware([requireFounder]).handler(async ({ context }) => {
  const r = await context.supabase.from("places").select("id,name,city,is_test,verified,listing_decision,cover_path,gallery_paths,description,description_vi,latitude,longitude,opening_hours,contact,service_links,delivery_links,room_booking_url,accepted_cryptocurrencies,business_template,category_details,place_items(price_amount,active)")
    .eq("is_business", true).eq("verified", false).is("deleted_at", null).neq("listing_decision", "reject").order("updated_at", { ascending: false }).limit(100);
  if (r.error) throw new Error("Approval queue unavailable");
  return r.data.map(p => {
    const links = (Array.isArray(p.service_links) ? p.service_links.length : 0) + (Array.isArray(p.delivery_links) ? p.delivery_links.length : 0) + (p.room_booking_url ? 1 : 0);
    const items = (p.place_items ?? []) as { price_amount: number | null; active: boolean }[];
    const checklist = businessChecklist({ name: p.name, description: p.description || p.description_vi, cover: !!p.cover_path, photos: (p.cover_path ? 1 : 0) + p.gallery_paths.length, located: p.latitude !== null && p.longitude !== null, hours: p.opening_hours, pricedItems: items.filter(i => i.active && i.price_amount !== null).length, contact: p.contact, links, piDeclared: p.accepted_cryptocurrencies.length > 0, template: p.business_template, details: p.category_details });
    return { id: p.id, name: p.name, city: p.city, isTest: p.is_test, pct: checklistPercent(checklist), checklist };
  });
});
export const createTestBusiness = createServerFn({ method: "POST" }).middleware([requireFounder])
  .inputValidator(i => z.object({ template: z.string().regex(/^[a-z_]{2,40}$/) }).parse(i))
  .handler(async ({ data, context }) => {
    const { requireAppLockVerification } = await import("./app-lock.server"); await requireAppLockVerification(context, "admin");
    const { templateById } = await import("./business-templates");
    const t = templateById(data.template); if (!t) throw new Error("Unknown business type");
    const cat = await context.supabase.from("place_categories").select("id").eq("slug", t.category).single();
    if (cat.error) throw new Error("Category unavailable");
    const r = await context.supabase.rpc("owner_create_test_business", { _category: cat.data.id, _template: t.id });
    if (r.error) throw new Error(r.error.message);
    return { id: r.data as string };
  });
export const deleteTestBusinesses = createServerFn({ method: "POST" }).middleware([requireFounder]).handler(async ({ context }) => {
  const { requireAppLockVerification } = await import("./app-lock.server"); await requireAppLockVerification(context, "admin");
  const r = await context.supabase.rpc("owner_delete_test_businesses");
  if (r.error) throw new Error(r.error.message);
  return { deleted: r.data as number };
});
