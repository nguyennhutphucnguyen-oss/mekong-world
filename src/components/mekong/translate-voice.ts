import { useEffect, useRef, useState } from "react";
import { pickVoice } from "./voice-match";
interface RecognitionResult { isFinal:boolean; 0?:{transcript:string}; }
interface RecognitionEvent { results:ArrayLike<RecognitionResult>; }
interface Recognition {lang:string;continuous:boolean;interimResults:boolean;onresult:((event:RecognitionEvent)=>void)|null;onerror:(()=>void)|null;onend:(()=>void)|null;start:()=>void;abort:()=>void;}
interface VoiceWindow extends Window {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition;}
export function useTranslateVoice(onText:(text:string)=>void) {
 const [recognitionAvailable,setAvailable]=useState(false),[voices,setVoices]=useState<SpeechSynthesisVoice[]>([]),[listening,setListening]=useState(false),[error,setError]=useState(""),[speaking,setSpeaking]=useState<string|null>(null);
 const recognition=useRef<Recognition|null>(null),callback=useRef(onText);callback.current=onText;
 useEffect(()=>{const w:VoiceWindow=window;setAvailable(!!(w.SpeechRecognition??w.webkitSpeechRecognition));const speech=window.speechSynthesis;const update=()=>setVoices(speech?.getVoices()??[]);update();speech?.addEventListener("voiceschanged",update);return ()=>{recognition.current?.abort();speech?.cancel();speech?.removeEventListener("voiceschanged",update);};},[]);
 function stop(){recognition.current?.abort();setListening(false);window.speechSynthesis?.cancel();setSpeaking(null);}
 function start(language:string){const w:VoiceWindow=window;const Constructor=w.SpeechRecognition??w.webkitSpeechRecognition;if(!Constructor){setError("Speech recognition is unavailable in this browser.");return;}stop();const r=new Constructor();r.lang=language;r.continuous=false;r.interimResults=false;r.onresult=e=>{const text=Array.from(e.results).filter(r=>r.isFinal).map(r=>r[0]?.transcript??"").join(" ");if(text)callback.current(text);};r.onerror=()=>{setError("Speech recognition could not complete. Type instead.");setListening(false);};r.onend=()=>setListening(false);recognition.current=r;setError("");setListening(true);try{r.start();}catch{setListening(false);setError("Microphone unavailable. Type instead.");}}
 function hasVoice(language:string){return !!pickVoice(voices,language);}
 function speak(text:string,language:string,id=language){const synth=window.speechSynthesis;if(!synth){setError("Speech playback is unavailable in this browser.");return;}if(speaking===id){synth.cancel();setSpeaking(null);return;}const voice=pickVoice(voices,language);if(!voice){setError("No device voice is installed for this language.");return;}synth.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=voice.lang;u.voice=voice;u.onend=()=>setSpeaking(c=>c===id?null:c);u.onerror=()=>setSpeaking(c=>c===id?null:c);setError("");setSpeaking(id);synth.speak(u);}
 return {recognitionAvailable,voices,listening,speaking,error,start,stop,speak,hasVoice};
}
