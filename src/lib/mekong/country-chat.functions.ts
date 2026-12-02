import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { chatMessageSchema } from "./share";
const country = z.string().regex(/^[A-Z]{2}$/);
export const getCountryChat = createServerFn({ method: "GET" }).inputValidator(i => country.parse(i)).handler(async ({ data }) => {
  setResponseHeader("Cache-Control", "no-store");
  const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"]; if (!url || !key) throw new Error("Chat unavailable");
  const { publicDatabase } = await import("./public-db.server");
  const r = await publicDatabase(url, key).from("country_chat_messages").select("id,user_id,body,language,created_at,profiles!country_chat_messages_user_id_fkey(username,handle,avatar_path,country_code)").eq("country", data).eq("status", "published").order("created_at", { ascending: false }).limit(60);
  if (r.error) throw new Error("Chat unavailable");
  const { signProfileMedia } = await import("./media.server");
  const messages = r.data.reverse();
  return { messages, avatars: await signProfileMedia(messages.map(m => ({ ownerId: m.user_id, path: m.profiles?.avatar_path }))) };
});
/** Signed-in Pi members (or the owner) send after the shared AI safety check; only the server inserts. */
export const sendCountryChat = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => chatMessageSchema.parse(i)).handler(async ({ data, context }) => {
  const [link, owner] = await Promise.all([context.supabase.from("pi_identity_links").select("user_id").eq("user_id", context.userId).maybeSingle(), context.supabase.rpc("has_role", { _user_id: context.userId, _role: "owner" })]);
  if (!link.data && owner.data !== true) throw new Error("Liên kết Pi để gửi tin nhắn");
  const { checkCommunityContent } = await import("./moderation.server");
  const verdict = await checkCommunityContent({ text: data.body, context: JSON.stringify({ surface: "public country live chat", country: data.country, policy: "Short casual chat is fine. Reject harassment, hate, scams, spam links, sexual content and personal data." }) });
  if (verdict.decision !== "approve") throw new Error(verdict.decision === "reject" ? verdict.reason : "Tin nhắn đang chờ kiểm tra an toàn, vui lòng thử lại");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const r = await supabaseAdmin.from("country_chat_messages").insert({ country: data.country, user_id: context.userId, body: data.body, language: data.language }).select("id").single();
  if (r.error) throw new Error(/wait/.test(r.error.message) ? "Gửi chậm lại một chút" : "Không gửi được tin nhắn");
  return r.data;
});
export const deleteCountryChat = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.uuid().parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.from("country_chat_messages").delete().eq("id", data); if (r.error) throw new Error("Không xoá được"); return true;
});
export const reportCountryChat = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ id: z.uuid(), reason: z.string().trim().min(3).max(500) }).parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.from("chat_message_reports").upsert({ message_id: data.id, user_id: context.userId, reason: data.reason }, { onConflict: "message_id,user_id", ignoreDuplicates: true }); if (r.error) throw new Error("Không gửi được báo cáo"); return true;
});
