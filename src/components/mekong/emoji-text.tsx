import { Fragment, useEffect, useState } from "react";
import emojiRegex from "emoji-regex";
import { emojiFlagCode } from "@/lib/mekong/emoji";
import { hasColourEmojiFont } from "@/lib/mekong/emoji-font";
import { countryFlagSource } from "@/lib/mekong/country-flag-assets";

export function EmojiGlyph({ emoji }: { emoji: string }) {
  const code = emojiFlagCode(emoji), source = code ? countryFlagSource(code) : null;
  const [colour, setColour] = useState(false);
  useEffect(() => { if (!code) return; let active = true; void hasColourEmojiFont().then(ok => { if (active) setColour(ok); }); return () => { active = false; }; }, [code]);
  return source && !colour ? <img src={source} className="emoji-flag-inline" alt={emoji} draggable={false}/> : <span className="emoji-glyph">{emoji}</span>;
}
/** Original Unicode text stays unchanged in storage and clipboard. */
export function EmojiText({ text }: { text: string }) {
  const parts = [], matches = text.matchAll(emojiRegex()); let offset = 0;
  for (const match of matches) { const index = match.index; parts.push(<Fragment key={index}>{text.slice(offset, index)}<EmojiGlyph emoji={match[0]}/></Fragment>); offset = index + match[0].length; }
  return <>{parts}{text.slice(offset)}</>;
}