import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { conversationSchema, contentTranslationSchema, languageSchema } from "./languages";
export const getLanguagePreferences=createServerFn({method:"GET"}).middleware([requireActiveAccount]).handler(async({context})=>{const r=await context.supabase.from("member_language_preferences").select("language_code,auto_translate").eq("user_id",context.userId).maybeSingle();if(r.error)throw new Error("Language preferences unavailable");return r.data;});
export const saveLanguagePreferences=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>z.object({language:languageSchema,automatic:z.boolean()}).parse(i)).handler(async({data,context})=>{const r=await context.supabase.rpc("save_language_preferences",{_language:data.language,_automatic:data.automatic});if(r.error)throw new Error("Language preference could not be saved");return true;});
export const translateConversation=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>conversationSchema.parse(i)).handler(async({data})=>{setResponseHeader("Cache-Control","no-store");if(data.source===data.target)return {text:data.text,detected:data.source};const {translateDetect}=await import("./translation.server");return translateDetect(data.text,data.target,data.source);});
export const getCachedContentTranslation=createServerFn({method:"POST"}).inputValidator(i=>contentTranslationSchema.parse(i)).handler(async({data})=>{
 setResponseHeader("Cache-Control","no-store");const url=process.env["SUPABASE_URL"],key=process.env["SUPABASE_PUBLISHABLE_KEY"];if(!url||!key)throw new Error("Translation unavailable");
 const {publicTranslationSource}=await import("./translation-content.server");const source=await publicTranslationSource(data,url,key);
 // Privileged cache is only read after verifying the source through public RLS. Never accepts conversation text.
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");const r=await supabaseAdmin.from("content_translation_cache").select("translated_text,created_at").eq("cache_key",source.key).gt("expires_at",new Date().toISOString()).maybeSingle();
 return r.data?.translated_text?{text:r.data.translated_text,createdAt:r.data.created_at}:null;
});
export const translatePublicContent=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>contentTranslationSchema.parse(i)).handler(async({data})=>{
 setResponseHeader("Cache-Control","no-store");const url=process.env["SUPABASE_URL"],key=process.env["SUPABASE_PUBLISHABLE_KEY"];if(!url||!key)throw new Error("Translation unavailable");
 const {publicTranslationSource}=await import("./translation-content.server");const source=await publicTranslationSource(data,url,key);
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");const cached=await supabaseAdmin.from("content_translation_cache").select("translated_text,created_at").eq("cache_key",source.key).gt("expires_at",new Date().toISOString()).maybeSingle();if(cached.data?.translated_text)return {text:cached.data.translated_text,createdAt:cached.data.created_at};
 const lease=await supabaseAdmin.rpc("reserve_content_translation",{_key:source.key,_target:data.target,_model:"openai/gpt-6-astra"});if(lease.error||!lease.data)throw new Error("Translation is being prepared. Try again shortly.");
 const {translateText}=await import("./translation.server");const text=await translateText(source.text,data.target);
 const current=await publicTranslationSource(data,url,key);if(current.key!==source.key)throw new Error("Original content changed. Request a fresh translation.");
 const now=new Date().toISOString();const saved=await supabaseAdmin.from("content_translation_cache").update({translated_text:text,created_at:now}).eq("cache_key",source.key);if(saved.error)throw new Error("Translation cache unavailable");return {text,createdAt:now};
});
