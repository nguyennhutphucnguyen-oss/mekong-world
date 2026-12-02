import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImageDown, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getMemberDownload, getPublicDownload } from "@/lib/mekong/media.functions";
import type { Moment } from "@/lib/mekong/queries";
import { showsPhotoDownload } from "@/lib/mekong/post-photo-download";
import { useMekong } from "./context";

/** Existing server authorization is rechecked at download time; no new reuse permission is inferred. */
export function PostPhotoDownload({post,index}:{post:Moment;index:number}){
 const {user,language}=useMekong(),en=language==="en",member=useServerFn(getMemberDownload),publicRead=useServerFn(getPublicDownload);
 const download=useMutation({mutationFn:async()=>{
  const info=await (user?member:publicRead)({data:{postId:post.id,index}});
  if(!info.url||info.type!=="image")throw new Error(en?"This photo cannot be saved":"Ảnh này không được phép lưu");
  const response=await fetch(info.url);if(!response.ok)throw new Error(en?"Could not save photo":"Không lưu được ảnh");
  const blob=await response.blob(),extension=blob.type.includes("webp")?"webp":blob.type.includes("png")?"png":"jpg";
  const credit=`© ${info.author}\nLicense: ${info.license}\nSource: ${info.source}\nMEKONG WORLD post: ${post.id}`;
  const imageFile=new File([blob],`mekong-${post.id}-${index+1}.${extension}`,{type:blob.type});
  if(/iPhone|iPad|iPod/i.test(navigator.userAgent)&&navigator.canShare?.({files:[imageFile]})){
   try{await navigator.share({files:[imageFile],text:credit});return;}catch(error){if(error instanceof Error&&error.name==="AbortError")return;}
  }
  for(const [file,name] of [[blob,imageFile.name],[new Blob([credit],{type:"text/plain"}),`mekong-${post.id}-${index+1}-credit.txt`]] as const){
   const url=URL.createObjectURL(file),link=document.createElement("a");link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
 },onError:error=>toast.error(error.message)});
 if(!showsPhotoDownload(post))return null;
 return <Button type="button" variant="ghost" size="icon" className="post-photo-download" title={en?"Save photo to device":"Lưu ảnh về thiết bị"} aria-label={en?"Save photo to device":"Lưu ảnh về thiết bị"} disabled={download.isPending} onClick={event=>{event.stopPropagation();download.mutate();}}>{download.isPending?<LoaderCircle className="animate-spin"/>:<ImageDown/>}</Button>;
}