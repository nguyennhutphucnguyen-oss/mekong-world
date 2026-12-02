import { describe, expect, it } from "vitest";
import { commentThreads, commentTree, visibleCommentReplies, commentRelativeTime, commentReplyBody,replyMentionTarget } from "@/lib/mekong/comment-threads";
const row = (id: string, parent_id: string | null, time = "2026-12-02T12:00:00Z") => ({ id, parent_id, created_at: time, comment_reactions: [] });
describe("two-level comment presentation", () => {
  it("keeps legacy roots and places replies immediately below their actual parent", () => {
    const threads = commentTree([row("root",null),row("reply","root","2026-12-02T12:01:00Z"),row("deep","reply","2026-12-02T12:04:00Z"),row("later","root","2026-12-02T12:02:00Z"),row("legacy",null)],"oldest");
    expect(threads.map(t=>t.id)).toEqual(["legacy","root"]);
    const root=threads.find(t=>t.id==="root");expect(root?.children.map(c=>c.id)).toEqual(["reply","later"]);
    expect(root?.children[0]?.children.map(c=>c.id)).toEqual(["deep"]);
  });
  it("never attaches orphaned replies to unrelated roots", () => {
    expect(commentThreads([row("root",null),row("orphan","missing")],"newest").map(t=>t.root.id)).toEqual(["orphan","root"]);
  });
  it("terminates cyclic legacy references with one deterministic thread", () => {
    const threads=commentThreads([row("a","b"),row("b","a"),row("z","a")],"newest");
    expect(threads).toHaveLength(1);expect(threads[0]?.root.id).toBe("a");expect(threads[0]?.replies).toHaveLength(2);
  });
  it("collapses to the two newest replies and reveals focused replies", () => {
    const replies=[row("1","root"),row("2","root"),row("3","root"),row("4","root")];
    expect(visibleCommentReplies(replies,false).map(c=>c.id)).toEqual(["3","4"]);
    expect(visibleCommentReplies(replies,true)).toHaveLength(4);
    expect(visibleCommentReplies(replies,false,"1")).toHaveLength(4);
  });
  it("does not duplicate the prefilled recipient name or alter unrelated text", () => {
    expect(commentReplyBody("Minh Trường Cảm ơn bạn", "Minh Trường")).toBe("Cảm ơn bạn");
    expect(commentReplyBody("Nội dung gốc", "Minh Trường")).toBe("Nội dung gốc");
  });
  it("requires the actual parent mention only for cross-account replies",()=>{
    const a={user_id:"A"},b={user_id:"B"};expect(replyMentionTarget(b,a)).toBe(a);expect(replyMentionTarget(a,a)).toBeUndefined();expect(replyMentionTarget(b,undefined)).toBeUndefined();
  });
});
describe("comment relative time",()=>{
 const now=Date.parse("2026-12-02T14:00:00Z");
 it("shows just now, minutes, hours and yesterday",()=>{
  expect(commentRelativeTime("2026-12-02T13:59:40Z","vi",now)).toBe("Vừa xong");
  expect(commentRelativeTime("2026-12-02T13:55:00Z","vi",now)).toBe("5 phút");
  expect(commentRelativeTime("2026-12-02T12:00:00Z","vi",now)).toBe("2 giờ");
  expect(commentRelativeTime("2026-12-01T12:00:00Z","vi",now)).toBe("Hôm qua");
 });
 it("uses dates only after seven days",()=>{
  expect(commentRelativeTime("2026-11-25T14:00:00Z","vi",now)).toBe("7 ngày");
  expect(commentRelativeTime("2026-11-24T14:00:00Z","vi",now)).toBe("24/11/2026");
 });
});