import {describe,it,expect} from "vitest";
import {showsPhotoDownload} from "@/lib/mekong/post-photo-download";
const publicPhoto={audience:"public",allow_download:true,media_visibility:"public",status:"published"};
describe("owner photo saving overlay",()=>{
 it("offers saving for published public photos with existing permission",()=>expect(showsPhotoDownload(publicPhoto)).toBe(true));
 it("never offers device saving for private or followers-only photos",()=>{expect(showsPhotoDownload({...publicPhoto,audience:"only_me"})).toBe(false);expect(showsPhotoDownload({...publicPhoto,audience:"followers"})).toBe(false);});
 it("preserves existing denied reuse permissions",()=>expect(showsPhotoDownload({...publicPhoto,allow_download:false})).toBe(false));
 it("does not offer downloads for hidden or unmoderated media",()=>{expect(showsPhotoDownload({...publicPhoto,media_visibility:"private"})).toBe(false);expect(showsPhotoDownload({...publicPhoto,status:"pending"})).toBe(false);});
});