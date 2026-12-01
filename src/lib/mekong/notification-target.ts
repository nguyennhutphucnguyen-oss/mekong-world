export type NotificationTarget =
  | {kind:"unavailable"}
  | {kind:"profile";handle:string}
  | {kind:"post";postId:string;commentId:string|null}
  | {kind:"ownPost";postId:string;commentId:string|null}
  | {kind:"journey"}
  | {kind:"business"}
  | {kind:"place";placeId:string};
export const notificationWords = {
  vi:{unavailable:"Nội dung không còn khả dụng",followBack:"Theo dõi lại",markAll:"Đánh dấu đã đọc tất cả",openProfile:"Xem hồ sơ {0}",openNotification:"Mở thông báo",readError:"Chưa đánh dấu đã đọc được. Vui lòng thử lại."},
  en:{unavailable:"This content is no longer available",followBack:"Follow back",markAll:"Mark all as read",openProfile:"View {0}'s profile",openNotification:"Open notification",readError:"Could not mark notifications as read. Please try again."},
} as const;
export function notificationPostAllowed(post: {user_id:string;status:string;is_draft:boolean;media_visibility:string;audience:string}, viewer:string, follower:boolean, blocked:boolean): boolean {
  return !blocked && (post.user_id===viewer || (post.status==="published"&&!post.is_draft&&post.media_visibility==="public"&&(post.audience==="public"||(post.audience==="followers"&&follower))));
}