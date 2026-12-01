import { siteOrigin } from "@/lib/mekong/site-url";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, Lock, Globe, EyeOff, ShieldCheck, Repeat2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getPublicDownload, getMemberDownload, setMyMediaControls } from "@/lib/mekong/media.functions";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
import type { Moment } from "@/lib/mekong/queries";
import { useMekong } from "./context";

export function MediaControls({ moment }: { moment: Moment }) {
  const { user, language } = useMekong(), en = language === "en", client = useQueryClient();
  const [open, setOpen] = useState(false), save = useServerFn(setMyMediaControls), publicDownload = useServerFn(getPublicDownload), memberDownload = useServerFn(getMemberDownload);
  const download = user ? memberDownload : publicDownload;
  const owner = user?.id === moment.user_id;
  const allowed = useQuery({ queryKey: ["media-download", user?.id, moment.id, moment.allow_download, moment.media_visibility], enabled: !owner && moment.allow_download && !!moment.media_path && moment.status === "published", retry:false, queryFn: async () => { try { return !!(await download({data:{postId:moment.id,index:0}})).url; } catch { return false; } } });
  const mutation = useMutation({ mutationFn: (data: { visibility: "public" | "private" | "withdrawn"; allowDownload: boolean }) => save({ data: { postId: moment.id, ...data } }), onSuccess: () => { refreshMomentQueries(client); setOpen(false); }, onError: e => toast.error(e.message) });
  const transfer = useMutation({ mutationFn: async () => {
    const count = Array.isArray(moment.attachments) && moment.attachments.length ? moment.attachments.length : 1;
    for (let index = 0; index < count; index++) {
      const info = await download({ data: { postId: moment.id, index } });
      if (!info.url) throw new Error("Download unavailable");
      const response = await fetch(info.url); if (!response.ok) throw new Error("Download unavailable");
      const blob = await response.blob();
      const source = info.source || `${siteOrigin()}/community?moment=${moment.id}`;
      const credit = `${info.author}\nOriginal: ${source}\nLicense / permission: ${info.license}\nMEKONG WORLD original: ${moment.id}\nReposts and duplicates earn no posting Points.`;
      for (const [data, filename] of [[blob, `mekong-${moment.id}-${index + 1}.${info.type === "video" ? "mp4" : blob.type.includes("png") ? "png" : "jpg"}`], [new Blob([credit], { type: "text/plain" }), `mekong-${moment.id}-${index + 1}-credit.txt`]] as const) {
        const url = URL.createObjectURL(data), a = document.createElement("a"); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    }
  }, onError: e => toast.error(e.message) });
  if (!moment.media_path) return null;
  if (!owner) return allowed.data ? <><Button variant="ghost" size="icon" title={en ? "Download with attribution" : "Tải kèm ghi nguồn"} aria-label={en ? "Download with attribution" : "Tải kèm ghi nguồn"} disabled={transfer.isPending} onClick={() => transfer.mutate()}><Download /></Button>{user && <Button asChild variant="ghost" size="icon"><Link to="/create" search={{repost:moment.id}} title={en?"Repost with attribution":"Đăng lại kèm nguồn"} aria-label={en?"Repost with attribution":"Đăng lại kèm nguồn"}><Repeat2/></Link></Button>}</> : null;
  const visibility = moment.media_visibility === "private" || moment.media_visibility === "withdrawn" ? moment.media_visibility : "public";
  return <><Button variant="ghost" size="icon" title={en ? "Media permissions" : "Quyền ảnh và video"} aria-label={en ? "Media permissions" : "Quyền ảnh và video"} onClick={() => setOpen(true)}><ShieldCheck /></Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>{en ? "Media permissions" : "Quyền ảnh và video"}</DialogTitle></DialogHeader>
      <div className="grid gap-3">{([['public', Globe, en ? 'Public' : 'Công khai'], ['private', Lock, en ? 'Private' : 'Riêng tư'], ['withdrawn', EyeOff, en ? 'Withdraw from public feeds' : 'Rút khỏi bảng tin công khai']] as const).map(([value, Icon, label]) => <Button key={value} variant={visibility === value ? "secondary" : "outline"} disabled={mutation.isPending} onClick={() => mutation.mutate({ visibility: value, allowDownload: moment.allow_download })}><Icon />{label}</Button>)}
      <label className="flex gap-3 items-center"><Switch checked={moment.allow_download} disabled={mutation.isPending} onCheckedChange={value => mutation.mutate({ visibility, allowDownload: value })} />{en ? "Allow attributed downloads and lawful reposts" : "Cho phép tải và đăng lại hợp pháp kèm nguồn"}</label>
      <p className="text-sm text-muted-foreground">{en ? "Existing downloaded copies cannot be recalled. Issued links expire within five minutes. Account opt-outs take priority." : "Không thể thu hồi bản đã tải. Liên kết đã cấp hết hạn trong năm phút. Quyền tắt ở tài khoản được ưu tiên."}</p></div>
    </DialogContent></Dialog></>;
}