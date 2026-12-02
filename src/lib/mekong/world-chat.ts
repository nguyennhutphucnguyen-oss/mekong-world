import { noExternalLinks, EXTERNAL_LINK_MESSAGE } from "./external-links";
import { z } from "zod";
import { COUNTRY_CODES } from "./countries";
import { languageSchema } from "./languages";
export const WORLD_CHAT_ROOM = "ZZ";
export const CHAT_PAGE_SIZE = 30;
export const CHAT_REACTIONS = ["❤️", "👍", "😂", "😮", "😢", "🙏"] as const;
export const chatRoomSchema = z.string().refine(c => c === WORLD_CHAT_ROOM || COUNTRY_CODES.includes(c));
export const chatPageSchema = z.object({ country: chatRoomSchema, before: z.iso.datetime({ offset: true }).nullable().default(null), after: z.iso.datetime({ offset: true }).nullable().default(null) });
export const chatMessageSchema = z.object({ country: chatRoomSchema, body: z.string().trim().min(1).max(500).refine(noExternalLinks,EXTERNAL_LINK_MESSAGE), language: languageSchema });
export const chatSendSchema = chatMessageSchema.extend({ id: z.uuid(), reply_to: z.uuid().nullable().default(null) }).strict();
export function mergeChatMessages<T extends { id: string; created_at: string }>(old: T[], fresh: T[], removed: string[] = []) {
  const rows = new Map(old.map(m => [m.id, m])); removed.forEach(id => rows.delete(id)); fresh.forEach(m => rows.set(m.id, m));
  return [...rows.values()].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
}
export function chatAtBottom(scrollTop: number, height: number, viewport: number) { return height - scrollTop - viewport < 48; }