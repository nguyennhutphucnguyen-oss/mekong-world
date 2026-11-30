import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { saveBadge, saveRanks } from "@/lib/mekong/passport.functions";
import { ranksSchema, type PassportRank, type badgeSchema } from "@/lib/mekong/passport";
import type { z } from "zod";
const FRAMES = ["explorer", "navigator", "ambassador", "legend"] as const;
export function AdminPassport({ en, isFounder }: { en: boolean; isFounder: boolean }) {
  const client = useQueryClient();
  const data = useQuery({
    queryKey: ["private", "admin-passport"],
    queryFn: async () => {
      const [ranks, badges, awards] = await Promise.all([
        supabase.from("passport_ranks").select("id,min,en,vi,frame").order("min"),
        supabase.from("passport_badge_definitions").select("*").order("id"),
        supabase.from("passport_badge_awards").select("id", { count: "exact", head: true }).is("revoked_at", null),
      ]);
      if (ranks.error) throw new Error(ranks.error.message);
      return { ranks: ranks.data.map((r) => ({ ...r, min: Number(r.min) })) as PassportRank[], badges: badges.data ?? [], awards: awards.count ?? 0 };
    },
  });
  const [draft, setDraft] = useState<PassportRank[] | null>(null);
  const [reason, setReason] = useState("");
  const ranksFn = useServerFn(saveRanks);
  const badgeFn = useServerFn(saveBadge);
  const done = () => { client.invalidateQueries({ queryKey: ["private"] }); client.invalidateQueries({ queryKey: ["passport-identity"] }); setReason(""); toast.success(en ? "Saved with audit record" : "Đã lưu kèm nhật ký"); };
  const rankSave = useMutation({ mutationFn: (ranks: PassportRank[]) => ranksFn({ data: { ranks, reason } }), onSuccess: () => { setDraft(null); done(); }, onError: (e) => toast.error(e.message) });
  const badgeSave = useMutation({ mutationFn: (badge: z.infer<typeof badgeSchema>) => badgeFn({ data: { badge, reason } }), onSuccess: done, onError: (e) => toast.error(e.message) });
  if (data.isPending) return <p className="muted-note">{en ? "Loading…" : "Đang tải…"}</p>;
  if (data.isError) return <p role="alert">{data.error.message}</p>;
  const ranks = draft ?? data.data.ranks;
  const set = (i: number, patch: Partial<PassportRank>) => setDraft(ranks.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const valid = ranksSchema.safeParse(ranks).success;
  return (
    <>
      <section className="founder-section">
        <h2>{en ? "Ranks by lifetime Points" : "Hạng theo điểm trọn đời"}</h2>
        <p className="muted-note mb-4">{en ? "Ranks use lifetime Points only, so redemption can never lower a rank." : "Hạng chỉ dùng điểm trọn đời; quy đổi không bao giờ làm giảm hạng."}</p>
        <div className="passport-rank-editor">
          {ranks.map((r, i) => (
            <div key={r.id} className="passport-rank-row">
              <span className={`avatar frame-${r.frame}`} data-rank={r.frame}>{r.en.slice(0, 1)}</span>
              <Input aria-label={en ? "English name" : "Tên tiếng Anh"} value={r.en} disabled={!isFounder} onChange={(e) => set(i, { en: e.target.value })} />
              <Input aria-label={en ? "Vietnamese name" : "Tên tiếng Việt"} value={r.vi} disabled={!isFounder} onChange={(e) => set(i, { vi: e.target.value })} />
              <Input aria-label={en ? "Minimum lifetime Points" : "Điểm trọn đời tối thiểu"} type="number" min={0} value={r.min} disabled={!isFounder || i === 0} onChange={(e) => set(i, { min: Math.max(0, Math.trunc(Number(e.target.value) || 0)) })} />
              <select className="field-select" aria-label={en ? "Avatar frame" : "Khung ảnh"} value={r.frame} disabled={!isFounder} onChange={(e) => set(i, { frame: e.target.value as PassportRank["frame"] })}>
                {FRAMES.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
          ))}
        </div>
        {!valid && <p className="muted-note mt-2" role="alert">{en ? "Thresholds must start at 0 and increase." : "Ngưỡng phải bắt đầu từ 0 và tăng dần."}</p>}
      </section>
      <section className="founder-section">
        <h2>{en ? "Founding badges" : "Huy hiệu sáng lập"}</h2>
        <p className="muted-note mb-4">{en ? `Founder-reviewed only. Active awards: ${data.data.awards}. Badges are separate from ranks and Trust labels.` : `Chỉ nhà sáng lập xét duyệt. Đang trao: ${data.data.awards}. Tách biệt với hạng và nhãn tin cậy.`}</p>
        {data.data.badges.map((b) => (
          <div key={b.id} className="passport-badge-row">
            <strong>{en ? b.en : b.vi}</strong>
            <span className="rank-chip">{b.active ? (en ? "Active" : "Đang bật") : (en ? "Inactive" : "Tắt")}</span>
            <small className="muted-note">{b.require_business ? (en ? "Requires an approved verified business" : "Cần doanh nghiệp đã xác minh") : (en ? "Member eligibility" : "Điều kiện thành viên")} · {en ? "min lifetime Points" : "điểm tối thiểu"} {Number(b.min_points)}</small>
            {isFounder && b.active && (
              <Button size="sm" variant="outline" disabled={reason.trim().length < 10 || badgeSave.isPending}
                onClick={() => badgeSave.mutate({ id: b.id as "founding_pioneer", en: b.en, vi: b.vi, active: false, min_points: Number(b.min_points), require_business: b.require_business, criteria: b.criteria })}>
                {en ? "Deactivate" : "Tắt"}
              </Button>
            )}
          </div>
        ))}
      </section>
      {isFounder ? (
        <section className="founder-section">
          <label className="field" htmlFor="passport-reason">{en ? "Audit reason (required)" : "Lý do ghi nhật ký (bắt buộc)"}</label>
          <Input id="passport-reason" value={reason} maxLength={1000} onChange={(e) => setReason(e.target.value)} />
          <Button className="mt-3" disabled={!draft || !valid || reason.trim().length < 10 || rankSave.isPending} onClick={() => draft && rankSave.mutate(draft)}>
            {en ? "Save ranks" : "Lưu hạng"}
          </Button>
        </section>
      ) : (
        <p className="founder-notice">{en ? "Only the founder can change ranks or badges." : "Chỉ nhà sáng lập được thay đổi hạng hoặc huy hiệu."}</p>
      )}
    </>
  );
}