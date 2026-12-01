import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { saveRanks } from "@/lib/mekong/passport.functions";
import { ranksSchema, type PassportRank, badgeSchema } from "@/lib/mekong/passport";
import { PassportBadgeEditor } from "./passport-badge-editor";
const FRAMES = ["explorer", "navigator", "ambassador", "legend"] as const;
export function AdminPassport({ en, isFounder }: { en: boolean; isFounder: boolean }) {
 const uiCopy = useUiCopy();

  const client = useQueryClient();
  const data = useQuery({
    queryKey: ["private", "admin-passport"],
    queryFn: async () => {
      const [ranks, badges, awards] = await Promise.all([
        supabase.from("passport_ranks").select("id,min,en,vi,frame").order("min"),
        supabase.from("passport_badge_definitions").select("*").order("id"),
        supabase.from("passport_badge_awards").select("id", { count: "exact", head: true }).is("revoked_at", null),
      ]);
      if (ranks.error || badges.error || awards.error) throw new Error(uiCopy.u_3748e0cc0f);
      return { ranks: ranks.data.map((r) => ({ ...r, min: Number(r.min) })) as PassportRank[], badges: badges.data ?? [], awards: awards.count ?? 0 };
    },
  });
  const [draft, setDraft] = useState<PassportRank[] | null>(null);
  const [reason, setReason] = useState("");
  const ranksFn = useServerFn(saveRanks);
  const done = () => { client.invalidateQueries({ queryKey: ["private"] }); client.invalidateQueries({ queryKey: ["passport-identity"] }); setReason(""); toast.success(en ? uiCopy.u_2bc23b119d : uiCopy.u_2bc23b119d); };
  const rankSave = useMutation({ mutationFn: (ranks: PassportRank[]) => ranksFn({ data: { ranks, reason } }), onSuccess: () => { setDraft(null); done(); }, onError: (e) => toast.error(e.message) });
  if (data.isPending) return <p className="muted-note">{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p>;
  if (data.isError) return <p role="alert">{data.error.message}</p>;
  const ranks = draft ?? data.data.ranks;
  const set = (i: number, patch: Partial<PassportRank>) => setDraft(ranks.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const valid = ranksSchema.safeParse(ranks).success;
  return (
    <>
      <section className="founder-section">
        <h2>{en ? uiCopy.u_2f0425e751 : uiCopy.u_2f0425e751}</h2>
        <p className="muted-note mb-4">{en ? uiCopy.u_16ac06c8ae : uiCopy.u_16ac06c8ae}</p>
        <div className="passport-rank-editor">
          {ranks.map((r, i) => (
            <div key={r.id} className="passport-rank-row">
              <span className={`avatar frame-${r.frame}`} data-rank={r.frame}>{r.en.slice(0, 1)}</span>
              <Input aria-label={en ? uiCopy.u_cc08b1cc73 : uiCopy.u_cc08b1cc73} value={r.en} disabled={!isFounder} onChange={(e) => set(i, { en: e.target.value })} />
              <Input aria-label={en ? uiCopy.u_8e6d8b4631 : uiCopy.u_8e6d8b4631} value={r.vi} disabled={!isFounder} onChange={(e) => set(i, { vi: e.target.value })} />
              <Input aria-label={en ? uiCopy.u_4763b42396 : uiCopy.u_4763b42396} type="number" min={0} value={r.min} disabled={!isFounder || i === 0} onChange={(e) => set(i, { min: Math.max(0, Math.trunc(Number(e.target.value) || 0)) })} />
              <select className="field-select" aria-label={en ? uiCopy.u_76e1811fff : uiCopy.u_76e1811fff} value={r.frame} disabled={!isFounder} onChange={(e) => set(i, { frame: e.target.value as PassportRank["frame"] })}>
                {FRAMES.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
          ))}
        </div>
        {!valid && <p className="muted-note mt-2" role="alert">{en ? uiCopy.u_6c9e93dd74 : uiCopy.u_6c9e93dd74}</p>}
      </section>
      <section className="founder-section">
        <h2>{en ? uiCopy.u_3502f3c0af : uiCopy.u_3502f3c0af}</h2>
        <p className="muted-note mb-4">{en ? formatUi(uiCopy.u_199c62726f, [data.data.awards]) : formatUi(uiCopy.u_199c62726f, [data.data.awards])}</p>
        {isFounder && data.data.badges.map((b) => <PassportBadgeEditor key={`${b.id}:${b.en}:${b.vi}:${b.criteria}:${b.min_points}:${b.require_business}`} badge={badgeSchema.parse({ ...b, min_points: Number(b.min_points) })} en={en} reason={reason} />)}
      </section>
      {isFounder ? (
        <section className="founder-section">
          <label className="field" htmlFor="passport-reason">{en ? uiCopy.u_b8e1ec3147 : uiCopy.u_b8e1ec3147}</label>
          <Input id="passport-reason" value={reason} maxLength={1000} onChange={(e) => setReason(e.target.value)} />
          <Button className="mt-3" disabled={!draft || !valid || reason.trim().length < 10 || rankSave.isPending} onClick={() => draft && rankSave.mutate(draft)}>
            {en ? uiCopy.u_3e55fe7ef7 : uiCopy.u_3e55fe7ef7}
          </Button>
        </section>
      ) : (
        <p className="founder-notice">{en ? uiCopy.u_91a974844e : uiCopy.u_91a974844e}</p>
      )}
    </>
  );
}