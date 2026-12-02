export function pageScrollDismisses(start: { x: number; y: number }, current: { x: number; y: number }) {
  return Math.abs(current.x - start.x) > 10 || Math.abs(current.y - start.y) > 10;
}