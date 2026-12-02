import {describe,it,expect} from "vitest";
import {containsExternalLink,EXTERNAL_LINK_MESSAGE} from "@/lib/mekong/external-links";
describe("community external link ban",()=>{
 it.each(["http://example.com","https://example.net","www.example.io","example.xyz","t.me/member","bit.ly/hello","example[.]com","example\u200b.com","example.com.vn"])("rejects %s",text=>expect(containsExternalLink(text)).toBe(true));
 it.each(["Chào bạn!","24 từ khoá ví Pi","Giá 24.000 đồng","Cairo, Ai Cập","Hello. This is my photo."])("allows plain text %s",text=>expect(containsExternalLink(text)).toBe(false));
 it("uses the exact owner rejection notice",()=>expect(EXTERNAL_LINK_MESSAGE).toBe("Mekong World không cho phép gắn link bên ngoài để bảo vệ cộng đồng."));
});