import { describe, expect, it } from "vitest";
import { sharePostSchema } from "@/lib/mekong/share";
import { simpleMomentSchema } from "@/lib/mekong/simple-moment";
import { gallerySchema } from "@/lib/mekong/gallery-validation";
import { flowPostSchema } from "@/lib/mekong/flow";
import { forumSchema } from "@/lib/mekong/forum-validation";
import { feedbackSchema } from "@/lib/mekong/feedback-validation";

const provenance = { source: "original", rights_confirmed: true, credit: "", source_url: "", license: "", province: "", locality: "" };
const common = { id: null, revision: 0, body: "Privacy validation", language: "vi" };
const media = { ...common, path: "owner/photo.jpg", type: "image", provenance };
const cases = [
  { name: "share", schema: sharePostSchema, value: common },
  { name: "moment", schema: simpleMomentSchema, value: media },
  { name: "gallery", schema: gallerySchema, value: { ...media, latitude: null, longitude: null, gps_consent: false } },
  { name: "Flow", schema: flowPostSchema, value: { ...media, interests: [], season_months: [], captured_on: null, latitude: null, longitude: null, gps_consent: false, music: { track_id: null, start: 0, end: 15, volume: .5, muted: true } } },
  { name: "forum", schema: forumSchema, value: { ...common, country: "VN", provenance, media: [] } },
  { name: "Feedback", schema: feedbackSchema, value: { ...common, is_draft: true, place_id: null, rating: null, attachments: [] } },
];
describe("shared composer privacy contract", () => {
  for (const entry of cases) {
    it(`${entry.name} creates public or private posts, never followers-only`, () => {
      expect(entry.schema.safeParse({ ...entry.value, audience: "public" }).success).toBe(true);
      expect(entry.schema.safeParse({ ...entry.value, audience: "only_me" }).success).toBe(true);
      expect(entry.schema.safeParse({ ...entry.value, audience: "followers" }).success).toBe(false);
    });
    it(`${entry.name} retains the existing followers audience when editing`, () => {
      const parsed = entry.schema.safeParse({ ...entry.value, id: "123e4567-e89b-42d3-a456-426614174000", audience: "followers" });
      expect(parsed.success).toBe(true);
      if (parsed.success) expect(parsed.data.audience).toBe("followers");
    });
  }
});