import { EXTERNAL_LINK_MESSAGE } from "./external-links";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { businessExtrasSchema, cleanDetails, familySchema, templateById } from "./business-templates";
import { ownsProfilePath } from "./validation";
import type { Json } from "@/integrations/supabase/types";

const draftKey = z.object({ place_id: z.uuid().nullable() });
/** Own registration draft (RLS: owner-only). */
export const getBusinessDraft = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).inputValidator(i => draftKey.parse(i)).handler(async ({ data, context }) => {
  let q = context.supabase.from("business_drafts").select("step,data,updated_at").eq("user_id", context.userId);
  q = data.place_id ? q.eq("place_id", data.place_id) : q.is("place_id", null);
  const r = await q.maybeSingle(); if (r.error) throw new Error("Draft unavailable");
  return r.data ? { step: r.data.step, data: r.data.data as Json, updated_at: r.data.updated_at } : null;
});
export const saveBusinessDraft = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(i => draftKey.extend({ step: z.number().int().min(1).max(4), data: z.record(z.string(), z.unknown()) }).refine(v => JSON.stringify(v.data).length < 150000, "Draft too large").parse(i))
  .handler(async ({ data, context }) => {
    let q = context.supabase.from("business_drafts").select("id").eq("user_id", context.userId);
    q = data.place_id ? q.eq("place_id", data.place_id) : q.is("place_id", null);
    const existing = await q.maybeSingle();
    const values = { user_id: context.userId, place_id: data.place_id, step: data.step, data: data.data as never, updated_at: new Date().toISOString() };
    const r = existing.data ? await context.supabase.from("business_drafts").update(values).eq("id", existing.data.id) : await context.supabase.from("business_drafts").insert(values);
    if (r.error) throw new Error("Draft could not be saved");
    return { saved_at: values.updated_at };
  });
export const deleteBusinessDraft = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => draftKey.parse(i)).handler(async ({ data, context }) => {
  let q = context.supabase.from("business_drafts").delete().eq("user_id", context.userId);
  q = data.place_id ? q.eq("place_id", data.place_id) : q.is("place_id", null);
  await q; return true;
});
/** Private licence/representative details; RLS limits reads to the business manager and the app owner. */
export const getBusinessPrivate = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ place_id: z.uuid() }).parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.from("business_private_details").select("licence_number,licence_path,representative_name").eq("place_id", data.place_id).maybeSingle();
  if (r.error) throw new Error("Private details unavailable");
  return r.data;
});
/** Saves the validated per-category JSON, general extras and private details after the listing itself was saved. */
export const saveBusinessDetails = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => businessExtrasSchema.parse(i)).handler(async ({ data, context }) => {
  const { requireAppLockVerification } = await import("./app-lock.server"); await requireAppLockVerification(context, "business");
  const manages = await context.supabase.rpc("manages_business", { _place: data.place_id });
  if (manages.data !== true) throw new Error("Business access required");
  const previous=await context.supabase.from("places").select("category_details").eq("id",data.place_id).single();if(previous.error)throw new Error("Business unavailable");const detailsBefore=previous.data.category_details;const generalBefore=detailsBefore&&typeof detailsBefore==="object"&&!Array.isArray(detailsBefore)?detailsBefore["general"]:null;const oldWebsite=generalBefore&&typeof generalBefore==="object"&&!Array.isArray(generalBefore)&&typeof generalBefore["website"]==="string"?generalBefore["website"]:"";if((data.general.website??"")!==oldWebsite)throw new Error(EXTERNAL_LINK_MESSAGE);
  const t = templateById(data.template);if(!t)throw new Error("Unknown business template");
  const parsed = familySchema(t.family).safeParse(data.details);
  if (!parsed.success) throw new Error("Required industry details are missing");
  for (const path of [data.general.logo_path, data.private?.licence_path].filter((p): p is string => !!p)) if (!ownsProfilePath(path, context.userId)) throw new Error("Use your own uploaded file");
  const details = cleanDetails({ ...parsed.data as object, general: data.general }) as Record<string, unknown>;
  const { checkCommunityContent } = await import("./moderation.server");
  const checked = await checkCommunityContent({ text: JSON.stringify(details).slice(0, 12000), context: "Business listing category details (menu, rooms, vehicles, packages, prices). Allow ordinary factual business information; reject unsafe or deceptive content.", mediaChecksComplete: true });
  if (checked.decision === "reject") throw new Error(checked.reason || "Details were not accepted");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const r = await supabaseAdmin.from("places").update({ business_template: t.id, business_templates: [t.id, ...(data.templates ?? []).filter(x => x !== t.id)].slice(0, 5), category_details: details as never }).eq("id", data.place_id);
  if (r.error) throw new Error("Details could not be saved");
  if (data.private) {
    const p = await context.supabase.from("business_private_details").upsert({ place_id: data.place_id, ...data.private, updated_by: context.userId, updated_at: new Date().toISOString() });
    if (p.error) throw new Error("Private details could not be saved");
  }
  return { ok: true };
});
/** Removes photos uploaded during an abandoned registration: only the caller's own paths that no place row references. */
export const discardBusinessUploads = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ paths: z.array(z.string().max(300)).max(40) }).parse(i)).handler(async ({ data, context }) => {
  const own = [...new Set(data.paths)].filter(p => ownsProfilePath(p, context.userId));
  if (!own.length) return { removed: 0 };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const used = await supabaseAdmin.from("places").select("cover_path,gallery_paths").or(`cover_path.in.(${own.map(p => `"${p}"`).join(",")}),gallery_paths.ov.{${own.map(p => `"${p}"`).join(",")}}`);
  if (used.error) throw new Error("Cleanup unavailable");
  const keep = new Set(used.data.flatMap(r => [r.cover_path, ...(r.gallery_paths ?? [])]));
  const drop = own.filter(p => !keep.has(p));
  if (drop.length) { const r = await supabaseAdmin.storage.from("place-media").remove(drop); if (r.error) throw new Error("Cleanup unavailable"); }
  return { removed: drop.length };
});
