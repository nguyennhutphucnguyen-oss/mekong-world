import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { countUnreadNotifications } from "@/lib/mekong/notifications.functions";
import { useForegroundActivity } from "./use-screen-activity";
import { removeIdleChannel } from "./realtime-lifecycle";

/** Sole app-wide social notification channel; no periodic fallback when idle. */
export function useBackgroundNotifications(userId: string | undefined) {
  const active = useForegroundActivity(), client = useQueryClient();
  const count = useServerFn(countUnreadNotifications);
  useQuery({ queryKey: ["private", "notifications-unread", userId], queryFn: () => count(),
    enabled: Boolean(userId) && active, staleTime: 30000, refetchOnWindowFocus: false, retry: false });
  useEffect(() => {
    if (!userId || !active) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let live = true;
    const refresh = () => {
      if (!live || timer) return;
      timer = setTimeout(() => {
        timer = undefined;
        if (!live) return;
        void client.invalidateQueries({ queryKey: ["private", "notifications-unread", userId] });
        void client.invalidateQueries({ queryKey: ["private", "notifications", userId] });
      }, 200);
    };
    const channel = supabase.channel(`notifications-${userId}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, refresh)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, refresh)
      .subscribe(status => { if (status === "SUBSCRIBED") refresh(); });
    return () => { live = false; clearTimeout(timer); void removeIdleChannel(channel); };
  }, [userId, active, client]);
}