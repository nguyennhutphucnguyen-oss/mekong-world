import {Layers,Play} from "lucide-react";
import {Button} from "@/components/ui/button";
import {readAttachments} from "@/lib/mekong/feedback-validation";
import {readProvenance} from "@/lib/mekong/gallery-validation";
import {momentGridWords} from "@/lib/mekong/post-location";
import type {Moment} from "@/lib/mekong/queries";
import {MomentMedia} from "./media";
import {PostLocationChip} from "./post-location-chip";
import {useMekong} from "./context";
export function MomentTile({moment,onOpen}:{moment:Moment;onOpen?:()=>void}) {
  const {language}=useMekong(),copy=momentGridWords[language],attachments=readAttachments(moment.attachments),first=attachments[0],provenance=readProvenance(moment.photo_provenance);
  const type=first?.type??moment.media_type,path=first?.path??moment.media_path;
  return <article className="profile-moment-tile">
    <Button type="button" variant="ghost" className="moment-tile-open" onClick={onOpen} aria-label={copy.open}><MomentMedia postId={moment.id} path={path} type={type} preview placeholderCaption={moment.body} alt={moment.body||copy.empty} {...(first?{index:0}:{})}/></Button>
    {(attachments.length>1||type==="video")&&<span className="moment-tile-indicator" aria-hidden="true">{type==="video"?<Play size={14}/>:<Layers size={14}/>}</span>}
    <div className="moment-tile-location"><PostLocationChip moment={moment} locality={provenance?.locality} province={provenance?.province} overlay/></div>
  </article>;
}