import { UI_COPY } from "@/lib/mekong/ui-copy";
import { sc } from "@/lib/mekong/share-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { FeedbackComposer } from "@/components/mekong/feedback-composer";
import { ShareComposer } from "@/components/mekong/share-composer";
import { SimpleMomentComposer } from "@/components/mekong/simple-moment-composer";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getEditableFeedback } from "@/lib/mekong/feedback.functions";
import { useMekong } from "@/components/mekong/context";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/create")({
  validateSearch: z.object({ place: z.string().optional(), name: z.string().optional(), edit: z.string().optional(), repost: z.uuid().optional(), kind: z.enum(["share", "moment"]).optional(), reshare: z.uuid().optional(), focus: z.enum(["image", "feeling", "link"]).optional() }),
  head: () => pageHead(UI_COPY.en.u_f4365b90d5, "Share a photo or short video with optional captions, private capture-location suggestions and real safety moderation."),
  component: Create,
});
function Create(){
 const uiCopy = useUiCopy();
const search=Route.useSearch(),navigate=Route.useNavigate(),{user,language}=useMekong(),get=useServerFn(getEditableFeedback);const q=useQuery({queryKey:["private","create-kind",user?.id,search.edit],queryFn:()=>get({data:search.edit??""}),enabled:!!user&&!!search.edit});if(search.edit&&user&&q.isPending)return <p className="page-width py-12">{uiCopy.u_577a1d5910}</p>;const share=search.kind==="share"||!!search.reshare;const chooser=!search.place&&!search.name&&!search.edit&&!search.repost?<div className="create-kind-switch page-width" role="tablist">{([["moment",sc(language==="en", "s_bdada771")],["share",sc(language==="en", "s_5a95a425")]] as const).map(([k,l])=><button key={k} type="button" role="tab" aria-selected={(share?"share":"moment")===k} onClick={()=>void navigate({search:k==="share"?{kind:"share"}:{},replace:true})}>{l}</button>)}</div>:null;if(share)return <>{chooser}<ShareComposer edit={search.edit} reshare={search.reshare} focus={search.focus}/></>;return search.place||search.name||(search.edit&&q.data&&!q.data.is_simple_moment)?<FeedbackComposer {...search}/>:<>{chooser}<SimpleMomentComposer edit={search.edit} repost={search.repost}/></>;}
