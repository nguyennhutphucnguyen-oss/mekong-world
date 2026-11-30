import { z } from "zod";
export const VIDEO_POLICY_VERSION="video-v1";
export const MAX_VIDEO_BYTES=10*1024*1024;
export const MAX_VIDEO_SECONDS=30;
export const videoAssessmentSchema=z.object({safety:z.enum(["approve","reject","review"]),authenticity:z.enum(["likely_real","generated","deceptive","uncertain"]),visual_checked:z.boolean(),audio_checked:z.boolean(),speech_checked:z.boolean(),embedded_text_checked:z.boolean(),reason:z.string().trim().min(1).max(500)});
export type VideoAssessment=z.infer<typeof videoAssessmentSchema>;
export function videoOutcome(value:VideoAssessment,hasAudio:boolean):"approve"|"reject"|"review"{
 if(value.safety==="reject"||value.authenticity==="generated"||value.authenticity==="deceptive")return "reject";
 if(value.safety!=="approve"||value.authenticity!=="likely_real"||!value.visual_checked||!value.embedded_text_checked||(hasAudio&&(!value.audio_checked||!value.speech_checked)))return "review";
 return "approve";
}
