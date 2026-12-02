import { useRef, useState } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmojiPicker } from "./emoji-picker";
import { EmojiGlyph } from "./emoji-text";
import { CHAT_REACTIONS } from "@/lib/mekong/world-chat";
import { useMekong } from "./context";
import { commentWords } from "@/lib/mekong/comment-copy";

/** One member/one Unicode reaction across comment and chat targets. */
export function EmojiReactions({ rows, userId, disabled, onReact, compact = false }: { rows: { user_id: string; reaction: string; reaction_emoji?: string | null }[]; userId: string | undefined; disabled: boolean; onReact: (value: string | null) => void; compact?: boolean }) {
  const { language } = useMekong(), en = language === "en";
  const [quick, setQuick] = useState(false);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null), longPress = useRef(false);
  const mine = rows.find(r => r.user_id === userId), current = mine?.reaction_emoji ?? mine?.reaction;
  const counts = new Map<string, number>();
  for (const r of new Map(rows.map(row => [row.user_id, row])).values()) { const emoji = r.reaction_emoji ?? r.reaction; counts.set(emoji, (counts.get(emoji) ?? 0) + 1); }
  const choose = (emoji: string) => { setQuick(false); onReact(current === emoji ? null : emoji); };
  if (compact) return <div className="emoji-grouped-reactions compact-comment-reactions">
    <Button type="button" variant="ghost" className={current ? "is-reacted" : undefined} disabled={disabled} aria-label={en ? "Like comment" : "Thích bình luận"} aria-pressed={!!current}
      onPointerDown={() => { longPress.current = false; hold.current = setTimeout(() => { longPress.current = true; setQuick(true); }, 500); }}
      onPointerUp={() => { if (hold.current) clearTimeout(hold.current); }} onPointerCancel={() => { if (hold.current) clearTimeout(hold.current); }} onPointerLeave={() => { if (hold.current) clearTimeout(hold.current); }}
      onContextMenu={event => { event.preventDefault(); setQuick(true); }} onClick={() => { if (!longPress.current) onReact(current ? null : "❤️"); }}><Heart size={18} fill={current ? "currentColor" : "none"}/><span>{commentWords[en?"en":"vi"].like}</span>{rows.length > 0 && <span>{new Set(rows.map(row => row.user_id)).size}</span>}</Button>
    {quick && <div className="comment-reaction-picker"><Button type="button" variant="ghost" size="icon" aria-label={en ? "Close reactions" : "Đóng cảm xúc"} onClick={() => setQuick(false)}>×</Button>{[...counts].map(([emoji, count]) => <Button key={emoji} type="button" variant="ghost" disabled={disabled} aria-pressed={current === emoji} onClick={() => choose(emoji)}><EmojiGlyph emoji={emoji}/>{count}</Button>)}{CHAT_REACTIONS.map(emoji => <Button key={emoji} type="button" variant="ghost" size="icon" disabled={disabled} aria-label={emoji} onClick={() => choose(emoji)}><EmojiGlyph emoji={emoji}/></Button>)}<EmojiPicker more disabled={disabled} onSelect={choose}/></div>}
  </div>;
  return <div className="emoji-grouped-reactions">
    {[...counts].map(([emoji, count]) => <Button key={emoji} type="button" variant={current === emoji ? "secondary" : "ghost"} size="sm" disabled={disabled} aria-pressed={current === emoji} aria-label={`${emoji} ${count}`} onClick={() => choose(emoji)}><EmojiGlyph emoji={emoji}/><span>{count}</span></Button>)}
    <Button type="button" variant="ghost" size="icon" disabled={disabled} aria-label={en ? "React" : "Cảm xúc"} aria-expanded={quick} onClick={() => setQuick(v => !v)}><Heart size={18}/></Button>
    {quick && CHAT_REACTIONS.map(emoji => <Button key={emoji} type="button" variant="ghost" size="icon" disabled={disabled} aria-label={emoji} onClick={() => choose(emoji)}><EmojiGlyph emoji={emoji}/></Button>)}
    <EmojiPicker more disabled={disabled} onSelect={choose}/>
  </div>;
}