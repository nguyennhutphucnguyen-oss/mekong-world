import { describe,it,expect } from "vitest";
import { LANGUAGE_CODES,resolveLanguage,languageDirection } from "@/lib/mekong/languages";
import { COVER_ROTATION_MS,nextCoverIndex } from "@/lib/mekong/cover-rotation";
import { admissionDecision,validUploadPath } from "@/lib/mekong/upload-budget";
import { stripJpegMetadata,stripWebpMetadata } from "@/lib/mekong/media-privacy";
describe("Task 17B rules",()=>{
 it("contains exactly the agreed thirty languages",()=>expect(LANGUAGE_CODES).toEqual(["en","vi","zh-Hans","zh-Hant","ko","ja","th","id","ms","fil","km","lo","my","hi","bn","ur","ta","te","ar","tr","fa","he","fr","es","pt","de","it","ru","ha","sw"]));
 it("distinguishes Chinese scripts",()=>{expect(resolveLanguage("zh-TW")).toBe("zh-Hant");expect(resolveLanguage("zh-CN")).toBe("zh-Hans");});
 it("supports Urdu and Persian RTL",()=>{expect(languageDirection("ur")).toBe("rtl");expect(languageDirection("fa")).toBe("rtl");});
 it("rotates a different cover after thirty minutes",()=>{expect(COVER_ROTATION_MS).toBe(1800000);expect(nextCoverIndex(0,3)).toBe(1);expect(nextCoverIndex(2,3)).toBe(0);});
 it("does not invent cover variety",()=>expect(nextCoverIndex(0,1)).toBe(0));
 it("bounds one thousand distinct simulated uploads without AI",()=>{let admitted=0;for(let i=0;i<1000;i++){if(admissionDecision({active:0,bytes:admitted*1024,processing:admitted},1024)==="admit")admitted++;}expect(admitted).toBe(120);});
 it("gives established contributors four times the processing allowance",()=>{expect(admissionDecision({active:0,bytes:0,processing:479},1024,4)).toBe("admit");expect(admissionDecision({active:0,bytes:0,processing:480},1024,4)).toBe("budget_review");});
 it("allows no more than two concurrent member uploads",()=>expect(admissionDecision({active:2,bytes:0,processing:0},1024)).toBe("busy"));
 it("rejects foreign and traversal upload paths",()=>{expect(validUploadPath("a/photo.jpg","b")).toBe(false);expect(validUploadPath("a/../b.jpg","a")).toBe(false);expect(validUploadPath("a/%2e.jpg","a")).toBe(false);expect(validUploadPath("a/photo.jpg","a")).toBe(true);});
 it("removes JPEG location metadata without changing scan bytes",()=>{const data=new Uint8Array([255,216,255,225,0,4,71,80,255,218,1,2]);expect([...stripJpegMetadata(data)]).toEqual([255,216,255,218,1,2]);});
 it("rejects malformed WebP before storage",()=>expect(()=>stripWebpMetadata(new Uint8Array([1,2,3]))).toThrow());
});