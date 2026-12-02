export const NOTIFICATION_TYPES = ["reaction", "comment", "reply", "mention", "follow", "share", "post_approved", "post_rejected", "quote_received", "quote_accepted", "business_approved", "business_rejected", "payment_received"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** Settings rows: moderation results and quotes share one toggle each. */
export const NOTIFICATION_SETTINGS: { types: NotificationType[]; vi: string; en: string }[] = [
  { types: ["reaction"], vi: "Cảm xúc", en: "Reactions" },
  { types: ["comment"], vi: "Bình luận", en: "Comments" },
  { types: ["reply"], vi: "Trả lời bình luận", en: "Replies" },
  { types: ["mention"], vi: "Nhắc đến bạn", en: "Mentions" },
  { types: ["follow"], vi: "Người theo dõi mới", en: "New followers" },
  { types: ["share"], vi: "Chia sẻ", en: "Shares" },
  { types: ["post_approved", "post_rejected"], vi: "Kết quả kiểm duyệt", en: "Moderation results" },
  { types: ["quote_received", "quote_accepted"], vi: "Báo giá vé", en: "Flight quotes" },
  { types: ["business_approved", "business_rejected", "payment_received"], vi: "Doanh nghiệp", en: "Business" },
];

export const badgeCount = (n: number) => (n > 99 ? "99+" : String(n));

export function notificationPreview(body:string) { const text=body.replace(/\s+/g," ").trim();return text.length>120?`${text.slice(0,120)}…`:text; }
export function notificationText(n: { type: string; actor_count: number; emoji: string; post_id: string | null; comment_id?:string|null; preview?:string }, actor: string | null, en: boolean) {
  const commentAction=n.type==="comment"||n.type==="reply"||(n.type==="reaction"&&!!n.comment_id);
  const who = actor ? commentAction?actor:`@${actor}` : en ? "Someone" : "Ai đó";
  const others = n.actor_count > 1 ? (en ? ` and ${n.actor_count - 1} other${n.actor_count > 2 ? "s" : ""}` : ` và ${n.actor_count - 1} người khác`) : "";
  const a = who + others;
  const preview=n.preview?`: ${notificationPreview(n.preview)}`:"";
  switch (n.type) {
    case "reaction": return n.comment_id?(en?`${a} liked your comment${preview}`:`${a} đã thích bình luận của bạn${preview}`):(en ? `${a} reacted ${n.emoji} to your moment` : `${a} đã thả ${n.emoji} vào khoảnh khắc của bạn`);
    case "comment": return (en ? `${a} commented on your moment` : `${a} đã bình luận bài viết của bạn`)+preview;
    case "reply": return (en ? `${a} replied to your comment` : `${a} đã trả lời bình luận của bạn`)+preview;
    case "mention": return en ? `${a} mentioned you` : `${a} đã nhắc đến bạn`;
    case "follow": return en ? `${a} started following you` : `${a} đã bắt đầu theo dõi bạn`;
    case "share": return en ? `${a} shared your ${n.post_id ? "moment" : "profile"}` : `${a} đã chia sẻ ${n.post_id ? "khoảnh khắc" : "hồ sơ"} của bạn`;
    case "post_approved": return en ? "Your moment was approved and is now public" : "Khoảnh khắc của bạn đã được duyệt và công khai";
    case "post_rejected": return en ? "Your moment was not approved. Open it to see why or appeal." : "Khoảnh khắc của bạn không được duyệt. Mở để xem lý do hoặc kháng nghị.";
    case "quote_received": return en ? "You received a new flight quote" : "Bạn nhận được báo giá vé mới";
    case "quote_accepted": return en ? `${a} accepted your flight quote` : `${a} đã chấp nhận báo giá vé của bạn`;
    case "business_approved": return en ? "Your business was approved" : "Doanh nghiệp của bạn đã được duyệt";
    case "business_rejected": return en ? "Your business needs changes. Open it to see the reason." : "Doanh nghiệp của bạn cần chỉnh sửa. Mở để xem lý do.";
    case "payment_received": return en ? "You received a Pi Testnet payment" : "Bạn nhận được thanh toán Pi Testnet";
    default: return en ? "New notification" : "Thông báo mới";
  }
}

export function shortAgo(iso: string, en: boolean, now = Date.now()) {
  const m = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (m < 1) return en ? "now" : "vừa xong";
  if (m < 60) return en ? `${m}m` : `${m} phút`;
  const h = Math.floor(m / 60); if (h < 24) return en ? `${h}h` : `${h} giờ`;
  const d = Math.floor(h / 24); if (d < 7) return en ? `${d}d` : `${d} ngày`;
  return new Date(iso).toLocaleDateString(en ? "en" : "vi");
}
