/** Account-level content permissions for members who never saved a choice. Flow features and Flow music start OFF. */
export const DEFAULT_REUSE = { allow_flow: false, allow_music: false, allow_cover: true, allow_download: true } as const;
export type ReusePreferences = { allow_flow: boolean; allow_music: boolean; allow_cover: boolean; allow_download: boolean };
export function reusePreferences(row: Partial<ReusePreferences> | null | undefined): ReusePreferences {
  return { ...DEFAULT_REUSE, ...(row ?? {}) };
}
