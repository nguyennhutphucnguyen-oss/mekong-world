import { MemberIdentity } from "./identity-badge";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
 const uiCopy = useUiCopy();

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
      if (!review) throw new Error(uiCopy.u_5b5a054d64);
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
      <h2>{en ? uiCopy.u_71f3d64734 : uiCopy.u_71f3d64734}</h2>
      <select
        className="field-select mb-4"
        aria-label={en ? uiCopy.u_4f75f7a6ac : uiCopy.u_4f75f7a6ac}
        value={status}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "pending" || v === "approved" || v === "rejected") {
            setStatus(v);
            setPage(0);
          }
        }}
      >
        <option value="pending">{en ? uiCopy.u_3352b356a4 : uiCopy.u_3352b356a4}</option>
        <option value="approved">{en ? uiCopy.u_1165d88205 : uiCopy.u_1165d88205}</option>
        <option value="rejected">{en ? uiCopy.u_63bbfd75f6 : uiCopy.u_63bbfd75f6}</option>
      </select>
      {query.isError && <p role="alert">{query.error.message}</p>}
      {query.isPending && <p>{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p>}
      {query.data?.claims.map((claim) => (
        <div className="admin-row" key={claim.id}>
          <div>
            <p>
              {claim.places?.name} · <MemberIdentity name={claim.profiles?.username} userId={claim.user_id}/>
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
                {en ? uiCopy.u_ed02f2126d : uiCopy.u_ed02f2126d}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setReview({ id: claim.id, approve: false });
                  setNote("");
                  setError("");
                }}
              >
                {en ? uiCopy.u_63bbfd75f6 : uiCopy.u_63bbfd75f6}
              </Button>
            </div>
          )}
        </div>
      ))}
      {query.data?.claims.length === 0 && (
        <p className="muted-note py-8">
          {en ? uiCopy.u_45c023585b : uiCopy.u_45c023585b}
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
                  ? uiCopy.u_ed02f2126d
                  : uiCopy.u_ed02f2126d
                : en
                  ? uiCopy.u_0515f1f688
                  : uiCopy.u_0515f1f688}
            </DialogTitle>
            <DialogDescription>
              {en
                ? uiCopy.u_a16b6ec03c
                : uiCopy.u_a16b6ec03c}
            </DialogDescription>
          </DialogHeader>
          <label className="field">{en?uiCopy.u_c60983f0f2:uiCopy.u_c60983f0f2}<select aria-label={en?uiCopy.u_819a71fa18:uiCopy.u_819a71fa18} className="field-select" value={evidenceKind} onChange={e=>{const v=e.target.value;if(v==="unclassified"||v==="official_record"||v==="business_contact"||v==="independent_attestation")setEvidenceKind(v);}}><option value="unclassified">{en?uiCopy.u_f10dc59996:uiCopy.u_f10dc59996}</option><option value="official_record">{en?uiCopy.u_7af5cbadb7:uiCopy.u_7af5cbadb7}</option><option value="business_contact">{en?uiCopy.u_3f78e50582:uiCopy.u_3f78e50582}</option><option value="independent_attestation">{en?uiCopy.u_47dcdd3568:uiCopy.u_47dcdd3568}</option></select></label>
          <label htmlFor="claim-review-note">{en ? uiCopy.u_4b726fc96b : uiCopy.u_4b726fc96b}</label>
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
            {en ? uiCopy.u_d53daf2f46 : uiCopy.u_d53daf2f46}
          </Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
