import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Moment } from "@/lib/mekong/queries";
const mocks=vi.hoisted(()=>({cache:vi.fn(async()=>{throw new Error("Public content unavailable for translation");}),translate:vi.fn()}));
vi.mock("@tanstack/react-start",()=>({useServerFn:(f:unknown)=>f}));
vi.mock("@/lib/mekong/translation.functions",()=>({getCachedContentTranslation:mocks.cache,translatePublicContent:mocks.translate}));
vi.mock("@/components/mekong/context",()=>({useMekong:()=>({language:"vi",preferredLanguage:"vi",autoTranslate:true,user:{id:"reader"}})}));
vi.mock("@/components/mekong/use-ui-copy",()=>({useUiCopy:()=>({u_d729583811:"Sign in"})}));
vi.mock("@/components/mekong/identity-badge",()=>({MemberIdentity:({name}:{name:string})=><span>{name}</span>,UserIdentityCorner:()=>null}));
vi.mock("@/components/mekong/author-link",()=>({AuthorLink:({children}:{children:React.ReactNode})=><span>{children}</span>}));
vi.mock("@/components/mekong/emoji-picker",()=>({EmojiPicker:()=>null}));
import { CommentThreads } from "@/components/mekong/comment-threads";
const row=(id:string,parent_id:string|null):Moment["comments"][number]=>({id,parent_id,user_id:id,body:`Nội dung ${id}`,created_at:`2026-12-02T12:00:0${id==="root"?0:Number(id.slice(-1))}Z`,metric_eligible:false,status:"published",comment_reactions:[],profiles:{username:id,handle:id,avatar_path:null}});
beforeEach(()=>vi.clearAllMocks());
function mount(){
 const onReply=vi.fn(),onReact=vi.fn(),onReport=vi.fn();
 const comments=[row("root",null),row("reply1","root"),row("reply2","root"),row("deep3","reply1"),row("reply4","root")];
 render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><CommentThreads comments={comments} order="oldest" postAuthor="root" canReply pendingReaction={false} avatarOf={()=>null} frameOf={()=>null} onReply={onReply} onReact={onReact} onReport={onReport}/></QueryClientProvider>);
 return {comments,onReply,onReact,onReport};
}
describe("comment actions preserve existing targets",()=>{
 it("keeps auto translation idle until explicitly requested",async()=>{
  mount();await new Promise(resolve=>setTimeout(resolve,50));expect(mocks.cache).not.toHaveBeenCalled();
  const translate=screen.getAllByRole("button",{name:/^Dịch$/})[0];if(!translate)throw new Error("Translate action missing");fireEvent.click(translate);
  await waitFor(()=>expect(mocks.cache).toHaveBeenCalledTimes(1));await screen.findByRole("status");expect(mocks.translate).not.toHaveBeenCalled();
 });
 it("expands older replies without changing their actual parent target",async()=>{
  const f=mount();fireEvent.click(screen.getByRole("button",{name:"Xem thêm 1 phản hồi"}));
  const comment=document.getElementById("comment-reply1");if(!comment)throw new Error("Expanded reply missing");
  fireEvent.click(within(comment).getByRole("button",{name:"Trả lời"}));expect(f.onReply).toHaveBeenCalledWith(f.comments[1]);
 });
 it("likes use the original comment id and Unicode reaction",()=>{
  const f=mount();const comment=document.getElementById("comment-root");if(!comment)throw new Error("Root missing");
  fireEvent.click(within(comment).getByRole("button",{name:"Thích bình luận"}));expect(f.onReact).toHaveBeenCalledWith("root","❤️");
 });
 it("renders exactly one current-name mention from parent identity, not raw legacy text",()=>{
  mount();const comment=document.getElementById("comment-reply2");if(!comment)throw new Error("Reply missing");
  expect(within(comment).getAllByText("root")).toHaveLength(1);
 });
});