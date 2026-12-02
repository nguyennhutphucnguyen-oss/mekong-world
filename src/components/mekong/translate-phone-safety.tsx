import { TriangleAlert } from "lucide-react";
import { PHONE_REMINDERS, languageDirection, type TranslationLanguage } from "@/lib/mekong/languages";

export function TranslatePhoneSafety({ language }: { language: TranslationLanguage }) {
  const text = PHONE_REMINDERS[language] ?? PHONE_REMINDERS.en ?? "";
  const boundary = text.search(/[.。।]/);
  const lead = boundary < 0 ? text : text.slice(0, boundary + 1);
  const rest = boundary < 0 ? "" : text.slice(boundary + 1).trim();
  return <aside className="translate-phone-safety" role="alert" dir={languageDirection(language)} lang={language}>
    <TriangleAlert size={16} aria-hidden="true" />
    <p><strong>{lead}</strong>{rest && <> {rest}</>}</p>
  </aside>;
}