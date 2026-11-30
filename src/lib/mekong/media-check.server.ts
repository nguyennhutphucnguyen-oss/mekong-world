import { captureTimestampSignal } from "./fraud";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import jpeg from "jpeg-js";
import { decode as decodePng, hasPngSignature } from "fast-png";
import exifr from "exifr";
import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { MEDIA_POLICY_VERSION, MEDIA_AUTHENTICITY_POLICY, mediaAssessmentSchema, mediaDecision, differenceHash, type MediaAssessment } from "./media-trust";
import { assessVideo } from "./video-safety.server";
type DB = SupabaseClient<Database>;
const tagsSchema = z.object({ Make: z.string().optional(), Model: z.string().optional(), Software: z.string().optional(), DateTimeOriginal: z.union([z.date(),z.string()]).optional() });
export async function fingerprintMedia(blob: Blob) {
  if (blob.size > 20*1024*1024) throw new Error("Media exceeds 20 MB");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const sha256 = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),b => b.toString(16).padStart(2,"0")).join("");
  const metadata: { capture_metadata: boolean; camera: string; editing_software: string; decoder: string; timestamp_signal: string } = { capture_metadata:false,camera:"",editing_software:"",decoder:"unavailable",timestamp_signal:"absent" };
  let perceptual_hash: string | null = null, width: number | null = null, height: number | null = null;
  const video = blob.type.startsWith("video/");
  if (!video) {
    try { const parsed: unknown = await exifr.parse(bytes,{pick:["Make","Model","Software","DateTimeOriginal"],gps:false}); const t=tagsSchema.safeParse(parsed); if(t.success){metadata.capture_metadata=!!t.data.DateTimeOriginal;metadata.timestamp_signal=captureTimestampSignal(t.data.DateTimeOriginal,Date.now());metadata.camera=[t.data.Make,t.data.Model].filter(Boolean).join(" ").slice(0,120);metadata.editing_software=(t.data.Software??"").slice(0,120);} } catch { /* Metadata absence is not a rejection. */ }
    try {
      if (bytes[0]===255 && bytes[1]===216) { const image=jpeg.decode(bytes,{useTArray:true,maxResolutionInMP:8,maxMemoryUsageInMB:64,tolerantDecoding:false}); width=image.width;height=image.height;perceptual_hash=differenceHash({...image,channels:4});metadata.decoder="jpeg"; }
      else if (hasPngSignature(bytes)) {
        const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength); const w=view.getUint32(16),h=view.getUint32(20);
        if (w*h>8000000 || w<9 || h<8) throw new Error("Image outside safe local decode limit");
        // Animated PNG must not be mistaken for a single inspected image.
        if (new TextDecoder("latin1").decode(bytes).includes("acTL")) throw new Error("Animated PNG needs frame checks");
        const image=decodePng(bytes,{checkCrc:true});if(image.palette)throw new Error("Indexed PNG needs expanded pixel checks");
        width=image.width;height=image.height;perceptual_hash=differenceHash(image);metadata.decoder="png";
      }
    } catch { metadata.decoder="unavailable"; }
  }
  return { sha256, perceptual_hash, width, height, metadata, media_type: video ? "video" : "image" };
}
async function assessImage(imageUrl: string, metadata: unknown): Promise<MediaAssessment> {
  try {
    const result=await generateResponse({model:"openai/gpt-6-astra",instructions:MEDIA_AUTHENTICITY_POLICY,reasoning:{effort:"low"},max_output_tokens:1600,
      input:[{role:"user",content:[{type:"input_text",text:JSON.stringify({metadata})},{type:"input_image",image_url:imageUrl,detail:"auto"}]}],
      text:{format:{type:"json_schema",name:"media_trust",strict:true,schema:{type:"object",additionalProperties:false,required:["safety","authenticity","reason"],properties:{safety:{type:"string",enum:["approve","reject","review"]},authenticity:{type:"string",enum:["likely_real","generated","deceptive","uncertain"]},reason:{type:"string"}}}}}});
    if(result.status!=="completed")throw new Error("Incomplete check");
    const text=result.output.flatMap(i=>i.type==="message"?i.content.flatMap(c=>c.type==="output_text"?[c.text]:[]):[]).join("");return mediaAssessmentSchema.parse(JSON.parse(text));
  } catch(error) { console.warn("Media AI check unavailable",error instanceof GatewayError?{code:error.code,outcome:error.outcome,ids:error.ids}:{code:"invalid_or_failed_check"});return {safety:"review",authenticity:"uncertain",reason:"AI media check unavailable or incomplete. Media remains private; no automatic retry."}; }
}
export async function checkSharedMedia(db: DB, input: { bucket:"community-media"|"place-media";path:string;userId:string;entityId:string;entityType:"post"|"place";revision:number;source:string;type:"image"|"video";retry?:boolean }) {
  const download=await db.storage.from(input.bucket).download(input.path);
  if(download.error||!download.data)throw new Error("Uploaded media unavailable");
  const f=await fingerprintMedia(download.data);
  if(f.media_type!==input.type)throw new Error("Media type mismatch");
  const {supabaseAdmin:admin}=await import("@/integrations/supabase/client.server");
  const now=new Date().toISOString();
  const inserted=await admin.from("media_assets").insert({...f,policy_version:MEDIA_POLICY_VERSION,lease_until:new Date(Date.now()+120000).toISOString()}).select("*").single();
  if(inserted.error && inserted.error.code!=="23505")throw new Error("Media cache unavailable");
  let asset=inserted.data ?? (await admin.from("media_assets").select("*").eq("sha256",f.sha256).single()).data;
  if(!asset)throw new Error("Media cache unavailable");
  const matches=await admin.rpc("find_media_duplicates",{_sha:f.sha256,_ph:f.perceptual_hash ?? "0".repeat(64),_entity:input.entityId});
  if(matches.error)throw new Error("Duplicate checks unavailable");
  const relevant=(matches.data??[]).filter(m=>m.duplicate_kind==="exact"||f.perceptual_hash!==null);
  const duplicate_kind=relevant.some(m=>m.duplicate_kind==="exact")?"exact":relevant.length?"near":"none";
  const duplicate_count=relevant.reduce((n,m)=>n+Number(m.duplicate_count),0);
  let claimed=!!inserted.data;
  if(!claimed && input.retry && asset.safety==="review" && asset.checked_at && !asset.lease_until) {
    const lease=await admin.from("media_assets").update({lease_until:new Date(Date.now()+120000).toISOString(),safety:"unchecked",checked_at:null}).eq("sha256",f.sha256).eq("checked_at",asset.checked_at).is("lease_until",null).select("*").maybeSingle();
    if(lease.data){claimed=true;asset=lease.data;}
  }
  if(claimed) {
    let result: MediaAssessment;
    if(f.media_type==="video") {
      const video=await assessVideo(download.data);result={safety:video.safety,authenticity:video.authenticity,reason:video.reason};
      const savedEvidence=await admin.from("media_assets").update({video_evidence:video.evidence??{},ai_calls:asset.ai_calls+(video.attempted?1:0)}).eq("sha256",f.sha256);if(savedEvidence.error)throw new Error("Video evidence unavailable");
    }
    else if(!f.perceptual_hash)result={safety:"review",authenticity:"uncertain",reason:"Local image decoding unavailable for this format or resolution. Required duplicate checks incomplete; image remains private."};
    else {
      const signed=await db.storage.from(input.bucket).createSignedUrl(input.path,300);if(signed.error)throw new Error("Media preview unavailable");
      await admin.from("media_assets").update({ai_calls:asset.ai_calls+1}).eq("sha256",f.sha256);
      result=await assessImage(signed.data.signedUrl,f.metadata);
    }
    const saved=await admin.from("media_assets").update({...result,checked_at:now,lease_until:null}).eq("sha256",f.sha256).select("*").single();if(saved.error)throw new Error("Media result unavailable");asset=saved.data;
  } else { await admin.rpc("record_media_cache_hit",{_sha:f.sha256}); }
  const current=asset.policy_version===MEDIA_POLICY_VERSION;
  const decision=current?mediaDecision(asset.safety,asset.authenticity,duplicate_kind,input.source):"review";
  const reason=!current?"Media policy changed; a new check is required.":duplicate_kind!=="none"&&decision==="review"?"Possible repeated media detected. A moderator must review attribution and original-capture evidence; a match alone does not prove misuse.":asset.reason||"A media check is in progress. Media remains private.";
  const occurrence=await admin.from("media_occurrences").upsert({sha256:f.sha256,user_id:input.userId,bucket:input.bucket,path:input.path,entity_type:input.entityType,entity_id:input.entityId,revision:input.revision,source:input.source,decision,reason,duplicate_kind,duplicate_count},{onConflict:"entity_type,entity_id,path"});
  if(occurrence.error){console.warn("Media occurrence write failed",{code:occurrence.error.code});throw new Error("Media review unavailable");}
  return {decision,reason,sha256:f.sha256};
}