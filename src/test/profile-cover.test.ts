import {describe,it,expect} from "vitest";
import {COVER_ASPECT,COVER_MAX_BYTES,coverFileError,coverPathAllowed} from "@/lib/mekong/profile-cover";
describe("profile cover rules",()=>{
 it("accepts JPG PNG WebP up to exactly 5 MB",()=>{for(const type of ["image/jpeg","image/png","image/webp"])expect(coverFileError({type,size:5*1024*1024})).toBeNull();});
 it("rejects anything over 5 MB",()=>expect(coverFileError({type:"image/jpeg",size:COVER_MAX_BYTES+1})).toBe("size"));
 it("rejects unsupported formats",()=>expect(coverFileError({type:"image/gif",size:100})).toBe("format"));
 it("keeps crop aspect identical to the displayed cover",()=>expect(COVER_ASPECT).toBe(16/6));
 it("accepts only owner-scoped WebP cover paths",()=>{expect(coverPathAllowed("owner/cover-123.webp","owner")).toBe(true);expect(coverPathAllowed("someone/cover-123.webp","owner")).toBe(false);expect(coverPathAllowed("owner/../cover-123.webp","owner")).toBe(false);expect(coverPathAllowed("owner/avatar-123.webp","owner")).toBe(false);expect(coverPathAllowed("owner/cover-123.jpg","owner")).toBe(false);});
});