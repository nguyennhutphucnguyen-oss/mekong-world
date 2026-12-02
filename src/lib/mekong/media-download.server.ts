import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { readAttachments } from "./feedback-validation";
export async function authorizedDownload(db: SupabaseClient<Database>,data:{postId:string;index:number}) {
 const permission=await db.rpc("public_download_permission",{_post:data.postId});
 if(permission.error||!permission.data)throw new Error("The author has not permitted this download");
 const row=await db.from("posts").select("id,media_path,media_type,attachments,photo_provenance,profiles!posts_user_id_fkey(username,handle:public_handle)").eq("id",data.postId).single();
 if(row.error)throw new Error("Original unavailable");
 const attachments=readAttachments(row.data.attachments),media=attachments.length?attachments[data.index]:data.index===0?{path:row.data.media_path,type:row.data.media_type}:null;
 if(!media?.path)throw new Error("Media unavailable");
 const {signAuthorizedMedia}=await import("./media.server"),url=await signAuthorizedMedia(media.path);
 const p=row.data.photo_provenance,provenance=p&&typeof p==="object"&&!Array.isArray(p)?p:{};
 return {url,type:media.type,postId:row.data.id,author:typeof provenance["credit"]==="string"&&provenance["credit"]?provenance["credit"]:row.data.profiles?.username??"MEKONG WORLD contributor",license:typeof provenance["license"]==="string"&&provenance["license"]?provenance["license"]:"Author permission for attributed lawful reuse; no endorsement or reward rights.",source:typeof provenance["source_url"]==="string"?provenance["source_url"]:""};
}
