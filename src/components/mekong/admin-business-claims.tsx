import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { getBusinessClaims, reviewBusinessClaim } from "@/lib/mekong/places.functions";
import { useMekong } from "./context";
import { AdminPagination } from "./admin-pagination";
export function AdminBusinessClaims() {
  const { user, language } = useMekong();
  const en = language === "en";
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const [review, setReview] = useState<{ id: string; approve: boolean } | null>(null);
  const [note, setNote] = useState("");
  const [evidenceKind,setEvidenceKind]=useState<"unclassified"|"official_record"|"business_contact"|"independent_attestation">("unclassified");
  const [error, setError] = useState("");
  const fetch = useServerFn(getBusinessClaims);
  const save = useServerFn(reviewBusinessClaim);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["private", "business-claims", user?.id, page, status],
    queryFn: () => fetch({ data: { page, status } }),
  });
  const mutation = useMutation({
    mutationFn: () => {
      if (!review) throw new Error("Select a claim");
      return save({ data: { ...review, note, evidence_kind:evidenceKind } });
    },
    onSuccess: () => {
      setReview(null);
      client.invalidateQueries();
    },
    onError: (e) => setError(e.message),
  });
  return (
    <section className="founder-section">
      <h2>{en ? "Ownership claims" : "Yêu cầu sở hữu"}</h2>
      <select
        className="field-select mb-4"
        aria-label={en ? "Claim status" : "Trạng thái yêu cầu"}
        value={status}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "pending" || v === "approved" || v === "rejected") {
            setStatus(v);
            setPage(0);
          }
        }}
      >
        <option value="pending">{en ? "Pending" : "Chờ duyệt"}</option>
        <option value="approved">{en ? "Approved" : "Đã duyệt"}</option>
        <option value="rejected">{en ? "Rejected" : "Từ chối"}</option>
      </select>
      {query.isError && <p role="alert">{query.error.message}</p>}
      {query.isPending && <p>{en ? "Loading…" : "Đang tải…"}</p>}
      {query.data?.claims.map((claim) => (
        <div className="admin-row" key={claim.id}>
          <div>
            <p>
              {claim.places?.name} · {claim.profiles?.username}
            </p>
            <small>{claim.contact}</small>
            <p className="mt-3 whitespace-pre-wrap">{claim.evidence}</p>
            {claim.review_note && <p className="mt-2">{claim.review_note}</p>}
          </div>
          {status === "pending" && (
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  setReview({ id: claim.id, approve: true });
                  setNote("");
                  setError("");
                }}
              >
                {en ? "Approve claim" : "Duyệt sở hữu"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setReview({ id: claim.id, approve: false });
                  setNote("");
                  setError("");
                }}
              >
                {en ? "Reject" : "Từ chối"}
              </Button>
            </div>
          )}
        </div>
      ))}
      {query.data?.claims.length === 0 && (
        <p className="muted-note py-8">
          {en ? "No claims in this status." : "Không có yêu cầu ở trạng thái này."}
        </p>
      )}
      {query.data && <AdminPagination page={page} total={query.data.total} onPage={setPage} />}
      <Dialog
        open={review !== null}
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) setReview(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {review?.approve
                ? en
                  ? "Approve ownership"
                  : "Duyệt sở hữu"
                : en
                  ? "Reject ownership"
                  : "Từ chối sở hữu"}
            </DialogTitle>
            <DialogDescription>
              {en
                ? "Approval assigns the claimant as business owner and marks the business verified. Check the evidence before confirming."
                : "Duyệt sẽ gán chủ sở hữu và xác minh doanh nghiệp. Kiểm tra bằng chứng trước khi xác nhận."}
            </DialogDescription>
          </DialogHeader>
          <label className="field">{en?"Reliable ownership evidence":"Bằng chứng sở hữu đáng tin"}<select aria-label={en?"Ownership evidence category":"Loại bằng chứng sở hữu"} className="field-select" value={evidenceKind} onChange={e=>{const v=e.target.value;if(v==="unclassified"||v==="official_record"||v==="business_contact"||v==="independent_attestation")setEvidenceKind(v);}}><option value="unclassified">{en?"Not independently checked":"Chưa kiểm tra độc lập"}</option><option value="official_record">{en?"Official ownership record":"Hồ sơ sở hữu chính thức"}</option><option value="business_contact">{en?"Independent business contact verification":"Xác minh liên hệ cơ sở độc lập"}</option><option value="independent_attestation">{en?"Independent ownership attestation":"Xác nhận sở hữu độc lập"}</option></select></label>
          <label htmlFor="claim-review-note">{en ? "Review note" : "Ghi chú xét duyệt"}</label>
          <Textarea
            id="claim-review-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
          />
          {error && <p role="alert">{error}</p>}
          <Button
            disabled={mutation.isPending || note.trim().length < 10 || (review?.approve===true && evidenceKind==="unclassified")}
            onClick={() => mutation.mutate()}
          >
            {en ? "Confirm review" : "Xác nhận"}
          </Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
