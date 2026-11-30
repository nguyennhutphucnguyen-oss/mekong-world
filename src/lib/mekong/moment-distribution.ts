import { z } from "zod";
import { continentOf } from "./continents";

// Identity is not publication: feeds separately require current approved media evidence.
export function beautyPhotoIdentity(p: { media_type: string | null; media_path: string | null; is_feedback: boolean; is_flow: boolean; is_gallery: boolean; photo_provenance: unknown }) {
  const provenance = p.photo_provenance;
  return p.media_type === "image" && !!p.media_path && !p.is_feedback && !p.is_flow && (p.is_gallery || (!!provenance && typeof provenance === "object" && "rights_confirmed" in provenance && provenance.rights_confirmed === true));
}
export const captureEvidenceSchema = z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) });
export function publicGeography(country: string | null, locality: string, visibility: string) {
  const continent = country ? continentOf(country) : null;
  return visibility === "public" && continent ? { continent, country, locality } : { continent: null, country: null, locality: "" };
}