/** Editable, free chat policy. Original text is checked, never rewritten. */
export const CHAT_BANNED_WORDS = ["fuck you", "motherfucker", "địt mẹ", "đụ mẹ", "con đĩ"];
export const CHAT_SCAM_PATTERNS = [/send me your (?:passphrase|seed phrase|password|otp)/i, /guaranteed (?:profit|returns)/i, /cam kết lợi nhuận/i, /gửi (?:cho tôi |mình )?(?:mật khẩu|passphrase|mã otp)/i, /javascript\s*:/i];
export function chatFilter(body: string, linksAllowed: boolean): "banned" | "spam" | "contact" | "link_age" | "link_count" | null {
  const text = body.normalize("NFKC").toLowerCase().replace(/[\u0660-\u0669]/g, c => String(c.charCodeAt(0) - 0x660)).replace(/[\u06f0-\u06f9]/g, c => String(c.charCodeAt(0) - 0x6f0));
  if (CHAT_BANNED_WORDS.some(word => text.includes(word))) return "banned";
  if (CHAT_SCAM_PATTERNS.some(pattern => pattern.test(text))) return "spam";
  if (/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/u.test(text) || /(?:^|[^\d])(?:\+?\d[\s().-]?){9,15}(?:$|[^\d])/.test(text)) return "contact";
  const links = text.match(/https?:\/\/[^\s]+|www\.[^\s]+|\b[\w-]+\.(?:com|net|org|app|io|dev|vn|co)(?:\/[^\s]*)?/g) ?? [];
  if (links.length > 1) return "link_count";
  if (links.length && !linksAllowed) return "link_age";
  return null;
}