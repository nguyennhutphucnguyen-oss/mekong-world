export function clampPostAspect(width: number, height: number) {
  return height > 0 && width > 0 ? Math.max(4 / 5, Math.min(1.91, width / height)) : 1;
}
const knownRatios = new Map<string, number>();
export function rememberPostAspect(key: string, ratio: number) { if (knownRatios.size > 200) knownRatios.clear(); knownRatios.set(key, ratio); }
export function knownPostAspect(key: string, attachments?: unknown) {
  const first = Array.isArray(attachments) ? attachments[0] : null;
  if (first && typeof first === "object" && typeof first.width === "number" && typeof first.height === "number") return clampPostAspect(first.width, first.height);
  return knownRatios.get(key) ?? 1;
}