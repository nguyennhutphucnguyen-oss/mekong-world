import { pushRecent, RECENT_KEY, type RecentItem } from "./auto-translate";

// Loaded only after a real translation succeeds, never to populate a hidden panel.
export function recordRecent(item: RecentItem) {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    const current = Array.isArray(stored) ? stored as RecentItem[] : [];
    localStorage.setItem(RECENT_KEY, JSON.stringify(pushRecent(current, item)));
  } catch { /* Keep existing history untouched when storage is unavailable. */ }
}