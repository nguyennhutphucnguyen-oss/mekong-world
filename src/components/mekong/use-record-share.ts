import { useServerFn } from "@tanstack/react-start";
import { recordShare } from "@/lib/mekong/notifications.functions";
import { useMekong } from "./context";

/** Tells the server a signed-in member shared a post or profile; the server decides whether to notify the owner. */
export function useRecordShare() {
  const { user } = useMekong(), fn = useServerFn(recordShare);
  return (target: { post_id: string } | { profile_id: string }) => { if (user) void fn({ data: target }).catch(() => undefined); };
}
