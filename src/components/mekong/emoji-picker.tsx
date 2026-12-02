import { lazy, Suspense, useEffect, useRef, useState, type RefObject, type ReactNode } from "react";
import { Smile, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { insertEmojiAtCaret, resizeEmojiSheet } from "@/lib/mekong/emoji";
import { useMekong } from "./context";

const Panel = lazy(() => import("./emoji-picker-panel"));
export function EmojiPicker({ onSelect, beforeOpen, restoreFocus, disabled = false, more = false, className, children }: { onSelect: (emoji: string) => void; beforeOpen?: (() => void) | undefined; restoreFocus?: (() => void) | undefined; disabled?: boolean; more?: boolean; className?: string; children?: ReactNode }) {
  const { language } = useMekong(), en = language === "en";
  const [open, setOpen] = useState(false), [phone, setPhone] = useState(false);
  const sheet = useRef<HTMLDivElement>(null), drag = useRef<{ y: number; height: number } | null>(null);
  useEffect(() => {
    if (!open || !phone) return;
    const viewport = window.visualViewport;
    const sync = () => { const element = sheet.current; if (!element) return; element.style.setProperty("--emoji-keyboard-inset", `${Math.max(0, window.innerHeight - (viewport?.height ?? window.innerHeight) - (viewport?.offsetTop ?? 0))}px`); element.style.setProperty("--emoji-sheet-max", `${(viewport?.height ?? window.innerHeight) * .8}px`); };
    sync(); viewport?.addEventListener("resize", sync); viewport?.addEventListener("scroll", sync);
    return () => { viewport?.removeEventListener("resize", sync); viewport?.removeEventListener("scroll", sync); };
  }, [open, phone]);
  useEffect(() => { const query = window.matchMedia("(max-width: 639px)"); const sync = () => setPhone(query.matches); sync(); query.addEventListener("change", sync); return () => query.removeEventListener("change", sync); }, []);
  const change = (value: boolean) => { if (value) beforeOpen?.(); setOpen(value); };
  const trigger = <Button type="button" variant="ghost" size="icon" className={className} disabled={disabled} title={en ? "Emoji" : "Biểu tượng cảm xúc"} aria-label={more ? en ? "More reactions" : "Thêm cảm xúc" : en ? "Emoji" : "Biểu tượng cảm xúc"} onPointerDown={e => { beforeOpen?.(); if (restoreFocus) e.preventDefault(); }}>{children ?? (more ? <Plus size={20}/> : <Smile size={20}/>)}</Button>;
  const panel = <Suspense fallback={<p role="status">{en ? "Loading emoji…" : "Đang tải emoji…"}</p>}><Panel en={en} onSelect={onSelect}/></Suspense>;
  if (phone) return <Sheet modal={false} open={open} onOpenChange={change}><span onClick={() => { if (!disabled) change(true); }}>{trigger}</span><SheetContent ref={sheet} side="bottom" className="emoji-picker-sheet" aria-describedby={undefined} onOpenAutoFocus={e => e.preventDefault()} onFocusOutside={e => e.preventDefault()} onCloseAutoFocus={e => { if (restoreFocus) { e.preventDefault(); restoreFocus(); } }}>
    <Button type="button" variant="ghost" className="emoji-sheet-grab" aria-label={en ? "Resize emoji picker" : "Đổi chiều cao bảng emoji"} onPointerDown={e => { const element = sheet.current; if (!element) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); drag.current = { y: e.clientY, height: element.getBoundingClientRect().height }; }} onPointerMove={e => { const start = drag.current, element = sheet.current; if (!start || !element) return; const result = resizeEmojiSheet(start.height, e.clientY - start.y, window.visualViewport?.height ?? window.innerHeight); element.style.setProperty("--emoji-sheet-height", `${result.height}px`); }} onPointerUp={e => { const start = drag.current; drag.current = null; if (start && resizeEmojiSheet(start.height, e.clientY - start.y, window.visualViewport?.height ?? window.innerHeight).close) change(false); }} onPointerCancel={() => { drag.current = null; }}><span/></Button>
    <SheetTitle className="sr-only">{en ? "Emoji" : "Biểu tượng cảm xúc"}</SheetTitle>{panel}</SheetContent></Sheet>;
  return <Popover open={open} onOpenChange={change}><PopoverTrigger asChild>{trigger}</PopoverTrigger><PopoverContent className="emoji-picker-popover" align="start" onOpenAutoFocus={e => e.preventDefault()} onFocusOutside={e => { if (restoreFocus) e.preventDefault(); }} onCloseAutoFocus={e => { if (restoreFocus) { e.preventDefault(); restoreFocus(); } }}>{panel}</PopoverContent></Popover>;
}

export function EmojiInsertButton({ editor, onChange, ...props }: { editor: RefObject<HTMLTextAreaElement | HTMLInputElement | null>; onChange: (value: string) => void; className?: string }) {
  const selection = useRef({ start: 0, end: 0 });
  const capture = () => { const el = editor.current; if (el) selection.current = { start: el.selectionStart ?? el.value.length, end: el.selectionEnd ?? el.value.length }; };
  return <EmojiPicker {...props} beforeOpen={capture} restoreFocus={() => editor.current?.focus({ preventScroll: true })} onSelect={emoji => {
    const el = editor.current; if (!el) return;
    const result = insertEmojiAtCaret(el.value, emoji, selection.current.start, selection.current.end, el.maxLength < 0 ? Infinity : el.maxLength);
    selection.current = { start: result.caret, end: result.caret };
    // Set the native value before the controlled update, so selection survives React's commit.
    el.value = result.value; onChange(result.value); el.focus({ preventScroll: true }); el.setSelectionRange(result.caret, result.caret);
  }}/>;
}

/** Used by all media/forum composers without duplicating emoji logic. */
export function EmojiTextarea(props: React.ComponentProps<typeof Textarea>) {
  const editor = useRef<HTMLTextAreaElement>(null);
  return <div className="emoji-textarea-wrap"><Textarea {...props} ref={editor}/><EmojiInsertButton editor={editor} onChange={value => { const el = editor.current; if (el) props.onChange?.({ target: el, currentTarget: el } as React.ChangeEvent<HTMLTextAreaElement>); }}/></div>;
}