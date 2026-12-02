import {Play} from "lucide-react";
import {Button} from "@/components/ui/button";
import {readAttachments} from "@/lib/mekong/feedback-validation";
import {momentGridWords} from "@/lib/mekong/post-location";
import type {Moment} from "@/lib/mekong/queries";
import {MomentMedia} from "./media";
import {useMekong} from "./context";
export function MomentTile({moment,onOpen}:{moment:Moment;onOpen?:()=>void}) {
  const {language}=useMekong(),copy=momentGridWords[language],attachments=readAttachments(moment.attachments),first=attachments[0];
  const type=first?.type??moment.media_type,path=first?.path??moment.media_path;
  return <article className="profile-moment-tile">
    <Button type="button" variant="ghost" className="moment-tile-open" onClick={onOpen} aria-label={copy.open}><MomentMedia postId={moment.id} path={path} type={type} preview placeholderCaption={moment.body} alt={moment.body||copy.empty} {...(first?{index:0}:{})}/></Button>
    {type==="video"&&<span className="moment-tile-indicator" aria-hidden="true"><Play size={14}/></span>}
  </article>;
}