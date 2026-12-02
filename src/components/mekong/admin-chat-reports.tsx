import { MemberIdentity } from "./identity-badge";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Check, Lock, RotateCcw, Trash2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { deleteCountryChat, getChatReports, moderateChatAccount, reviewChatReport } from "@/lib/mekong/country-chat.functions";
import { useMekong } from "./context";
export function AdminChatReports() {
  const { language, user } = useMekong(), en = language === "en", [page, setPage] = useState(0), client = useQueryClient();
  const get = useServerFn(getChatReports), remove = useServerFn(deleteCountryChat), review = useServerFn(reviewChatReport), moderate = useServerFn(moderateChatAccount);
  const q = useQuery({ queryKey: ["private", "chat-reports", page], queryFn: () => get({ data: page }) });
  const refresh = () => { void client.invalidateQueries({ queryKey: ["private", "chat-reports"] }); void client.invalidateQueries({ queryKey: ["country-chat"] }); };
  const hide = useMutation({ mutationFn: (id: string) => remove({ data: id }), onSuccess: refresh, onError: e => toast.error(e.message) });
  const resolve = useMutation({ mutationFn: (data: { id: string; restore: boolean }) => review({ data }), onSuccess: refresh, onError: e => toast.error(e.message) });
  const mute = useMutation({ mutationFn: (data: { id: string; minutes: number; locked: boolean }) => moderate({ data: { ...data, reason: "Owner reviewed a chat report" } }), onSuccess: refresh, onError: e => toast.error(e.message) });
  return <section className="mt-8 border-t border-border pt-6"><h2 className="section-title">{en ? "Chat reports" : "Báo cáo trò chuyện"}</h2>{q.isPending ? <p role="status">{en ? "Loading…" : "Đang tải…"}</p> : q.isError ? <Button variant="outline" onClick={() => void q.refetch()}>{en ? "Retry" : "Thử lại"}</Button> : !q.data?.rows.length ? <p className="muted-note my-4">{en ? "No open chat reports." : "Chưa có báo cáo trò chuyện cần xử lý."}</p> : q.data.rows.map(r => {
    const message = r.country_chat_messages;
    return <article key={r.id} className="admin-row"><div className="min-w-0"><MemberIdentity name={message?.profiles?.username} userId={message?.user_id}/><p className="break-words">{message?.body}</p><p className="muted-note">{r.report_account ? en ? "Account report" : "Báo cáo tài khoản" : en ? "Message report" : "Báo cáo tin nhắn"} · {r.reason}</p></div><div className="flex flex-wrap gap-1">
      {message && <><Button size="icon" variant="ghost" aria-label={en ? "Delete message" : "Xoá tin nhắn"} title={en ? "Delete message" : "Xoá tin nhắn"} onClick={() => hide.mutate(message.id)}><Trash2 size={18}/></Button><DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" disabled={message.user_id === user?.id} aria-label={en ? "Mute chat" : "Tắt quyền chat"} title={en ? "Mute chat" : "Tắt quyền chat"}><VolumeX size={18}/></Button></DropdownMenuTrigger><DropdownMenuContent>{[60, 1440, 10080].map(minutes => <DropdownMenuItem key={minutes} onSelect={() => mute.mutate({ id: message.user_id, minutes, locked: false })}>{minutes === 60 ? en ? "1 hour" : "1 giờ" : minutes === 1440 ? en ? "24 hours" : "24 giờ" : en ? "7 days" : "7 ngày"}</DropdownMenuItem>)}<DropdownMenuItem onSelect={() => mute.mutate({ id: message.user_id, minutes: 0, locked: true })}><Lock size={16}/>{en ? "Lock chat" : "Khoá chat"}</DropdownMenuItem><DropdownMenuItem onSelect={() => mute.mutate({ id: message.user_id, minutes: 0, locked: false })}>{en ? "Unmute" : "Mở lại chat"}</DropdownMenuItem></DropdownMenuContent></DropdownMenu></>}
      <Button size="icon" variant="ghost" aria-label={en ? "Restore and resolve" : "Khôi phục và xử lý"} title={en ? "Restore and resolve" : "Khôi phục và xử lý"} onClick={() => resolve.mutate({ id: r.id, restore: true })}><RotateCcw size={18}/></Button><Button size="icon" variant="ghost" aria-label={en ? "Resolve" : "Đã xử lý"} title={en ? "Resolve" : "Đã xử lý"} onClick={() => resolve.mutate({ id: r.id, restore: false })}><Check size={18}/></Button>
    </div></article>;
  })}<nav className="flex items-center gap-3 mt-4"><Button size="icon" variant="outline" disabled={!page} aria-label={en ? "Previous" : "Trang trước"} onClick={() => setPage(p => p - 1)}><ArrowLeft size={18}/></Button><span>{page + 1}</span><Button size="icon" variant="outline" disabled={(page + 1) * 20 >= (q.data?.total ?? 0)} aria-label={en ? "Next" : "Trang sau"} onClick={() => setPage(p => p + 1)}><ArrowRight size={18}/></Button></nav></section>;
}