import {createServerFn} from "@tanstack/react-start";
import {z} from "zod";
import {requireActiveAccount} from "./account-middleware";
import {coverPathAllowed} from "./profile-cover";
export const saveProfileCover=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(input=>z.object({path:z.string().max(300).nullable()}).strict().parse(input)).handler(async({data,context})=>{
 if(data.path&&!coverPathAllowed(data.path,context.userId))throw new Error("Use your own cover image");
 const {saveOwnedCover}=await import("./profile-cover.server");
 return saveOwnedCover(context.supabase,context.userId,data.path);
});