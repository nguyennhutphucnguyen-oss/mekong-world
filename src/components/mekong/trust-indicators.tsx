import { ShieldCheck, Camera, MapPin, Users } from "lucide-react";
import { trustLabels, businessTrust } from "@/lib/mekong/media-trust";
import { useMekong } from "./context";
export function PostTrust({post}:{post:Parameters<typeof trustLabels>[0]}) {
  const {language}=useMekong(),en=language==="en";const labels=trustLabels(post);
  if(!labels.length)return null;
  return <div className="flex flex-wrap gap-3 text-primary text-xs my-3">{labels.map(label=><span key={label} className="inline-flex items-center gap-1" title={en?"Capture evidence reviewed by a moderator; not inferred from EXIF or AI alone.":"Bằng chứng được quản trị viên xem xét; không suy ra chỉ từ EXIF hoặc AI."}>{label==="original"?<Camera size={13}/>:<MapPin size={13}/>} {label==="original"?(en?"Original Media":"Ảnh gốc đã xác minh"):(en?"Verified Visit":"Lượt ghé đã xác minh")}</span>)}</div>;
}
export function BusinessTrust({place}:{place:Parameters<typeof businessTrust>[0]}) {
  const {language}=useMekong(),verified=businessTrust(place)==="verified_business";
  if(place.is_demo)return null;
  return <span className="inline-flex items-center gap-1 text-primary text-xs" title={verified?(language==="en"?"Business ownership approved by an administrator.":"Quyền sở hữu được quản trị viên xác nhận."):(language==="en"?"Community listing; business ownership is not verified.":"Địa điểm cộng đồng; quyền sở hữu chưa được xác minh.")}>{verified?<ShieldCheck size={13}/>:<Users size={13}/>} {verified?(language==="en"?"Verified Business":"Doanh nghiệp đã xác minh"):(language==="en"?"Community Listed":"Cộng đồng chia sẻ")}</span>;
}