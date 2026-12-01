import {describe,expect,it} from "vitest";
import {notificationPostAllowed} from "@/lib/mekong/notification-target";
const p={user_id:"author",status:"published",is_draft:false,media_visibility:"public",audience:"public"};
describe("notification target privacy",()=>{
  it("opens public posts for unblocked recipients",()=>expect(notificationPostAllowed(p,"viewer",false,false)).toBe(true));
  it("opens follower-only posts only to followers",()=>{expect(notificationPostAllowed({...p,audience:"followers"},"viewer",true,false)).toBe(true);expect(notificationPostAllowed({...p,audience:"followers"},"viewer",false,false)).toBe(false);});
  it("does not expose private posts to other recipients",()=>expect(notificationPostAllowed({...p,audience:"only_me"},"viewer",true,false)).toBe(false));
  it("keeps pending and draft posts unavailable to other recipients",()=>{expect(notificationPostAllowed({...p,status:"pending"},"viewer",true,false)).toBe(false);expect(notificationPostAllowed({...p,is_draft:true},"viewer",true,false)).toBe(false);});
  it("blocks target access even for public posts",()=>expect(notificationPostAllowed(p,"viewer",true,true)).toBe(false));
  it("lets authors open their moderation results privately",()=>expect(notificationPostAllowed({...p,status:"pending"},"author",false,false)).toBe(true));
});