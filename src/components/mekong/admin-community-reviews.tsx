import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getModerationQueue, reviewCommunityContent } from "@/lib/mekong/moderation.functions";
import { AdminPagination } from "./admin-pagination";
import { useMekong } from "./context";

export function ReviewActions({ kind, id }: { kind: "post" | "comment"; id: string }) {
  const { language } = useMekong();
  const [reason, setReason] = useState("");
  const fn = useServerFn(reviewCommunityContent);
  const client = useQueryClient();
  const mutation = useMutation({ mutationFn: (status: "published" | "hidden") => fn({ data: { kind, id, status, reason } }), onSuccess: () => client.invalidateQueries(), onError: (e) => toast.error(e.message) });
  const en = language === "en";
  return <div className="space-y-3"><Input aria-label={en ? "Review reason" : "Lý do xem xét"} placeholder={en ? "Decision reason" : "Lý do quyết định"} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} /><div className="flex gap-2">
    <Button size="sm" disabled={mutation.isPending || reason.trim().length < 3} onClick={() => mutation.mutate("published")}>{en ? "Approve" : "Duyệt"}</Button>
    <Button size="sm" variant="outline" disabled={mutation.isPending || reason.trim().length < 3} onClick={() => mutation.mutate("hidden")}>{en ? "Reject" : "Từ chối"}</Button>
  </div></div>;
}
export function AdminCommunityReviews() {
  const { user, language } = useMekong();
  const [page, setPage] = useState(0);
  const fn = useServerFn(getModerationQueue);
  const query = useQuery({ queryKey: ["private", "community-reviews", user?.id, page], queryFn: () => fn({ data: { page } }) });
  const en = language === "en";
  return <section className="mt-8 border-t border-border pt-6"><h2>{en ? "Comments & appeals" : "Bình luận & khiếu nại"}</h2>
    {query.isError && <p role="alert">{query.error.message}</p>}
    {query.data?.comments.map((c) => <div className="admin-row" key={c.id}><div><small>{en ? "Comment" : "Bình luận"} · {c.moderation_decision}</small><p>{c.body}</p><p className="muted-note">{c.moderation_reason}</p></div><ReviewActions kind="comment" id={c.id} /></div>)}
    {query.data?.appeals.map((a) => <div className="admin-row" key={a.id}><div><small>{en ? "Appeal" : "Khiếu nại"}</small><p>{a.posts?.body ?? a.comments?.body}</p><p className="mt-2">{a.reason}</p></div>{a.post_id ? <ReviewActions kind="post" id={a.post_id} /> : a.comment_id ? <ReviewActions kind="comment" id={a.comment_id} /> : null}</div>)}
    {query.data?.total === 0 && <p className="muted-note py-6">{en ? "No comments or appeals awaiting review." : "Không có bình luận hoặc khiếu nại chờ xét."}</p>}
    {query.data && <AdminPagination page={page} total={query.data.total} onPage={setPage} pending={query.isFetching} />}
  </section>;
}