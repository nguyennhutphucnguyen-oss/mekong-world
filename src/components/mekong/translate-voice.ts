import { useEffect, useRef, useState } from "react";
import { pickVoice, speechLang } from "./voice-match";
interface RecognitionResult { isFinal:boolean; 0?:{transcript:string}; }
interface RecognitionEvent { results:ArrayLike<RecognitionResult>; }
interface Recognition {lang:string;continuous:boolean;interimResults:boolean;onresult:((event:RecognitionEvent)=>void)|null;onerror:(()=>void)|null;onend:(()=>void)|null;start:()=>void;abort:()=>void;}
interface VoiceWindow extends Window {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition;}
export function useTranslateVoice(onText:(text:string,final:boolean)=>void) {
 const [recognitionAvailable,setAvailable]=useState(false),[voices,setVoices]=useState<SpeechSynthesisVoice[]>([]),[listening,setListening]=useState(false),[error,setError]=useState(""),[speaking,setSpeaking]=useState<string|null>(null);
 const recognition=useRef<Recognition|null>(null),callback=useRef(onText);callback.current=onText;
 useEffect(()=>{const w:VoiceWindow=window;setAvailable(!!(w.SpeechRecognition??w.webkitSpeechRecognition));const speech=window.speechSynthesis;const update=()=>setVoices(speech?.getVoices()??[]);update();speech?.addEventListener("voiceschanged",update);return ()=>{if(pending.current!==null)window.clearTimeout(pending.current);recognition.current?.abort();speech?.cancel();speech?.removeEventListener("voiceschanged",update);};},[]);
 function stop(){recognition.current?.abort();setListening(false);window.speechSynthesis?.cancel();setSpeaking(null);}
 function start(language:string){language=speechLang(language);const w:VoiceWindow=window;const Constructor=w.SpeechRecognition??w.webkitSpeechRecognition;if(!Constructor){setError("Speech recognition is unavailable in this browser.");return;}stop();const r=new Constructor();r.lang=language;r.continuous=false;r.interimResults=true;r.onresult=e=>{const all=Array.from(e.results);const text=all.map(r=>r[0]?.transcript??"").join(" ").trim();if(text)callback.current(text,all.every(r=>r.isFinal));};r.onerror=()=>{setError("Speech recognition could not complete. Type instead.");setListening(false);};r.onend=()=>setListening(false);recognition.current=r;setError("");setListening(true);try{r.start();}catch{setListening(false);setError("Microphone unavailable. Type instead.");}}
 const pending=useRef<number|null>(null);
 function currentVoices(){const live=window.speechSynthesis?.getVoices()??[];return live.length?live:voices;}
 /** True when the device can read this language: a matching voice, or a voice list not yet loaded (the OS picks by lang). */
 function hasVoice(language:string){if(typeof window==="undefined"||!window.speechSynthesis)return false;const list=currentVoices();return !list.length||!!pickVoice(list,language);}
 function speak(text:string,language:string,id=language,rate=0.95){const synth=window.speechSynthesis;if(!synth){setError("Speech playback is unavailable in this browser.");return;}if(pending.current!==null)window.clearTimeout(pending.current);if(speaking===id){synth.cancel();setSpeaking(null);return;}
  const voice=pickVoice(currentVoices(),language);
  synth.cancel();setError("");setSpeaking(id);
  // Chrome/Android drop an utterance queued in the same tick as cancel(), which made the second language (e.g. Vietnamese after English) silent.
  pending.current=window.setTimeout(()=>{pending.current=null;const u=new SpeechSynthesisUtterance(text);u.lang=voice?.lang.replace("_","-")??speechLang(language);if(voice)u.voice=voice;u.rate=rate;const done=()=>setSpeaking(c=>c===id?null:c);u.onend=done;u.onerror=e=>{done();if(e.error!=="interrupted"&&e.error!=="canceled")setError("No device voice could read this language. Install it in your device's text-to-speech settings.");};if(synth.paused)synth.resume();synth.speak(u);},120);}
 return {recognitionAvailable,voices,listening,speaking,error,start,stop,speak,hasVoice};
}
