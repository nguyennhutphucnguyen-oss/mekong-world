import { flushSync } from "react-dom";
import { InlinePostEditor } from "./inline-post-editor";
import { EmojiText } from "./emoji-text";
import { PostLocationChip } from "./post-location-chip";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { MemberIdentity } from "./identity-badge";
import { useRecordShare } from "./use-record-share";
import { siteOrigin } from "@/lib/mekong/site-url";
import { useEffect,useRef,useState } from "react";
import { AuthorLink } from "./author-link";
import { Link } from "@tanstack/react-router";
import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Heart,MessageCircle,Bookmark,Share2,Volume2,VolumeX,Play,Pause,Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogTitle,DialogDescription } from "@/components/ui/dialog";
import { getPublishedMomentMedia, getMemberMomentMedia } from "@/lib/mekong/media.functions";
import { toggleLike,toggleSavedPost } from "@/lib/mekong/data.functions";
import { readProvenance } from "@/lib/mekong/gallery-validation";
import { musicSelectionSchema } from "@/lib/mekong/flow";
import type { FlowData } from "@/lib/mekong/flow.queries";
import { MomentCard } from "./moment-card";
import { MediaControls } from "./media-controls";
import { LocationLink } from "./location-link";
import { Avatar } from "./avatar";
import { usePassportIdentities } from "./use-passport";
import { useProfileExtras } from "./use-profile-extras";
import { useMekong } from "./context";
import { MusicAudio,NO_MUSIC } from "./flow-music";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
import { beautyPhotoIdentity } from "@/lib/mekong/moment-distribution";
const SOUND_KEY="mekong-flow-sound";
export function FlowSlide({post:incomingPost,data,active,dataSaver}:{post:FlowData["posts"][number];data:FlowData;active:boolean;dataSaver:boolean}){
 const [editedPost,setEditedPost]=useState<typeof incomingPost|null>(null),[editing,setEditing]=useState(false),editor=useRef<HTMLTextAreaElement>(null);const post=editedPost&&editedPost.revision>=incomingPost.revision?editedPost:incomingPost;
 const uiCopy = useUiCopy();

 const {user}=useMekong(),get=useServerFn(getPublishedMomentMedia),getMember=useServerFn(getMemberMomentMedia);const media=useQuery({queryKey:["flow-media",user?.id??"anon",post.id,post.revision],queryFn:()=>user?getMember({data:{postId:post.id}}):get({data:{postId:post.id}}),enabled:active,staleTime:240000,retry:false});
 const ref=useRef<HTMLVideoElement|null>(null);const [muted,setMutedState]=useState(false),[soundBlocked,setSoundBlocked]=useState(false),[playing,setPlaying]=useState(!dataSaver),[details,setDetails]=useState(false),[failed,setFailed]=useState(false);
 const permissions=data.permissions.find(p=>p.post_id===post.id);const provenance=readProvenance(post.photo_provenance);const parsed=post.flow_payload&&typeof post.flow_payload==="object"&&!Array.isArray(post.flow_payload)?post.flow_payload:{};
 const beautyPhoto=beautyPhotoIdentity(post);
 const directMusic=musicSelectionSchema.safeParse(parsed["music"]);const track=beautyPhoto?(permissions?.allow_music?data.music.find(t=>t.moods.includes(permissions.mood)):undefined):data.music.find(t=>t.id===(directMusic.success?directMusic.data.track_id:null));
 const selection=beautyPhoto?{...NO_MUSIC,track_id:track?.id??null,end:Math.min(15,track?.duration??15)}:directMusic.success?directMusic.data:NO_MUSIC;
 const identity=usePassportIdentities([post.user_id]);const extras=useProfileExtras();const saved=extras.data?.savedIds.includes(post.id)??false;const liked=post.likes.some(l=>l.user_id===user?.id);const client=useQueryClient();const like=useServerFn(toggleLike),save=useServerFn(toggleSavedPost);
 function refresh(){refreshMomentQueries(client);}
 const liking=useMutation({mutationFn:()=>like({data:{post_id:post.id,liked}}),onSuccess:refresh,onError:e=>toast.error(e.message)}),saving=useMutation({mutationFn:()=>save({data:{post_id:post.id,saved}}),onSuccess:refresh,onError:e=>toast.error(e.message)});
 useEffect(()=>{if(window.localStorage.getItem(SOUND_KEY)==="off")setMutedState(true);},[]);
 function setMuted(next:boolean){setMutedState(next);setSoundBlocked(false);try{window.localStorage.setItem(SOUND_KEY,next?"off":"on");}catch{}}
 const mutedRef=useRef(muted);mutedRef.current=muted;const src=media.data;
 useEffect(()=>{const v=ref.current;if(!v||!src)return;if(!(active&&playing&&!details)){v.pause();return;}
  let cancelled=false;v.muted=mutedRef.current;
  const start=()=>v.play().catch((e:unknown)=>{if(cancelled)return;const name=e instanceof DOMException?e.name:"";if(name==="AbortError")return;
   if(name==="NotAllowedError"&&!v.muted){v.muted=true;setSoundBlocked(true);void v.play().catch(()=>{if(!cancelled)setPlaying(false);});return;}
   setPlaying(false);});
  void start();return ()=>{cancelled=true;v.pause();};},[active,playing,details,src]);
 useEffect(()=>{const v=ref.current;if(v)v.muted=muted||soundBlocked;},[muted,soundBlocked,src]);
 useEffect(()=>{if(!soundBlocked||!active)return;const unlock=()=>{const v=ref.current;setSoundBlocked(false);if(v){v.muted=mutedRef.current;if(v.paused)void v.play().catch(()=>{});}};window.addEventListener("pointerdown",unlock,{once:true});window.addEventListener("keydown",unlock,{once:true});return ()=>{window.removeEventListener("pointerdown",unlock);window.removeEventListener("keydown",unlock);};},[soundBlocked,active]);
 useEffect(()=>{const hide=()=>{if(document.hidden)ref.current?.pause();};document.addEventListener("visibilitychange",hide);return ()=>document.removeEventListener("visibilitychange",hide);},[]);
 useEffect(()=>{if(!dataSaver)setPlaying(true);else if(!active)setPlaying(false);},[active,dataSaver]);
 function requireMember(fn:()=>void){if(user)fn();else toast("Sign in to interact with this post.");}
 const recordShare=useRecordShare();
 async function share(){const url=`${siteOrigin()}${beautyPhoto?`/gallery?photo=${post.id}`:`/flow?post=${post.id}`}`;try{if(navigator.share)await navigator.share({title:uiCopy.u_ad6016449d,url});else{await navigator.clipboard.writeText(url);toast.success(uiCopy.u_492482737d);}recordShare({post_id:post.id});}catch{}}
 if(editing)return <article className="flow-slide flow-inline-edit"><InlinePostEditor post={post} editor={editor} onCancel={()=>setEditing(false)} onSaved={value=>{setEditedPost(value);setEditing(false);}}/></article>;
 return <article className="flow-slide" aria-label={`Flow post by ${post.profiles?.username??"member"}`}>
 {active&&media.data&&!failed?(post.media_type==="video"?<video ref={ref} className="flow-visual" src={`${media.data}#t=0.001`} playsInline loop preload={dataSaver?"metadata":"auto"} controls={dataSaver} onClick={()=>setPlaying(!playing)} onError={()=>setFailed(true)}/>:<img className="flow-visual" src={media.data} alt={post.body||provenance?.province||uiCopy.u_c52b833437} loading="lazy" onError={()=>setFailed(true)}/>):<div className="flow-loading">{failed||media.isError?"Media unavailable":active?uiCopy.u_577a1d5910:""}</div>}
 {active&&!playing&&post.media_type==="video"&&media.data&&!failed&&<button type="button" className="flow-sound-hint" onClick={()=>setPlaying(true)}><Play size={16}/>{uiCopy.u_fea21a8107}</button>}
 {soundBlocked&&playing&&post.media_type==="video"&&<button type="button" className="flow-sound-hint" onClick={()=>setMuted(false)}><Volume2 size={16}/>{uiCopy.u_f31c6416c6}</button>}
 <div className="flow-topline">{beautyPhoto&&<span className="flow-featured-label">{uiCopy.u_65f7d4c0e0}</span>}<div className="flex gap-1"><MediaControls moment={post}/><Button variant="ghost" size="icon" className="flow-icon" title={muted||soundBlocked?"Unmute":"Mute"} aria-label={`Audio ${post.id}`} onClick={()=>setMuted(soundBlocked?false:!muted)}>{muted||soundBlocked?<VolumeX/>:<Volume2/>}</Button>{post.media_type==="video"&&<Button variant="ghost" size="icon" className="flow-icon" title={playing?"Pause":uiCopy.u_fea21a8107} aria-label={`Playback ${post.id}`} onClick={()=>setPlaying(!playing)}>{playing?<Pause/>:<Play/>}</Button>}</div></div>
 <div className="flow-caption"><AuthorLink handle={post.profiles?.handle} className="flex items-center gap-3"><Avatar name={post.profiles?.username} url={post.profiles?.avatar_path?data.avatars[post.profiles.avatar_path]:undefined} frame={identity.data?.[post.user_id]?.frame}/><div className="min-w-0"><strong><MemberIdentity name={post.profiles?.username??uiCopy.u_cd264c4a8f} userId={post.user_id}/></strong>{post.profiles?.handle&&<small className="block">@{post.profiles.handle}</small>}</div></AuthorLink><PostLocationChip moment={post} province={provenance?.province} locality={provenance?.locality}/><p className="mt-3 whitespace-pre-wrap"><EmojiText text={post.body}/></p><p className="flow-capture-note">{typeof parsed["captured_on"]==="string"?`Author-declared capture: ${parsed["captured_on"]}`:"Capture date unknown"}{uiCopy.u_c379218d04}</p>{beautyPhoto?<Link className="flow-source-link" to="/gallery" search={{photo:post.id}}>{uiCopy.u_7e3d17ee4d}</Link>:<Link className="flow-source-link" to="/flow" search={{post:post.id}}>{uiCopy.u_b43fb08313}</Link>}{provenance?.source==="external"&&<p className="text-xs mt-2">© {provenance.credit} · <a href={provenance.source_url} target="_blank" rel="noopener noreferrer">{uiCopy.u_417f232ab0}</a> · {provenance.license}</p>}{track&&<p className="flow-music-credit">♫ {track.title} · {track.author} · <a href={track.source_url} target="_blank" rel="noopener noreferrer">{uiCopy.u_94730b509d}</a> · <a href={track.license_url} target="_blank" rel="noopener noreferrer">{track.license}</a></p>}{user?.id===post.user_id&&post.is_flow&&<Button variant="ghost" size="sm" className="flow-icon" onClick={()=>{flushSync(()=>setEditing(true));editor.current?.focus({preventScroll:true});}}>{uiCopy.u_b92ff32128}</Button>}</div>
 <div className="flow-actions"><Button variant="ghost" size="icon" className="flow-icon" title={uiCopy.u_80cfa5d2f5} aria-label={`Like ${post.id}`} disabled={liking.isPending} onClick={()=>requireMember(()=>liking.mutate())}><Heart fill={liked?"currentColor":"none"}/></Button><small>{post.likes.filter(l=>l.metric_eligible).length}</small><Button variant="ghost" size="icon" className="flow-icon" title={uiCopy.u_f1737f2dc2} aria-label={`Comments ${post.id}`} onClick={()=>setDetails(true)}><MessageCircle/></Button><small>{post.comments.filter(c=>c.metric_eligible&&c.status==="published").length}</small><Button variant="ghost" size="icon" className="flow-icon" title={uiCopy.u_3c920decde} aria-label={`Save ${post.id}`} disabled={saving.isPending} onClick={()=>requireMember(()=>saving.mutate())}><Bookmark fill={saved?"currentColor":"none"}/></Button><Button variant="ghost" size="icon" className="flow-icon" title={uiCopy.u_2f112e1cd8} aria-label={`Share ${post.id}`} onClick={()=>void share()}><Share2/></Button><Button variant="ghost" size="icon" className="flow-icon" title={uiCopy.u_d5a36fa45f} aria-label={`Report ${post.id}`} onClick={()=>setDetails(true)}><Flag/></Button></div>
 {track&&active&&<MusicAudio track={track} selection={selection} playing={playing&&!details} muted={muted}/>}
 <Dialog open={details} onOpenChange={setDetails}><DialogContent className="flow-comments-dialog"><DialogTitle>{uiCopy.u_f5bab5b395}</DialogTitle><DialogDescription>{uiCopy.u_e2fb49da29}</DialogDescription><MomentCard moment={post} avatars={data.avatars}/></DialogContent></Dialog>
 </article>;
}
