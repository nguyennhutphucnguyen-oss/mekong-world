import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { appealModeration, getMyModeration } from "@/lib/mekong/moderation.functions";
import { useMekong } from "./context";

export function ModerationNotice({ kind, id, status, reason }: { kind: "post" | "comment"; id: string; status: string; reason: string }) {
 const uiCopy = useUiCopy();

  const { user, language } = useMekong();
  const en = language === "en";
  const [open, setOpen] = useState(false);
  const [explanation, setExplanation] = useState("");
  const client = useQueryClient();
  const fetch = useServerFn(getMyModeration);
  const send = useServerFn(appealModeration);
  const updates = useQuery({ queryKey: ["private", "moderation", user?.id], enabled: !!user, queryFn: () => fetch() });
  const appeal = updates.data?.appeals.find((a) => kind === "post" ? a.post_id === id : a.comment_id === id);
  const mutation = useMutation({
    mutationFn: () => send({ data: { kind, id, reason: explanation } }),
    onSuccess: () => { setOpen(false); client.invalidateQueries({ queryKey: ["private", "moderation"] }); toast.success(en ? uiCopy.u_db2febdaae : uiCopy.u_db2febdaae); },
    onError: (e) => toast.error(e.message),
  });
  if (status === "published") return null;
  return <div className="border-t border-border p-4 space-y-3">
    <p className="flex gap-2 text-sm"><ShieldCheck size={18} className="shrink-0 text-primary" /><span>{reason || (en ? uiCopy.u_cc6c43121f : uiCopy.u_cc6c43121f)}</span></p>
    {appeal ? <p className="muted-note">{appeal.resolved ? (appeal.resolution || (en ? uiCopy.u_889446ba3d : uiCopy.u_889446ba3d)) : (en ? uiCopy.u_b7415df455 : uiCopy.u_b7415df455)}</p> :
      <Button size="sm" variant="outline" onClick={() => setOpen(!open)}>{en ? uiCopy.u_756137af89 : uiCopy.u_756137af89}</Button>}
    {open && <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }}>
      <Textarea aria-label={en ? uiCopy.u_5eb6263152 : uiCopy.u_5eb6263152} value={explanation} onChange={(e) => setExplanation(e.target.value)} minLength={3} maxLength={1000} required />
      <Button size="sm" disabled={mutation.isPending}><Send />{en ? uiCopy.u_bf2126424f : uiCopy.u_bf2126424f}</Button>
    </form>}
  </div>;
}

export function MyCommentReviews() {
 const uiCopy = useUiCopy();

  const { user, language } = useMekong();
  const fn = useServerFn(getMyModeration);
  const query = useQuery({ queryKey: ["private", "moderation", user?.id], enabled: !!user, queryFn: () => fn() });
  if (!query.data?.comments.length) return null;
  return <section className="mt-6"><h2 className="mb-4">{language === "en" ? uiCopy.u_8fd352fcf7 : uiCopy.u_8fd352fcf7}</h2>
    {query.data.comments.map((c) => <article key={c.id} className="moment-card"><p className="p-4">{c.body}</p><ModerationNotice kind="comment" id={c.id} status={c.status} reason={c.moderation_reason} /></article>)}
  </section>;
}