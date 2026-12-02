import {describe,it,expect} from "vitest";
import {notificationText,notificationPreview} from "@/lib/mekong/notifications";
describe("comment notification presentation",()=>{
 it("distinguishes reply previews from new post comments",()=>{
  expect(notificationText({type:"reply",actor_count:1,emoji:"",post_id:"post",comment_id:"reply",preview:"Cảm ơn bạn"},"An",false)).toBe("An đã trả lời bình luận của bạn: Cảm ơn bạn");
  expect(notificationText({type:"comment",actor_count:1,emoji:"",post_id:"post",comment_id:"comment",preview:"Bình luận mới"},"An",false)).toBe("An đã bình luận bài viết của bạn: Bình luận mới");
 });
 it("groups four comment likers without changing post reaction wording",()=>{
  expect(notificationText({type:"reaction",actor_count:4,emoji:"❤️",post_id:"post",comment_id:"comment"},"An",false)).toBe("An và 3 người khác đã thích bình luận của bạn");
 });
 it("bounds previews to 120 characters and collapses whitespace",()=>{
  expect(notificationPreview("Cảm ơn\n\n bạn")).toBe("Cảm ơn bạn");expect(notificationPreview("a".repeat(130))).toHaveLength(121);
 });
});