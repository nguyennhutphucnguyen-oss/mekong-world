import { createServerFn } from "@tanstack/react-start";
import { requireActiveAccount } from "./account-middleware";

/** Businesses the member owns or registered; the founder sees every business. Read-only summary for the business hub. */
export const getManagedBusinesses = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  const founder = (await context.supabase.rpc("is_founder")).data === true;
  let q = context.supabase.from("places").select("id,name,city,country_code,verified,is_published,is_business,owner_id,contributor_id,listing_decision,listing_reason,cover_path,place_categories(slug)")
    .eq("is_business", true).is("deleted_at", null).order("updated_at", { ascending: false }).limit(200);
  if (!founder) q = q.or(`owner_id.eq.${context.userId},contributor_id.eq.${context.userId}`);
  const r = await q; if (r.error) throw new Error("Businesses unavailable");
  const claims = founder ? { data: [] } : await context.supabase.from("business_claims").select("place_id,status,review_note").eq("user_id", context.userId);
  const claimOf = new Map((claims.data ?? []).map(c => [c.place_id, c]));
  return {
    founder,
    rows: r.data.map(p => {
      const claim = claimOf.get(p.id), mine = p.owner_id === context.userId;
      const status: "verified" | "pending" | "rejected" = p.verified && (mine || founder) ? "verified"
        : claim?.status === "rejected" || p.listing_decision === "reject" ? "rejected" : "pending";
      return { id: p.id, name: p.name, city: p.city, country_code: p.country_code, published: p.is_published, mine, status,
        reason: status === "rejected" ? claim?.review_note || p.listing_reason || "" : "",
        category: (p.place_categories as { slug: string } | null)?.slug ?? "" };
    }),
  };
});
