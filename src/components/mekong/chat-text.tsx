import { useEffect, useRef, useState, type ReactNode } from "react";
import { Languages } from "lucide-react";
import { translateChatOnDevice } from "@/lib/mekong/device-chat-translation";
import { languageDirection } from "@/lib/mekong/languages";
import { Button } from "@/components/ui/button";
import { useMekong } from "./context";
import { EmojiText } from "./emoji-text";
export function ChatText({ id, body, source, automatic, onVisible, compact = false, actions }: { id: string; body: string; source: string; automatic: boolean; onVisible: (id: string, visible: boolean) => void; compact?: boolean; actions?: ReactNode }) {
  const { language, preferredLanguage } = useMekong(), ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false), [translation, setTranslation] = useState<string | null>(null), [original, setOriginal] = useState(false);
  useEffect(() => { const el = ref.current; if (!el) return; const observer = new IntersectionObserver(entries => { const shown = !!entries[0]?.isIntersecting; setVisible(shown); onVisible(id, shown); }, { root: el.closest(".country-chat-list") }); observer.observe(el); return () => { observer.disconnect(); onVisible(id, false); }; }, [id]);
  useEffect(() => { if (!visible || !automatic) return; let alive = true; void translateChatOnDevice(id, body, source, preferredLanguage).then(text => { if (alive) setTranslation(text); }); return () => { alive = false; }; }, [visible, automatic, id, body, source, preferredLanguage]);
  const translated = automatic && translation && !original;
  return <div ref={ref}><p className="whitespace-pre-wrap break-words" lang={translated ? preferredLanguage : source} dir={translated ? languageDirection(preferredLanguage) : "auto"}><EmojiText text={translated ? translation : body}/></p>
    {compact ? <div className="world-message-actions">{automatic && translation && translation !== body && <Button size="icon" variant="ghost" aria-label={language === "vi" ? original ? "Xem bản dịch" : "Xem bản gốc" : original ? "Translation" : "Original"} title={language === "vi" ? original ? "Xem bản dịch" : "Xem bản gốc" : original ? "Translation" : "Original"} aria-pressed={original} onClick={() => setOriginal(v => !v)}><Languages size={18}/></Button>}{actions}</div> : translation && translation !== body ? <Button size="sm" variant="ghost" className="chat-original-toggle" onClick={() => setOriginal(v => !v)}>{language === "vi" ? original ? "Xem bản dịch" : "Xem bản gốc" : original ? "Translation" : "Original"}</Button> : <small className="chat-original-label">{language === "vi" ? "Bản gốc" : "Original"}</small>}
  </div>;
}