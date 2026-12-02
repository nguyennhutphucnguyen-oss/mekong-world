import { useEffect, useState } from "react";
import { Check, Globe, Layers, Lock, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { ContentPrivacy } from "@/lib/mekong/content-privacy";
import { useMekong } from "./context";

export const POST_PRIVACY_COPY = {
  vi: { title: "Quyền riêng tư bài đăng", privacy: "Quyền riêng tư", audience: "Đối tượng xem", public: "Công khai", private: "Riêng tư", followers: "Người theo dõi (đối tượng hiện tại)", save: "Lưu", saving: "Đang lưu…" },
  en: { title: "Post privacy", privacy: "Privacy", audience: "Audience", public: "Public", private: "Private", followers: "Followers (existing audience)", save: "Save", saving: "Saving…" },
};
type Audience = ContentPrivacy["audience"];
export function PostPrivacySheet({ open, onOpenChange, audience, onSave, saving = false }: { open: boolean; onOpenChange: (open: boolean) => void; audience: Audience; onSave: (audience: Audience) => void; saving?: boolean }) {
  const { language } = useMekong(), copy = POST_PRIVACY_COPY[language], [selected, setSelected] = useState(audience);
  useEffect(() => { if (open) setSelected(audience); }, [open, audience]);
  return <Sheet open={open} onOpenChange={onOpenChange}><SheetContent side="bottom" className="post-privacy-sheet"><span className="post-privacy-grab" aria-hidden="true"/>
    <SheetHeader><SheetTitle className="post-privacy-title"><Layers size={24}/>{copy.title}</SheetTitle></SheetHeader>
    <div className="post-privacy-body"><p className="post-privacy-label"><Users size={18}/>{copy.audience}</p>
      <div className="post-privacy-options" role="radiogroup" aria-label={copy.audience}>{([['public', Globe, copy.public], ['only_me', Lock, copy.private]] as const).map(([value, Icon, label]) => <Button key={value} type="button" variant={selected === value ? "secondary" : "outline"} role="radio" aria-checked={selected === value} disabled={saving} onClick={() => setSelected(value)}><Icon size={18}/>{label}{selected === value && <Check size={18}/>}</Button>)}</div>
      {audience === "followers" && <p className="post-privacy-followers" role="status"><Users size={16}/>{copy.followers}{selected === "followers" && <Check size={16}/>}</p>}
      <div className="post-privacy-divider"/><Button type="button" className="w-full" disabled={saving} onClick={() => onSave(selected)}>{saving ? copy.saving : copy.save}</Button>
    </div></SheetContent></Sheet>;
}
export function PostPrivacyPill({ audience, onChange, disabled = false }: { audience: Audience; onChange: (audience: Audience) => void; disabled?: boolean }) {
  const { language } = useMekong(), copy = POST_PRIVACY_COPY[language], [open, setOpen] = useState(false), Icon = audience === "public" ? Globe : audience === "followers" ? Users : Lock;
  return <><Button type="button" variant="secondary" size="sm" className="share-audience-pill" aria-label={copy.title} disabled={disabled} onClick={() => setOpen(true)}><Icon size={14}/>{audience === "public" ? copy.public : audience === "followers" ? copy.followers : copy.private}</Button><PostPrivacySheet open={open} onOpenChange={setOpen} audience={audience} onSave={value => { onChange(value); setOpen(false); }}/></>;
}