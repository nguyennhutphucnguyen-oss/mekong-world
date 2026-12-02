import {createServerFn} from "@tanstack/react-start";
import {inlineEditSchema,editCaptionLimit} from "./inline-edit";
import {requireActiveAccount} from "./account-middleware";
import {FORUM_FILE_TYPES} from "./forum-validation";
import {ownsProfilePath} from "./validation";
import {postSelect} from "./post-select";
export const saveInlinePostEdit=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(input=>inlineEditSchema.parse(input)).handler(async({data,context})=>{
 const original=await context.supabase.from("posts").select("id,revision,is_gallery,is_simple_moment,is_flow,audience,forum_country,poll").eq("id",data.id).eq("user_id",context.userId).single();
 if(original.error||original.data.revision!==data.revision)throw new Error("Post changed or unavailable; reload before editing");
 if(data.body.length>editCaptionLimit(original.data))throw new Error("Caption is too long for this post type");
 for(const item of data.media){if(!ownsProfilePath(item.path,context.userId))throw new Error("Use your own media");const media=await context.supabase.storage.from("community-media").download(item.path),spec=media.data?FORUM_FILE_TYPES[media.data.type]:null;if(media.error||!media.data||!spec||spec.type!==item.type||media.data.size>20*1024*1024||(original.data.is_gallery&&item.type!=="image"))throw new Error("Invalid photo or video");}
 // SQL accepts nullable country/place parameters; generated RPC argument types omit nullable scalars.
 const args={_post:data.id,_revision:data.revision,_body:data.body,_media:data.media,_feeling:data.feeling,_audience:data.audience,_country:data.country as string,_locality:data.locality,_place:data.place_id as string,_visibility:data.visibility,_poll:data.poll};
 const result=await context.supabase.rpc("edit_post_inline",args);
 if(result.error||!result.data[0])throw new Error(result.error?.message??"Could not save edits");
 const {moderateSubmission}=await import("./submission-moderation.server");const moderation=await moderateSubmission(context.supabase,context.userId,"post",data.id);
 const post=await context.supabase.from("posts").select(postSelect).eq("id",data.id).eq("user_id",context.userId).single();if(post.error)throw new Error("Saved edits could not be read back");return {post:post.data,...moderation};
});