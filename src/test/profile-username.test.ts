import {describe,it,expect} from "vitest";
import {profileHandlePatch,initialDisplayName} from "@/lib/mekong/profile-username";
import {refreshForAuthEvent} from "@/lib/mekong/auth-transitions";
describe("verified Pi public username rules",()=>{
 const linked={handle:"explorer_old",public_handle:"OfficialPioneer",pi_username:"OfficialPioneer"};
 it("blocks a client-supplied replacement for a Pi username",()=>expect(()=>profileHandlePatch(linked,"someone_else")).toThrow("PI_USERNAME_READ_ONLY"));
 it("keeps the exact verified Pi username when changing only display details",()=>expect(profileHandlePatch(linked,undefined)).toEqual({}));
 it("does not write the legacy handle even for an unchanged Pi name",()=>expect(profileHandlePatch(linked,"OfficialPioneer")).toEqual({}));
 it("keeps unlinked test account handles editable",()=>expect(profileHandlePatch({handle:"test_customer_2",public_handle:"test_customer_2",pi_username:null},"test_customer_2")).toEqual({handle:"test_customer_2"}));
 it("suggests the verified name only for an empty/default display name",()=>{expect(initialDisplayName("","OfficialPioneer")).toBe("OfficialPioneer");expect(initialDisplayName("Explorer","OfficialPioneer")).toBe("OfficialPioneer");});
 it("never replaces a member's chosen display name",()=>expect(initialDisplayName("Tên khách đã chọn","OfficialPioneer")).toBe("Tên khách đã chọn"));
});
describe("bounded auth invalidation",()=>{
 it("does not refetch during initial session hydration",()=>expect(refreshForAuthEvent("INITIAL_SESSION",null,"user-a")).toBe(false));
 it("does not refetch for repeated signed-in events or token refresh",()=>{expect(refreshForAuthEvent("SIGNED_IN","user-a","user-a")).toBe(false);expect(refreshForAuthEvent("TOKEN_REFRESHED","user-a","user-a")).toBe(false);});
 it("refreshes when identity changes or user details change",()=>{expect(refreshForAuthEvent("SIGNED_IN","user-a","user-b")).toBe(true);expect(refreshForAuthEvent("USER_UPDATED","user-a","user-a")).toBe(true);});
});