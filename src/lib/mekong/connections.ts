import { z } from "zod";
export const CONNECTION_PAGE_SIZE = 20;
export function nextFollowCount(count: number, wasFollowing: boolean) { return Math.max(0, count + (wasFollowing ? -1 : 1)); }
export const connectionsSchema = z.object({ userId: z.uuid(), tab: z.enum(["followers", "following"]), offset: z.number().int().min(0).max(100000).default(0) }).strict();
export function canViewConnections(isPrivate: boolean, ownerId: string, viewerId: string | null) {
  return !isPrivate || ownerId === viewerId;
}
export function connectionPage<T>(rows: T[]) {
  return { people: rows.slice(0, CONNECTION_PAGE_SIZE), hasMore: rows.length > CONNECTION_PAGE_SIZE };
}
