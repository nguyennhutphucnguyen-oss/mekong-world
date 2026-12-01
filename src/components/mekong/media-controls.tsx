import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
 const uiCopy = useUiCopy();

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
      if (!info.url) throw new Error(uiCopy.u_3df4c372d5);
      const response = await fetch(info.url); if (!response.ok) throw new Error(uiCopy.u_3df4c372d5);
      const blob = await response.blob();
      const source = info.source || `${siteOrigin()}/community?moment=${moment.id}`;
      const credit = `${info.author}\nOriginal: ${source}\nLicense / permission: ${info.license}\nMEKONG WORLD original: ${moment.id}\nReposts and duplicates earn no posting Points.`;
      for (const [data, filename] of [[blob, `mekong-${moment.id}-${index + 1}.${info.type === "video" ? "mp4" : blob.type.includes("png") ? "png" : "jpg"}`], [new Blob([credit], { type: "text/plain" }), `mekong-${moment.id}-${index + 1}-credit.txt`]] as const) {
        const url = URL.createObjectURL(data), a = document.createElement("a"); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    }
  }, onError: e => toast.error(e.message) });
  if (!moment.media_path) return null;
  if (!owner) return allowed.data ? <><Button variant="ghost" size="icon" title={en ? uiCopy.u_baf72f0c26 : uiCopy.u_baf72f0c26} aria-label={en ? uiCopy.u_baf72f0c26 : uiCopy.u_baf72f0c26} disabled={transfer.isPending} onClick={() => transfer.mutate()}><Download /></Button>{user && <Button asChild variant="ghost" size="icon"><Link to="/create" search={{repost:moment.id}} title={en?uiCopy.u_8596c350ac:uiCopy.u_8596c350ac} aria-label={en?uiCopy.u_8596c350ac:uiCopy.u_8596c350ac}><Repeat2/></Link></Button>}</> : null;
  const visibility = moment.media_visibility === "private" || moment.media_visibility === "withdrawn" ? moment.media_visibility : "public";
  return <><Button variant="ghost" size="icon" title={en ? uiCopy.u_716322f774 : uiCopy.u_716322f774} aria-label={en ? uiCopy.u_716322f774 : uiCopy.u_716322f774} onClick={() => setOpen(true)}><ShieldCheck /></Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>{en ? uiCopy.u_716322f774 : uiCopy.u_716322f774}</DialogTitle></DialogHeader>
      <div className="grid gap-3">{([['public', Globe, en ? uiCopy.u_cde252312d : uiCopy.u_cde252312d], ['private', Lock, en ? uiCopy.u_01493cb16c : uiCopy.u_01493cb16c], ['withdrawn', EyeOff, en ? uiCopy.u_8c9e782954 : uiCopy.u_8c9e782954]] as const).map(([value, Icon, label]) => <Button key={value} variant={visibility === value ? "secondary" : "outline"} disabled={mutation.isPending} onClick={() => mutation.mutate({ visibility: value, allowDownload: moment.allow_download })}><Icon />{label}</Button>)}
      <label className="flex gap-3 items-center"><Switch checked={moment.allow_download} disabled={mutation.isPending} onCheckedChange={value => mutation.mutate({ visibility, allowDownload: value })} />{en ? uiCopy.u_11bc44606d : uiCopy.u_11bc44606d}</label>
      <p className="text-sm text-muted-foreground">{en ? uiCopy.u_a80b79a553 : uiCopy.u_a80b79a553}</p></div>
    </DialogContent></Dialog></>;
}