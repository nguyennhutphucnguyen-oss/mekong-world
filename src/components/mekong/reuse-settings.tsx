import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { getMyReusePreferences,saveMyReusePreferences } from "@/lib/mekong/reuse.functions";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
import { useMekong } from "./context";
export function ReuseSettings(){
 const {language}=useMekong(),en=language==="en",get=useServerFn(getMyReusePreferences),save=useServerFn(saveMyReusePreferences),client=useQueryClient();
 const q=useQuery({queryKey:["private","reuse-preferences"],queryFn:()=>get(),retry:false});
 const m=useMutation({mutationFn:(data:{allow_flow:boolean;allow_cover:boolean})=>save({data}),onSuccess:()=>{refreshMomentQueries(client);toast.success(en?"Reuse settings saved":"Đã lưu quyền sử dụng");},onError:e=>toast.error(e.message)});
 if(!q.data)return <p role={q.isError?"alert":"status"}>{q.isError?(en?"Reuse settings unavailable":"Chưa tải được quyền sử dụng"):"…"}</p>;
 return <details className="translate-preferences"><summary>{en?"Photo reuse settings":"Quyền sử dụng ảnh"}</summary><div className="grid gap-4 mt-4"><label className="flex gap-3 items-center"><Switch checked={q.data.allow_flow} disabled={m.isPending} onCheckedChange={v=>q.data&&m.mutate({...q.data,allow_flow:v})}/>{en?"Allow eligible Beauty photos in Flow":"Cho phép ảnh Beauty đủ điều kiện xuất hiện trong Flow"}</label><label className="flex gap-3 items-center"><Switch checked={q.data.allow_cover} disabled={m.isPending} onCheckedChange={v=>q.data&&m.mutate({...q.data,allow_cover:v})}/>{en?"Allow eligible photos as Home covers":"Cho phép ảnh đủ điều kiện làm ảnh trang chủ"}</label><p className="text-xs text-muted-foreground">{en?"Opting out removes future reuse, not your original posts. Existing photo-specific permissions are preserved. New public photos show their distribution before posting. Direct Flow uploads are never remixed. Previously issued photo links remain valid until expiry.":"Tắt quyền sẽ dừng sử dụng về sau, không xóa bài gốc. Quyền từng ảnh cũ được giữ nguyên. Ảnh mới hiển thị nơi xuất hiện trước khi đăng. Không phối lại nội dung đăng trực tiếp vào Flow. Liên kết ảnh đã cấp còn hiệu lực đến khi hết hạn."}</p></div></details>;
}