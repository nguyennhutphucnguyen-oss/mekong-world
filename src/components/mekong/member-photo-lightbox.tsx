import { flushSync } from "react-dom";
import { useRef } from "react";
import { MoreHorizontal, Pencil } from "lucide-react";
import { InlinePostEditor } from "./inline-post-editor";
import { DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useMutation,useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Heart,Bookmark } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type {Moment} from "@/lib/mekong/queries";
import {readAttachments} from "@/lib/mekong/feedback-validation";
import {readProvenance} from "@/lib/mekong/gallery-validation";
import {postLocation} from "@/lib/mekong/post-location";
import {toggleLike,toggleSavedPost} from "@/lib/mekong/data.functions";
import {refreshMomentQueries} from "@/lib/mekong/moment-sync";
import {PhotoLightbox,type LightboxPhoto} from "./photo-lightbox";
import {MomentMedia} from "./media";
import {MemberIdentity} from "./identity-badge";
import {useMekong} from "./context";
import {useProfileExtras} from "./use-profile-extras";

export function MemberPhotoActions({post,saveOnly=false}:{post:Moment;saveOnly?:boolean}){
 const {user,language,t}=useMekong(),en=language==="en",extras=useProfileExtras(),client=useQueryClient(),like=useServerFn(toggleLike),save=useServerFn(toggleSavedPost),liked=post.likes.some(row=>row.user_id===user?.id),saved=extras.data?.savedIds.includes(post.id)??false;
 const mutation=useMutation({mutationFn:(kind:"like"|"save")=>kind==="like"?like({data:{post_id:post.id,liked}}):save({data:{post_id:post.id,saved}}),onSuccess:()=>{refreshMomentQueries(client);void client.invalidateQueries({queryKey:["country-photo-gallery"]});},onError:error=>toast.error(error.message)});
 const choose=(kind:"like"|"save")=>{if(!user){toast(t.authNeeded);return;}mutation.mutate(kind);};
 return <div className="photo-lightbox-member-actions">{!saveOnly&&<><Button variant="ghost" size="icon" aria-label={en?"Like photo":"Thích ảnh"} aria-pressed={liked} disabled={mutation.isPending} onClick={()=>choose("like")}><Heart fill={liked?"currentColor":"none"}/></Button><span>{post.likes.length}</span></>}<Button variant="ghost" size="icon" aria-label={en?"Save photo":"Lưu ảnh"} aria-pressed={saved} disabled={mutation.isPending} onClick={()=>choose("save")}><Bookmark fill={saved?"currentColor":"none"}/></Button></div>;
}
export function MemberPhotoLightbox({posts,selected,onSelect,onClose,initialIndex=0,avatars={}}:{posts:Moment[];selected:string|null;initialIndex?:number;avatars?:Record<string,string>;onSelect:(id:string)=>void;onClose:()=>void}){
 const {language,user}=useMekong(),[edit,setEdit]=useState<Moment|null>(null),[savedPost,setSavedPost]=useState<Moment|null>(null),editor=useRef<HTMLTextAreaElement>(null),[selectedPhoto,setSelectedPhoto]=useState<string|null>(null);const photos:LightboxPhoto[]=[];
 for(const source of posts){const post=savedPost?.id===source.id&&savedPost.revision>=source.revision?savedPost:source;const provenance=readProvenance(post.photo_provenance),location=postLocation(post,language,provenance?.locality,provenance?.province),media=readAttachments(post.attachments),entries=media.length?media:post.media_path?[{path:post.media_path,type:post.media_type,caption:post.body}]:[];
  entries.forEach((item,index)=>{if(item.type!=="image")return;photos.push({id:`${post.id}:${index}`,title:location?.label||post.business_name,caption:post.body,member:true,country:location?.country??post.gallery_country??post.forum_country,avatar:post.profiles?.avatar_path?avatars[post.profiles.avatar_path]??null:null,media:<MomentMedia postId={post.id} path={item.path} type="image" index={index} alt={item.caption||post.body}/>,author:<MemberIdentity name={post.profiles?.username} userId={post.user_id}/>,actions:<MemberPhotoActions post={post}/>,menu:user?.id===post.user_id?<DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={language==="en"?"Post menu":"Tuỳ chọn bài viết"}><MoreHorizontal/></Button></DropdownMenuTrigger><DropdownMenuContent className="photo-lightbox-menu" onCloseAutoFocus={event=>{event.preventDefault();editor.current?.focus({preventScroll:true});}}><DropdownMenuItem onSelect={()=>{flushSync(()=>setEdit(post));editor.current?.focus({preventScroll:true});}}><Pencil/>{language==="en"?"Edit":"Sửa"}</DropdownMenuItem></DropdownMenuContent></DropdownMenu>:null,save:<MemberPhotoActions post={post} saveOnly/>});});
 }
 const index=selectedPhoto?.startsWith(`${selected}:`)&&photos.some(photo=>photo.id===selectedPhoto)?photos.findIndex(photo=>photo.id===selectedPhoto):photos.findIndex(photo=>photo.id===`${selected}:${initialIndex}`);
 return <PhotoLightbox editContent={edit?<InlinePostEditor post={edit} editor={editor} onCancel={()=>setEdit(null)} onSaved={post=>{setSavedPost(post);setEdit(null);}}/>:null} photos={photos} index={selected?index:-1} onIndex={next=>{const photo=photos[next],id=photo?.id.split(":")[0];if(photo&&id){setSelectedPhoto(photo.id);onSelect(id);}}} onClose={()=>{setSelectedPhoto(null);setEdit(null);onClose();}}/>;
}