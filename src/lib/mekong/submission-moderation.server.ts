import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { checkCommunityContent } from "./moderation.server";
import { publicationStatus, type ModerationResult } from "./moderation";
import { readAttachments, readItems } from "./feedback-validation";

export async function moderateSubmission(db: SupabaseClient<Database>, userId: string, kind: "post" | "comment", id: string) {
  let outcome: ModerationResult = { decision: "review", reason: "Safety check unavailable. Your content remains unpublished for review." };
  let revision = 0;
  try {
    // Read back the immutable, owner-scoped row: never classify client-supplied substitutes.
    const row = await db.from(kind === "post" ? "posts" : "comments").select("*").eq("id", id).eq("user_id", userId).single();
    if (row.error) throw new Error("Submission unavailable");
    const recent = await db.from(kind === "post" ? "posts" : "comments").select("body").eq("user_id", userId).neq("id", id).order("created_at", { ascending: false }).limit(10);
    if (recent.error) throw new Error("Context unavailable");
    let context = JSON.stringify({ recentSubmissions: recent.data.map((r) => r.body) });
    let submitted = row.data.body;
    const imageUrls: string[] = [];
    let hasVideo = false;
    if ("post_id" in row.data) {
      const post = await db.from("posts").select("body,business_name,status").eq("id", row.data.post_id).eq("status", "published").single();
      const thread = await db.from("comments").select("body").eq("post_id", row.data.post_id).eq("status", "published").order("created_at", { ascending: false }).limit(10);
      if (post.error || thread.error) throw new Error("Conversation unavailable");
      let parent = "";
      if (row.data.parent_id) {
        const result = await db.from("comments").select("body").eq("id", row.data.parent_id).eq("status", "published").single();
        if (result.error) throw new Error("Reply context unavailable");
        parent = result.data.body;
      }
      context += JSON.stringify({ post: post.data, parent, thread: thread.data });
    } else {
      revision = row.data.revision;
      if (row.data.is_draft) return { status: "pending" as const, decision: "review" as const, reason: "Draft saved privately." };
      const attachments = readAttachments(row.data.attachments);
      submitted = JSON.stringify({ body: row.data.body, business_name: row.data.business_name, food_name: row.data.food_name, address: row.data.address, rating: row.data.rating, suggested_place: row.data.suggested_place, items: readItems(row.data.review_items), captions: attachments.map(a => a.caption), ...(row.data.is_gallery ? { gallery: row.data.photo_provenance, subject: "Authentic Mekong Delta landscapes, culture, people and local life" } : {}), ...(row.data.forum_country ? { country: row.data.forum_country, attribution: row.data.photo_provenance, subject: "Respectful global cultural discussions, authentic local life and honest personal stories" } : {}) });
      hasVideo = row.data.media_type === "video" || attachments.some(a => a.type === "video");
      if (hasVideo) outcome = { decision: "review", reason: "Videos remain unpublished until video safety checks are available." };
      else {
        const paths = attachments.length ? attachments.map(a => a.path) : row.data.media_path ? [row.data.media_path] : [];
        for (const path of paths) {
          const signed = await db.storage.from("community-media").createSignedUrl(path, 300);
          if (signed.error) throw new Error("Image unavailable");
          imageUrls.push(signed.data.signedUrl);
        }
      }
    }
    if (!hasVideo) {
      outcome = await checkCommunityContent({ text: submitted, context, ...(imageUrls.length ? { imageUrls } : {}) });
    }
  } catch {
    // An unavailable read/check never grants publication.
  }
  // The privileged operation only finalizes this authenticated member's persisted submission.
  // The RPC rechecks suspension atomically and cannot be invoked by browser clients.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const final = kind === "post"
    ? await supabaseAdmin.rpc("finalize_feedback_revision", { _id: id, _user_id: userId, _revision: revision, _decision: outcome.decision, _reason: outcome.reason })
    : await supabaseAdmin.rpc("finalize_ai_moderation", { _kind: kind, _id: id, _user_id: userId, _decision: outcome.decision, _reason: outcome.reason });
  if (final.error || final.data !== true) return { status: "pending" as const, decision: "review" as const, reason: "Your content remains unpublished. A moderator must review it." };
  return { ...outcome, status: publicationStatus(outcome.decision) };
}