import type {SupabaseClient} from "@supabase/supabase-js";
import type {Database} from "@/integrations/supabase/types";
import {ownsProfilePath} from "./validation";
/** Caller identity comes exclusively from authenticated middleware; storage is never browser-public. */
export async function saveOwnedCover(db:SupabaseClient<Database>,owner:string,path:string|null) {
 const current=await db.from("profiles").select("cover_path,avatar_path").eq("id",owner).single();
 if(current.error)throw new Error("Cover unavailable");
 const old=current.data.cover_path;
 let write=db.from("profiles").update({cover_path:path}).eq("id",owner);
 write=old?write.eq("cover_path",old):write.is("cover_path",null);
 const saved=await write.select("cover_path").single();
 if(saved.error){
  // A rejected save must not leave a newly admitted, unreferenced cover behind.
  if(path&&path!==old&&path!==current.data.avatar_path){
   const references=await db.from("profiles").select("cover_path,avatar_path").eq("id",owner).single();
   if(!references.error&&references.data.cover_path!==path&&references.data.avatar_path!==path){
    const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
    const admitted=await supabaseAdmin.from("media_upload_admissions").select("id").eq("user_id",owner).eq("bucket","profile-media").eq("path",path).eq("state","ready").maybeSingle();
    if(admitted.data)await supabaseAdmin.storage.from("profile-media").remove([path]);
   }
  }
  throw new Error(saved.error.code==="PGRST116"?"COVER_CHANGED":"Cover save failed");
 }
 let cleanupPending=false;
 if(old&&old!==path&&old!==current.data.avatar_path&&ownsProfilePath(old,owner)) {
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const stillUsed=await db.from("profiles").select("cover_path,avatar_path").eq("id",owner).single();
  if(stillUsed.error)cleanupPending=true;
  else if(stillUsed.data.cover_path!==old&&stillUsed.data.avatar_path!==old) {
   const removed=await supabaseAdmin.storage.from("profile-media").remove([old]);cleanupPending=!!removed.error;
  }
 }
 const {signProfileMedia}=await import("./media.server");
 const urls=path?await signProfileMedia([{ownerId:owner,path}]):{};
 return {path,coverUrl:path?urls[path]??null:null,cleanupPending};
}