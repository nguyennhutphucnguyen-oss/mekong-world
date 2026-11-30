export const UPLOAD_BUCKETS = ["community-media", "profile-media", "place-media", "flow-music"] as const;
export type UploadBucket = typeof UPLOAD_BUCKETS[number];
export const UPLOAD_DEFAULTS = { concurrent: 2, dailyBytes: 256 * 1024 * 1024, dailyProcessing: 120, globalConcurrent: 8 } as const;
export function validUploadPath(path: string, owner: string) {
  return path.startsWith(`${owner}/`) && path.split("/").length === 2 && !/[\\%\s]/.test(path) && !path.includes("..");
}
export function admissionDecision(usage: { active: number; bytes: number; processing: number }, proposedBytes: number, multiplier = 1) {
  if (usage.active >= UPLOAD_DEFAULTS.concurrent) return "busy";
  if (usage.bytes + proposedBytes > UPLOAD_DEFAULTS.dailyBytes * multiplier || usage.processing >= UPLOAD_DEFAULTS.dailyProcessing * multiplier) return "budget_review";
  return "admit";
}