export function clampPostAspect(width: number, height: number) {
  return height > 0 && width > 0 ? Math.max(4 / 5, Math.min(1.91, width / height)) : 1;
}