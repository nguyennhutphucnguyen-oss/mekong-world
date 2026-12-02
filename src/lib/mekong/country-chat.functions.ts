import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireActiveAccount, requireFounder } from "./account-middleware";
import { CHAT_REACTIONS, chatPageSchema, chatSendSchema } from "./world-chat";
import { chatFilter } from "./chat-filter";
import { unicodeEmojiSchema } from "./emoji";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
const CHAT_SELECT = "id,country,user_id,body,language,created_at,reply_to,is_test,profiles!country_chat_messages_user_id_fkey(username,handle:public_handle,avatar_path,country_code),chat_message_reactions!chat_message_reactions_message_id_fkey(user_id,reaction,reaction_emoji)" as const;
async function readRows(db: SupabaseClient<Database>, room: string, ids: string[]) {
  if (!ids.length) return { messages: [], avatars: {} };
  const result = await db.from("country_chat_messages").select(CHAT_SELECT).in("id", ids).eq("country", room).eq("status", "published").order("created_at");
  if (result.error) throw new Error("Chat unavailable");
  const replyIds = [...new Set(result.data.flatMap(m => m.reply_to ? [m.reply_to] : []))];
  const admitted: string[] = [];
  for (let i = 0; i < replyIds.length; i += 30) { const visible = await db.rpc("visible_chat_ids", { _ids: replyIds.slice(i, i + 30) }); if (!visible.error) admitted.push(...visible.data); }
  const replies = admitted.length ? await db.from("country_chat_messages").select("id,body,status").in("id", admitted).eq("status", "published") : null;
  const replyMap = new Map((replies?.data ?? []).map(m => [m.id, m]));
  const messages = result.data.map(m => ({ ...m, reply: replyMap.get(m.reply_to ?? "") ?? null }));
  const { signProfileMedia } = await import("./media.server");
  return { messages, avatars: await signProfileMedia(messages.map(m => ({ ownerId: m.user_id, path: m.profiles?.avatar_path }))) };
}
export const getCountryChat = createServerFn({ method: "GET" }).inputValidator(i => chatPageSchema.parse(typeof i === "string" ? { country: i } : i)).handler(async ({ data }) => {
  setResponseHeader("Cache-Control", "no-store");
  const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"]; if (!url || !key) throw new Error("Chat unavailable");
  const { viewerDatabase } = await import("./public-db.server"); const db = await viewerDatabase(url, key);
  const r = await db.rpc("read_chat_room", { _room: data.country, ...(data.before ? { _before: data.before } : {}), ...(data.after ? { _after: data.after } : {}) });
  if (r.error) throw new Error("Chat unavailable");
  return { ...await readRows(db, data.country, r.data.map(m => m.id)), more: r.data.length === 30 };
});
export const getChatUpdates = createServerFn({ method: "GET" }).inputValidator(i => chatPageSchema.extend({ visible: z.array(z.uuid()).max(30) }).parse(i)).handler(async ({ data }) => {
  setResponseHeader("Cache-Control", "no-store");
  const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"]; if (!url || !key) throw new Error("Chat unavailable");
  const { viewerDatabase } = await import("./public-db.server"); const db = await viewerDatabase(url, key);
  const [fresh, visible] = await Promise.all([db.rpc("read_chat_room", { _room: data.country, ...(data.after ? { _after: data.after } : {}) }), db.rpc("visible_chat_ids", { _ids: data.visible })]);
  if (fresh.error || visible.error) throw new Error("Chat unavailable");
  const ids = [...new Set([...fresh.data.map(m => m.id), ...visible.data])];
  return { ...await readRows(db, data.country, ids), removed: data.visible.filter(id => !visible.data.includes(id)), more: fresh.data.length === 30 };
});
export const getChatAccess = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  const [allowed, owner, profile] = await Promise.all([context.supabase.rpc("chat_member_allowed", { _user: context.userId }), context.supabase.rpc("has_role", { _user_id: context.userId, _role: "owner" }), context.supabase.from("profiles").select("country_code,is_private").eq("id", context.userId).single()]);
  const test=await context.supabase.rpc("account_is_test",{_user:context.userId});
  return { canSend: allowed.data === true, owner: owner.data === true, isTest:test.data===true, country: profile.data?.is_private ? null : profile.data?.country_code ?? null };
});
/** Zero-AI-cost chat: verified account, free filter, then atomic database flood/mute checks. */
export const sendCountryChat = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => chatSendSchema.parse(i)).handler(async ({ data, context }) => {
  const [allowed, links, existing] = await Promise.all([context.supabase.rpc("chat_member_allowed", { _user: context.userId }), context.supabase.rpc("chat_links_allowed"), context.supabase.from("country_chat_messages").select("id").eq("id", data.id).eq("user_id", context.userId).eq("status", "published").maybeSingle()]);
  if (allowed.data !== true) throw new Error("Liên kết Pi hoặc kiểm tra quyền trò chuyện của bạn");
  if (existing.data) return existing.data;
  const failure = chatFilter(data.body, links.data === true);
  if (failure) throw new Error(failure === "contact" ? "Không chia sẻ số điện thoại hoặc email trong chat" : failure === "link_age" ? "Tài khoản cần đủ 3 ngày để chia sẻ liên kết" : failure === "link_count" ? "Mỗi tin nhắn chỉ có tối đa 1 liên kết" : "Tin nhắn không đáp ứng quy tắc trò chuyện");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const r = await supabaseAdmin.from("country_chat_messages").insert({ id: data.id, country: data.country, user_id: context.userId, body: data.body, language: data.language, reply_to: data.reply_to }).select("id").single();
  if (r.error) throw new Error(/wait/.test(r.error.message) ? "Gửi chậm lại một chút" : "Không gửi được tin nhắn");
  return r.data;
});
export const deleteCountryChat = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.uuid().parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.rpc("hide_chat_message", { _message: data }); if (r.error) throw new Error("Không xoá được"); return true;
});
export const reportCountryChat = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ id: z.uuid(), reason: z.string().trim().min(3).max(500), account: z.boolean().default(false) }).parse(i)).handler(async ({ data, context }) => {
  const visible = await context.supabase.rpc("chat_message_visible", { _message: data.id }); if (!visible.data) throw new Error("Tin nhắn không còn khả dụng");
  const r = await context.supabase.from("chat_message_reports").upsert({ message_id: data.id, user_id: context.userId, reason: data.reason, report_account: data.account }, { onConflict: "message_id,user_id", ignoreDuplicates: true }); if (r.error) throw new Error("Không gửi được báo cáo"); return true;
});
export const reactToChat = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ id: z.uuid(), reaction: unicodeEmojiSchema.nullable() }).parse(i)).handler(async ({ data, context }) => {
  const result = data.reaction ? await context.supabase.from("chat_message_reactions").upsert({ message_id: data.id, user_id: context.userId, reaction: CHAT_REACTIONS.find(r => r === data.reaction) ?? "❤️", reaction_emoji: data.reaction }) : await context.supabase.from("chat_message_reactions").delete().eq("message_id", data.id).eq("user_id", context.userId);
  if (result.error) throw new Error("Không cập nhật được cảm xúc"); return true;
});
export const getChatReports = createServerFn({ method: "GET" }).middleware([requireFounder]).inputValidator(i => z.number().int().min(0).max(1000).parse(i)).handler(async ({ data, context }) => {
  const result = await context.supabase.from("chat_message_reports").select("id,reason,report_account,created_at,country_chat_messages!chat_message_reports_message_id_fkey(id,user_id,country,body,status,profiles!country_chat_messages_user_id_fkey(username,handle:public_handle))", { count: "exact" }).eq("resolved", false).order("created_at", { ascending: false }).range(data * 20, data * 20 + 19);
  if (result.error) throw new Error("Chat reports unavailable"); return { rows: result.data, total: result.count ?? 0 };
});
export const reviewChatReport = createServerFn({ method: "POST" }).middleware([requireFounder]).inputValidator(i => z.object({ id: z.uuid(), restore: z.boolean() }).parse(i)).handler(async ({ data, context }) => { const result = await context.supabase.rpc("review_chat_report", { _report: data.id, _restore: data.restore }); if (result.error) throw new Error("Review unavailable"); return true; });
export const moderateChatAccount = createServerFn({ method: "POST" }).middleware([requireFounder]).inputValidator(i => z.object({ id: z.uuid(), minutes: z.number().int().min(0).max(10080), locked: z.boolean(), reason: z.string().min(3).max(500) }).parse(i)).handler(async ({ data, context }) => { const result = await context.supabase.rpc("moderate_chat_account", { _user: data.id, _minutes: data.minutes, _locked: data.locked, _reason: data.reason }); if (result.error) throw new Error("Chat moderation unavailable"); return true; });
