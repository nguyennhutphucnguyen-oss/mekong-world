import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { checkCommunityContent } from "./moderation.server";
import { publicationStatus, type ModerationResult } from "./moderation";
import { readAttachments, readItems, contradictsFeedbackExperience } from "./feedback-validation";
import { checkSharedMedia } from "./media-check.server";

export async function moderateSubmission(db: SupabaseClient<Database>, userId: string, kind: "post" | "comment", id: string, retryMedia = false) {
  let outcome: ModerationResult = { decision: "review", reason: "Safety check unavailable. Your content remains unpublished for review." };
  let revision = 0;
  let contradictedExperience = false;
  try {
    // Read back the immutable, owner-scoped row: never classify client-supplied substitutes.
    type PostRow = Database["public"]["Tables"]["posts"]["Row"]; type CommentRow = Database["public"]["Tables"]["comments"]["Row"];
    const row = (kind === "post" ? await db.from("posts").select("*").eq("id", id).eq("user_id", userId).single() : await db.from("comments").select("*").eq("id", id).eq("user_id", userId).single()) as { data: PostRow | CommentRow; error: null } | { data: null; error: { message: string } };
    if (row.error) throw new Error("Submission unavailable");
    const recent = await db.from(kind === "post" ? "posts" : "comments").select("body").eq("user_id", userId).neq("id", id).order("created_at", { ascending: false }).limit(10);
    if (recent.error) throw new Error("Context unavailable");
    let context = JSON.stringify({ recentSubmissions: recent.data.map((r) => r.body) });
    let submitted = row.data.body;
    let mediaBlocked = false;
    if (!("is_draft" in row.data)) {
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
      contradictedExperience = row.data.is_feedback && contradictsFeedbackExperience(row.data.body);
      if (row.data.is_draft) return { status: "pending" as const, decision: "review" as const, reason: "Draft saved privately." };
      const attachments = readAttachments(row.data.attachments);
      submitted = JSON.stringify({ body: row.data.body, business_name: row.data.business_name, food_name: row.data.food_name, address: row.data.address, rating: row.data.rating, suggested_place: row.data.suggested_place, items: readItems(row.data.review_items), captions: attachments.map(a => a.caption), ...(row.data.is_gallery ? { gallery: row.data.photo_provenance, subject: "Authentic landscapes, culture, people and local life worldwide. A caption or known location is optional; missing metadata is not unsafe or fraudulent." } : {}), ...(row.data.forum_country ? { country: row.data.forum_country, attribution: row.data.photo_provenance, subject: "Respectful global cultural discussions, authentic local life and honest personal stories" } : {}) });
      const media = attachments.length ? attachments : row.data.media_path ? [{ path: row.data.media_path, type: row.data.media_type === "video" ? "video" as const : "image" as const, caption: "" }] : [];
      // A review attachment is not a declaration that the customer captured it.
      const source = row.data.is_feedback && !row.data.firsthand_confirmed ? "external" : row.data.photo_provenance && typeof row.data.photo_provenance === "object" && !Array.isArray(row.data.photo_provenance) && row.data.photo_provenance["source"] === "external" ? "external" : "original";
      const checks = [];
      for (const m of media) checks.push(await checkSharedMedia(db,{bucket:"community-media",path:m.path,type:m.type,userId,entityId:id,entityType:"post",revision,source,retry:retryMedia}));
      const failed = checks.find(c => c.decision === "reject") ?? checks.find(c => c.decision === "review");
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const recorded = await supabaseAdmin.rpc("record_post_media_review",{_id:id,_user:userId,_revision:revision,_state:failed?.decision === "reject" ? "rejected" : failed ? "review" : "approved"});
      if(recorded.error || !recorded.data) { console.warn("Media finalization failed",{code:recorded.error?.code,message:recorded.error?.message});throw new Error("Media checks could not be finalized"); }
      if(failed) { outcome={decision:failed.decision === "reject" ? "reject" : "review",reason:failed.reason};mediaBlocked=true; }
      context += JSON.stringify({mediaChecks:checks.map(c=>({decision:c.decision})),firsthandDeclaration:row.data.firsthand_confirmed,attribution:source,...(row.data.is_flow?{flow:true,policy:"Allow harmless humor, funny clips, dancing, trends and everyday entertainment. Reject off-topic political campaigning; legitimate cultural discussion remains allowed. Do not treat light entertainment as off-topic."}:{})});
      if (row.data.is_feedback) context += JSON.stringify({ feedbackPolicy: "Review of a real customer experience at the selected place. A 1–5 star rating is sufficient; description and media are optional. Missing visit date, GPS, capture declaration or short/empty description is not fraud. Check any supplied text/media for deception, spam, copyright violations and harmful content. Do not invent experience evidence, original-capture proof, verified visits or reward eligibility." });
    }
    if (!mediaBlocked) {
      outcome = contradictedExperience
        ? { decision: "reject", reason: "Feedback must describe a genuine customer experience. This text explicitly says no experience occurred." }
        : await checkCommunityContent({ text: submitted, context, mediaChecksComplete:kind === "post" });
    }
  } catch (error) {
    console.warn("Submission media pipeline unavailable",{stage:error instanceof Error ? error.message : "unknown"});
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