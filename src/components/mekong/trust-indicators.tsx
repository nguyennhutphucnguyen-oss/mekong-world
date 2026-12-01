import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { ShieldCheck, Camera, MapPin, Users } from "lucide-react";
import { trustLabels, businessTrust } from "@/lib/mekong/media-trust";
import { useMekong } from "./context";
export function PostTrust({post}:{post:Parameters<typeof trustLabels>[0]}) {
 const uiCopy = useUiCopy();

  const {language}=useMekong(),en=language==="en";const labels=trustLabels(post);
  if(!labels.length)return null;
  return <div className="flex flex-wrap gap-3 text-primary text-xs my-3">{labels.map(label=><span key={label} className="inline-flex items-center gap-1" title={en?uiCopy.u_99e1adfb37:uiCopy.u_99e1adfb37}>{label==="original"?<Camera size={13}/>:<MapPin size={13}/>} {label==="original"?(en?uiCopy.u_cf74c72239:uiCopy.u_cf74c72239):(en?uiCopy.u_f0a1ef4cca:uiCopy.u_f0a1ef4cca)}</span>)}</div>;
}
export function BusinessTrust({place}:{place:Parameters<typeof businessTrust>[0]}) {
 const uiCopy = useUiCopy();

  const {language}=useMekong(),verified=businessTrust(place)==="verified_business";
  if(place.is_demo)return null;
  return <span className="inline-flex items-center gap-1 text-primary text-xs" title={verified?(language==="en"?uiCopy.u_813822dd6a:uiCopy.u_813822dd6a):(language==="en"?uiCopy.u_34a98dd3fb:uiCopy.u_34a98dd3fb)}>{verified?<ShieldCheck size={13}/>:<Users size={13}/>} {verified?(language==="en"?uiCopy.u_fc8e01b13b:uiCopy.u_fc8e01b13b):(language==="en"?uiCopy.u_28fecc39e8:uiCopy.u_28fecc39e8)}</span>;
}