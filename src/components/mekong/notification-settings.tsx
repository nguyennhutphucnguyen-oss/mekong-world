import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { getNotificationPreferences, setNotificationPreferences } from "@/lib/mekong/notifications.functions";
import { NOTIFICATION_SETTINGS, type NotificationType } from "@/lib/mekong/notifications";
import { useMekong } from "./context";

/** One switch per notification type; off means the server stops creating that notice. */
export function NotificationSettings() {
  const { user, language } = useMekong(), en = language === "en", qc = useQueryClient();
  const get = useServerFn(getNotificationPreferences), set = useServerFn(setNotificationPreferences), key = ["private", "notification-prefs", user?.id];
  const q = useQuery({ queryKey: key, queryFn: () => get(), enabled: !!user });
  const save = useMutation({ mutationFn: (muted: NotificationType[]) => set({ data: { muted } }), onMutate: m => qc.setQueryData(key, m), onError: () => { toast.error(en ? "Could not save" : "Chưa lưu được"); void qc.invalidateQueries({ queryKey: key }); } });
  const muted = (q.data ?? []) as NotificationType[];
  return <div className="settings-group"><ul>{NOTIFICATION_SETTINGS.map(s => { const on = !s.types.every(t => muted.includes(t)), id = `notif-${s.types[0]}`;
    return <li key={id} className="settings-row"><label htmlFor={id} className="min-w-0 flex-1 text-base">{en ? s.en : s.vi}</label>
      <Switch id={id} checked={on} disabled={q.isPending} onCheckedChange={v => save.mutate(v ? muted.filter(t => !s.types.includes(t)) : [...new Set([...muted, ...s.types])])} /></li>; })}</ul>
    <p className="mt-3 px-1 text-[13px] text-muted-foreground">{en ? "In-app only. No email or push messages are sent." : "Chỉ trong ứng dụng. Không gửi email hay thông báo đẩy."}</p></div>;
}
