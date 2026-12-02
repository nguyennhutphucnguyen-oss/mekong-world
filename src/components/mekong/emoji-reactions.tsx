import { useState } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmojiPicker } from "./emoji-picker";
import { EmojiGlyph } from "./emoji-text";
import { CHAT_REACTIONS } from "@/lib/mekong/world-chat";
import { useMekong } from "./context";

/** One member/one Unicode reaction across comment and chat targets. */
export function EmojiReactions({ rows, userId, disabled, onReact }: { rows: { user_id: string; reaction: string; reaction_emoji?: string | null }[]; userId: string | undefined; disabled: boolean; onReact: (value: string | null) => void }) {
  const { language } = useMekong(), en = language === "en";
  const [quick, setQuick] = useState(false);
  const mine = rows.find(r => r.user_id === userId), current = mine?.reaction_emoji ?? mine?.reaction;
  const counts = new Map<string, number>();
  for (const r of new Map(rows.map(row => [row.user_id, row])).values()) { const emoji = r.reaction_emoji ?? r.reaction; counts.set(emoji, (counts.get(emoji) ?? 0) + 1); }
  const choose = (emoji: string) => { setQuick(false); onReact(current === emoji ? null : emoji); };
  return <div className="emoji-grouped-reactions">
    {[...counts].map(([emoji, count]) => <Button key={emoji} type="button" variant={current === emoji ? "secondary" : "ghost"} size="sm" disabled={disabled} aria-pressed={current === emoji} aria-label={`${emoji} ${count}`} onClick={() => choose(emoji)}><EmojiGlyph emoji={emoji}/><span>{count}</span></Button>)}
    <Button type="button" variant="ghost" size="icon" disabled={disabled} aria-label={en ? "React" : "Cảm xúc"} aria-expanded={quick} onClick={() => setQuick(v => !v)}><Heart size={18}/></Button>
    {quick && CHAT_REACTIONS.map(emoji => <Button key={emoji} type="button" variant="ghost" size="icon" disabled={disabled} aria-label={emoji} onClick={() => choose(emoji)}><EmojiGlyph emoji={emoji}/></Button>)}
    <EmojiPicker more disabled={disabled} onSelect={choose}/>
  </div>;
}