import { describe, it, expect } from "vitest";
import { beautyPhotoIdentity, publicGeography, captureEvidenceSchema } from "@/lib/mekong/moment-distribution";
const photo = { media_type: "image", media_path: "owner/photo.jpg", is_gallery: false, is_flow: false, is_feedback: false, photo_provenance: { source: "original", rights_confirmed: true } };
describe("Automatic original moment distribution", () => {
  it("includes legacy personal and World photos in Beauty without changing channel flags", () => expect(beautyPhotoIdentity(photo)).toBe(true));
  it("excludes videos from Beauty", () => expect(beautyPhotoIdentity({ ...photo, media_type: "video" })).toBe(false));
  it("never remixes direct Flow uploads", () => expect(beautyPhotoIdentity({ ...photo, is_flow: true })).toBe(false));
  it("preserves Feedback separation", () => expect(beautyPhotoIdentity({ ...photo, is_feedback: true })).toBe(false));
  it("does not infer informed rights from absent provenance", () => expect(beautyPhotoIdentity({ ...photo, photo_provenance: {} })).toBe(false));
  it("categorizes a public Vietnam photo in Asia and its stated locality", () => expect(publicGeography("VN", "Sa Dec", "public")).toEqual({ continent: "Asia", country: "VN", locality: "Sa Dec" }));
  it("keeps Mystery geography out of public classification", () => expect(publicGeography("VN", "Sa Dec", "mystery")).toEqual({ continent: null, country: null, locality: "" }));
  it("does not invent a country for unknown photos", () => expect(publicGeography(null, "", "public")).toEqual({ continent: null, country: null, locality: "" }));
  it("requires real bounded server-extracted coordinates", () => { expect(captureEvidenceSchema.safeParse(null).success).toBe(false); expect(captureEvidenceSchema.safeParse({ latitude: 91, longitude: 105 }).success).toBe(false); expect(captureEvidenceSchema.parse({ latitude: 10.3, longitude: 105.75 })).toEqual({ latitude: 10.3, longitude: 105.75 }); });
});