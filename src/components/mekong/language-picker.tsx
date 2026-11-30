import { LANGUAGES, languageSchema, type TranslationLanguage } from "@/lib/mekong/languages";
import { useState } from "react";
import { Check,ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover,PopoverContent,PopoverTrigger } from "@/components/ui/popover";
import { Command,CommandInput,CommandList,CommandEmpty,CommandGroup,CommandItem } from "@/components/ui/command";
export function LanguagePicker({value,onChange,label}:{value:TranslationLanguage;onChange:(value:TranslationLanguage)=>void;label:string}) {
 const [open,setOpen]=useState(false);
 return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><Button variant="outline" role="combobox" aria-label={label} aria-expanded={open} className="justify-between min-w-0 w-full"><span className="truncate">{LANGUAGES.find(l=>l.code===value)?.name}</span><ChevronsUpDown size={14}/></Button></PopoverTrigger><PopoverContent className="p-0 w-64 max-w-[90vw]"><Command><CommandInput placeholder={label}/><CommandList><CommandEmpty>No matching language</CommandEmpty><CommandGroup>{LANGUAGES.map(l=><CommandItem key={l.code} value={`${l.code} ${l.name}`} onSelect={()=>{const parsed=languageSchema.safeParse(l.code);if(parsed.success)onChange(parsed.data);setOpen(false);}}><span className="flex-1">{l.name}</span>{value===l.code&&<Check size={14}/>}</CommandItem>)}</CommandGroup></CommandList></Command></PopoverContent></Popover>;
}
