import { describe,it,expect } from "vitest";
import { conversationSchema,contentTranslationSchema,LANGUAGES,resolveLanguage,languageDirection,protectLiterals,restoreLiterals } from "@/lib/mekong/languages";
import { TRAVEL_PHRASES,PHRASE_LANGUAGES } from "@/lib/mekong/travel-phrases";
describe("translation rules",()=>{
 it("requires explicit consent for private text",()=>{expect(()=>conversationSchema.parse({text:"Hello",source:"en",target:"vi",consent:false})).toThrow();});
 it("rejects unsupported language claims",()=>{expect(()=>conversationSchema.parse({text:"Hello",source:"en",target:"xx",consent:true})).toThrow();});
 it("bounds private conversation input",()=>{expect(()=>conversationSchema.parse({text:"a".repeat(3001),source:"en",target:"vi",consent:true})).toThrow();});
 it("does not accept arbitrary private text as public cache input",()=>{expect(()=>contentTranslationSchema.parse({kind:"conversation",id:"text",target:"vi"})).toThrow();});
 it("keeps prices dates and phone numbers byte-exact",()=>{const original="Price 125,000 VND. Visit 2026-11-30. Call +84 123 456 789. https://example.org/rules";const p=protectLiterals(original);expect(restoreLiterals(p.text,p.tokens)).toBe(original);expect(p.text).not.toContain("125,000");});
 it("rejects missing numeric safety details",()=>{const p=protectLiterals("Flood risk 50 km away");expect(()=>restoreLiterals("Flood risk",p.tokens)).toThrow();});
 it("rejects duplicated numeric safety details",()=>{const p=protectLiterals("50 km");expect(()=>restoreLiterals(`${p.text} ${p.text}`,p.tokens)).toThrow();});
 it("uses RTL for Arabic and Hebrew",()=>{expect(languageDirection("ar")).toBe("rtl");expect(languageDirection("he")).toBe("rtl");expect(languageDirection("vi")).toBe("ltr");});
 it("resolves browser regions without inventing unsupported languages",()=>{expect(resolveLanguage("fr-CA")).toBe("fr");expect(resolveLanguage("xx-ZZ")).toBe("en");});
 it("does not assert unverified Pi support",()=>{expect(LANGUAGES.filter(l=>l.piVerified)).toHaveLength(0);});
 it("provides offline phrases for all five requested situations",()=>{expect([...new Set(TRAVEL_PHRASES.map(p=>p.category))].sort()).toEqual(["accommodation","directions","emergencies","food","shopping"]);expect(PHRASE_LANGUAGES).toEqual(["en","vi","fr","es","ar","ja","zh"]);});
});
