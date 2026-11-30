import {describe, it, expect} from "vitest";
import {canonicalEntities, currentStatement, eligibleKnowledgeImage, wikiLanguage} from "@/lib/mekong/knowledge-quality";
import {COUNTRY_CODES} from "@/lib/mekong/countries";
import {LANGUAGE_CODES} from "@/lib/mekong/languages";
describe("Global Knowledge evidence rules", () => {
 it("accepts portrait JPEG documentary images without weakening hero rules", () => { const p={mime:"image/jpeg",width:800,height:1200,license:"CC BY-SA 4.0"}; expect(eligibleKnowledgeImage(p)).toBe(true); expect(eligibleKnowledgeImage(p,true)).toBe(false); });
 it("accepts licensed PNG and WebP documentary images",()=>{for(const mime of ["image/png","image/webp"]) expect(eligibleKnowledgeImage({mime,width:640,height:480,license:"CC0"})).toBe(true);});
 it("rejects unlicensed and noncommercial images",()=>{for(const license of ["","CC BY-NC 4.0","CC BY-ND 4.0"]) expect(eligibleKnowledgeImage({mime:"image/jpeg",width:1200,height:800,license})).toBe(false);});
 it("deduplicates UNESCO and reference records by canonical entity ID",()=>{expect(canonicalEntities([{id:"wd:Q9395907",name:"first"},{id:"Q9395907",name:"second"}])).toEqual([{id:"Q9395907",name:"second"}]);});
 it("excludes ended and deprecated currency statements",()=>{expect(currentStatement({qualifiers:{P582:[{datavalue:{value:{time:"+1995-01-01T00:00:00Z"}}}]}},"2026-11-30T00:00:00Z")).toBe(false); expect(currentStatement({rank:"deprecated"},"2026-11-30T00:00:00Z")).toBe(false); expect(currentStatement({rank:"normal"},"2026-11-30T00:00:00Z")).toBe(true);});
 it("covers all 249 territories and all 30 authored language identifiers",()=>{expect(new Set(COUNTRY_CODES).size).toBe(249);expect(new Set(LANGUAGE_CODES).size).toBe(30);expect(wikiLanguage("fil")).toBe("tl");expect(wikiLanguage("zh-Hant")).toBe("zh");});
});
