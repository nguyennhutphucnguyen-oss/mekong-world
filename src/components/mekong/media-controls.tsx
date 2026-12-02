import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { siteOrigin } from "@/lib/mekong/site-url";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, Repeat2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PostPrivacySheet } from "./post-privacy-sheet";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { getPublicDownload, getMemberDownload, setMyMediaControls } from "@/lib/mekong/media.functions";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
import type { Moment } from "@/lib/mekong/queries";
import { useMekong } from "./context";

type Audience = "public" | "followers" | "only_me";
export function MediaControls({ moment, open = false, onOpenChange, menu = false }: { moment: Moment; open?: boolean; onOpenChange?: (value: boolean) => void; menu?: boolean }) {
  const uiCopy = useUiCopy(), { user, language } = useMekong(), en = language === "en", client = useQueryClient();
  const save = useServerFn(setMyMediaControls), publicDownload = useServerFn(getPublicDownload), memberDownload = useServerFn(getMemberDownload), download = user ? memberDownload : publicDownload;
  const owner = user?.id === moment.user_id;
  const initial: Audience = moment.audience === "followers" ? "followers" : moment.audience === "only_me" || moment.media_visibility !== "public" ? "only_me" : "public";
  const allowed = useQuery({ queryKey: ["media-download", user?.id, moment.id, moment.allow_download, moment.media_visibility, moment.audience], enabled: !owner && moment.audience === "public" && moment.allow_download && !!moment.media_path && moment.status === "published", retry: false, queryFn: async () => { try { return !!(await download({ data: { postId: moment.id, index: 0 } })).url; } catch { return false; } } });
  const mutation = useMutation({ mutationFn: (audience: Audience) => save({ data: { postId: moment.id, audience } }), onSuccess: () => { refreshMomentQueries(client); onOpenChange?.(false); }, onError: e => toast.error(e.message) });
  const transfer = useMutation({ mutationFn: async () => {
    const count = Array.isArray(moment.attachments) && moment.attachments.length ? moment.attachments.length : 1;
    for (let index = 0; index < count; index++) {
      const info = await download({ data: { postId: moment.id, index } });
      if (!info.url) throw new Error(uiCopy.u_3df4c372d5);
      const response = await fetch(info.url); if (!response.ok) throw new Error(uiCopy.u_3df4c372d5);
      const blob = await response.blob(), source = info.source || `${siteOrigin()}/community?moment=${moment.id}`;
      const credit = `${info.author}\nOriginal: ${source}\nLicense / permission: ${info.license}\nMEKONG WORLD original: ${moment.id}\nReposts and duplicates earn no posting Points.`;
      for (const [data, filename] of [[blob, `mekong-${moment.id}-${index + 1}.${info.type === "video" ? "mp4" : blob.type.includes("png") ? "png" : "jpg"}`], [new Blob([credit], { type: "text/plain" }), `mekong-${moment.id}-${index + 1}-credit.txt`]] as const) {
        const url = URL.createObjectURL(data), a = document.createElement("a"); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    }
  }, onError: e => toast.error(e.message) });
  if (!owner) {
    if (!allowed.data) return null;
    if (menu) return <><DropdownMenuItem disabled={transfer.isPending} onSelect={() => transfer.mutate()}><Download size={16}/>{uiCopy.u_baf72f0c26}</DropdownMenuItem>{user && <DropdownMenuItem asChild><Link to="/create" search={{ repost: moment.id }}><Repeat2 size={16}/>{uiCopy.u_8596c350ac}</Link></DropdownMenuItem>}</>;
    return <><Button variant="ghost" size="icon" title={uiCopy.u_baf72f0c26} aria-label={uiCopy.u_baf72f0c26} disabled={transfer.isPending} onClick={() => transfer.mutate()}><Download/></Button>{user && <Button asChild variant="ghost" size="icon"><Link to="/create" search={{ repost: moment.id }} title={uiCopy.u_8596c350ac} aria-label={uiCopy.u_8596c350ac}><Repeat2/></Link></Button>}</>;
  }
  return <PostPrivacySheet open={open} onOpenChange={value => onOpenChange?.(value)} audience={initial} saving={mutation.isPending} onSave={value => { if (value === initial) onOpenChange?.(false); else mutation.mutate(value); }}/>;
}
