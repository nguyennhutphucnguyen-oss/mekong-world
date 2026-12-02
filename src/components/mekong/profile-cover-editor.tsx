import {useEffect,useRef,useState} from "react";
import {useMutation,useQueryClient} from "@tanstack/react-query";
import {useServerFn} from "@tanstack/react-start";
import {Camera,ImagePlus,Images,Trash2,LoaderCircle} from "lucide-react";
import {toast} from "sonner";
import {Button} from "@/components/ui/button";
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem} from "@/components/ui/dropdown-menu";
import {Dialog,DialogContent,DialogHeader,DialogTitle} from "@/components/ui/dialog";
import {PhotoCropper} from "./photo-cropper";
import {useSecureUpload} from "./use-secure-upload";
import {saveProfileCover} from "@/lib/mekong/profile-cover.functions";
import {COVER_ASPECT,coverFileError,coverErrorMessage} from "@/lib/mekong/profile-cover";
import type {getProfileExtras} from "@/lib/mekong/data.functions";
import dawn from "@/assets/mekong-profile-dawn.webp.asset.json";
import river from "@/assets/river.asset.json";
import flowers from "@/assets/sa-dec.asset.json";
const templates=[{url:dawn.url,vi:"Bình minh Mekong",en:"Mekong dawn"},{url:river.url,vi:"Dòng sông Mekong",en:"Mekong River"},{url:flowers.url,vi:"Làng hoa Sa Đéc",en:"Sa Dec flowers"}];
export function ProfileCoverEditor({userId,en,hasCover}:{userId:string;en:boolean;hasCover:boolean}) {
 const input=useRef<HTMLInputElement>(null),upload=useSecureUpload(),save=useServerFn(saveProfileCover),client=useQueryClient();
 const [samples,setSamples]=useState(false),[src,setSrc]=useState<string|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState<string|null>(null);
 useEffect(()=>()=>{if(src)URL.revokeObjectURL(src);},[src]);
 function choose(file:Blob) {const failure=coverFileError(file);if(failure){setError(coverErrorMessage(new Error(failure),en));return;}setError(null);setSrc(URL.createObjectURL(file));}
 const mutation=useMutation({networkMode:"always",mutationFn:async(blob:Blob|null)=>{
  if(!navigator.onLine)throw new Error("Network unavailable");
  let path:string|null=null;
  if(blob){path=`${userId}/cover-${crypto.randomUUID()}.webp`;const r=await upload("profile-media",path,blob);if(r.error)throw new Error(r.error.message);}
  return save({data:{path}});
 },onSuccess:result=>{setSrc(null);setError(null);client.setQueryData<Awaited<ReturnType<typeof getProfileExtras>>>(["private",userId,"extras"],old=>old?{...old,coverUrl:result.coverUrl}:old);void client.invalidateQueries({queryKey:["private",userId]});void client.invalidateQueries({queryKey:["public-profile"]});if(result.cleanupPending)toast.warning(en?"Cover saved; old-image cleanup needs a retry.":"Đã lưu ảnh bìa; cần thử lại việc xóa ảnh cũ.");else toast.success(en?"Cover updated.":"Đã cập nhật ảnh bìa.");},onError:e=>setError(coverErrorMessage(e,en))});
 return <>
  <DropdownMenu><DropdownMenuTrigger asChild><Button className="pf-cover-edit" variant="secondary" disabled={mutation.isPending||loading}>{mutation.isPending||loading?<LoaderCircle size={15} className="animate-spin"/>:<Camera size={15}/>}<span>{en?"Cover photo":"Ảnh bìa"}</span></Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="max-w-[calc(100vw-24px)]">
   <DropdownMenuItem className="min-h-11" onSelect={()=>input.current?.click()}><ImagePlus/>{en?"Upload image":"Tải ảnh lên"}</DropdownMenuItem>
   <DropdownMenuItem className="min-h-11" onSelect={()=>{setError(null);setSamples(true);}}><Images/>{en?"Choose a Mekong image":"Chọn ảnh mẫu Mekong có sẵn"}</DropdownMenuItem>
   <DropdownMenuItem className="min-h-11 text-destructive" disabled={!hasCover} onSelect={()=>mutation.mutate(null)}><Trash2/>{en?"Remove cover":"Xóa ảnh bìa"}</DropdownMenuItem>
  </DropdownMenuContent></DropdownMenu>
  <input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp" aria-label={en?"Upload cover image":"Tải ảnh bìa lên"} onChange={e=>{const file=e.target.files?.[0];if(file)choose(file);e.target.value="";}}/>
  {error&&!src&&<p role="alert" className="absolute left-3 right-3 top-3 rounded-md bg-card p-2 text-sm text-destructive">{error}</p>}
  <Dialog open={samples} onOpenChange={setSamples}><DialogContent><DialogHeader><DialogTitle>{en?"Mekong cover images":"Ảnh bìa Mekong"}</DialogTitle></DialogHeader><div className="grid gap-3">{templates.map(t=><Button key={t.url} variant="ghost" className="h-auto w-full justify-start gap-3" onClick={async()=>{setLoading(true);setSamples(false);try{const r=await fetch(t.url);if(!r.ok)throw new Error("Network unavailable");choose(await r.blob());}catch(e){setError(coverErrorMessage(e,en));}finally{setLoading(false);}}}><img src={t.url} alt="" className="aspect-[16/6] w-28 rounded-md object-cover"/><span className="min-w-0 whitespace-normal text-left">{en?t.en:t.vi}</span></Button>)}</div></DialogContent></Dialog>
  {src&&<PhotoCropper src={src} aspect={COVER_ASPECT} title={en?"Adjust cover photo":"Chỉnh ảnh bìa"} saveLabel={en?"Save cover":"Lưu ảnh bìa"} busy={mutation.isPending} outputMime="image/webp" onCancel={()=>{setSrc(null);setError(null);}} onSave={blob=>mutation.mutateAsync(blob)} errorLabel={e=>coverErrorMessage(e,en)}/>}
 </>;
}