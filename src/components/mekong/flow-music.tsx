import { useEffect,useRef,useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Play,Pause,Volume2,VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { getFlowMusicUrl } from "@/lib/mekong/flow.functions";
import { musicSelectionSchema,validMusicSegment } from "@/lib/mekong/flow";
import type { z } from "zod";
import type { MusicTrack } from "@/lib/mekong/flow.queries";
export type MusicSelection=z.infer<typeof musicSelectionSchema>;
export const NO_MUSIC:MusicSelection={track_id:null,start:0,end:15,volume:.5,muted:false};
export function MusicAudio({track,selection,playing,muted}:{track:MusicTrack;selection:MusicSelection;playing:boolean;muted:boolean}){
 const get=useServerFn(getFlowMusicUrl);const q=useQuery({queryKey:["flow-music-url",track.id],queryFn:()=>get({data:track.id}),enabled:playing&&!muted,staleTime:240000,retry:false});const ref=useRef<HTMLAudioElement|null>(null);
 useEffect(()=>{const a=ref.current;if(!a)return;a.volume=selection.volume;a.muted=muted||selection.muted;if(playing&&!a.muted&&q.data){a.currentTime=selection.start;void a.play().catch(()=>{});}else a.pause();return ()=>a.pause();},[playing,muted,q.data,selection.start,selection.volume,selection.muted]);
 return q.data?<audio ref={ref} src={q.data} preload="none" onTimeUpdate={()=>{const a=ref.current;if(a&&a.currentTime>=Math.min(selection.end,track.duration)){a.currentTime=selection.start;void a.play().catch(()=>{});}}} onEnded={()=>{const a=ref.current;if(a&&playing){a.currentTime=selection.start;void a.play().catch(()=>{});}}}/>:null;
}
export function FlowMusic({tracks,value,onChange}:{tracks:MusicTrack[];value:MusicSelection;onChange:(v:MusicSelection)=>void}){
 const [preview,setPreview]=useState(false);const track=tracks.find(t=>t.id===value.track_id);
 useEffect(()=>{setPreview(false);},[value.track_id]);
 return <fieldset className="flow-music-editor"><legend>Mekong Music</legend>{!tracks.length?<p className="text-sm text-muted-foreground">Music temporarily disabled · no verified licensed tracks available.</p>:<><select aria-label="Music track" className="field-select" value={value.track_id??""} onChange={e=>{const t=tracks.find(t=>t.id===e.target.value);onChange(t?{...value,track_id:t.id,start:0,end:Math.min(15,t.duration)}:{...NO_MUSIC});}}><option value="">No added music</option>{tracks.map(t=><option value={t.id} key={t.id}>{t.title} · {t.author} · {t.moods.join(", ")}</option>)}</select>{track&&<><div className="flex items-center gap-3"><Button type="button" variant="outline" size="icon" aria-label="Preview selected music" onClick={()=>setPreview(!preview)}>{preview?<Pause/>:<Play/>}</Button><label className="flex items-center gap-2 text-sm"><Switch checked={value.muted} onCheckedChange={muted=>onChange({...value,muted})} aria-label="Mute added music"/>{value.muted?<VolumeX size={16}/>:<Volume2 size={16}/>}</label></div><div className="grid grid-cols-2 gap-3"><label className="field">Start (seconds)<input className="field-select" aria-label="Music trim start" type="number" min={0} max={track.duration-1} step=".1" value={value.start} onChange={e=>{const start=Number(e.target.value);onChange({...value,start,end:Math.min(track.duration,Math.max(start+1,value.end),start+60)});}}/></label><label className="field">End (seconds)<input className="field-select" aria-label="Music trim end" type="number" min={value.start+1} max={Math.min(track.duration,value.start+60)} step=".1" value={value.end} onChange={e=>onChange({...value,end:Number(e.target.value)})}/></label></div><label className="field">Added music volume<Slider aria-label="Added music volume" value={[value.volume]} min={0} max={1} step={.05} onValueChange={v=>onChange({...value,volume:v[0]??.5})}/></label>{!validMusicSegment(value,track.duration)&&<p role="alert">Choose a valid segment within this track.</p>}<p className="text-xs text-muted-foreground">{track.title} · {track.author} · <a className="underline" href={track.source_url} target="_blank" rel="noopener noreferrer">Original source</a> · <a className="underline" href={track.license_url} target="_blank" rel="noopener noreferrer">{track.license}</a></p><MusicAudio track={track} selection={value} playing={preview} muted={false}/></>}</>}</fieldset>;
}
