import { publicDatabase } from "./public-db.server";
import type { z } from "zod";
import { contentTranslationSchema, TRANSLATION_VERSION } from "./languages";
export async function publicTranslationSource(input:z.infer<typeof contentTranslationSchema>,url:string,key:string) {
 const db=publicDatabase(url,key);let text="";
 if(input.kind==="post"){const r=await db.from("posts").select("body").eq("id",input.id).eq("status","published").eq("is_draft",false).maybeSingle();text=r.data?.body??"";}
 if(input.kind==="comment"){const r=await db.from("comments").select("body,posts!comments_post_id_fkey(status,is_draft)").eq("id",input.id).eq("status","published").maybeSingle();if(r.data?.posts?.status==="published"&&!r.data.posts.is_draft)text=r.data.body;}
 if(input.kind==="place"){const r=await db.from("places").select("description").eq("id",input.id).eq("is_published",true).is("deleted_at",null).maybeSingle();text=r.data?.description??"";}
 if(input.kind==="guide"){const r=await db.from("travel_references").select("body").eq("id",input.id).eq("active",true).gte("expires_at",new Date().toISOString().slice(0,10)).maybeSingle();text=r.data?.body??"";}
 if(input.kind==="alert"){const r=await db.from("travel_safety_alerts").select("title,summary").eq("id",input.id).eq("active",true).gt("expires_at",new Date().toISOString()).maybeSingle();text=r.data?`${r.data.title}\n${r.data.summary}`:"";}
 if(input.kind==="chat"){const r=await db.from("country_chat_messages").select("body").eq("id",input.id).eq("status","published").maybeSingle();text=r.data?.body??"";}
 if(!text.trim())throw new Error("Public content unavailable for translation");
 const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify([TRANSLATION_VERSION,input.kind,input.id,input.target,text])));
 return {text,key:Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("")};
}
