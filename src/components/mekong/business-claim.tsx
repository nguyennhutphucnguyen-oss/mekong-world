import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { submitBusinessClaim, getMyPlaceClaims } from "@/lib/mekong/places.functions";
import { useMekong } from "./context";
export function BusinessClaim({ placeId, owned }: { placeId: string; owned: boolean }) {
  const { user, language } = useMekong();
  const en = language === "en";
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const fetch = useServerFn(getMyPlaceClaims);
  const submit = useServerFn(submitBusinessClaim);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["private", "my-claims", user?.id, placeId],
    enabled: Boolean(user),
    queryFn: () => fetch({ data: placeId }),
  });
  const mutation = useMutation({
    mutationFn: (form: FormData) =>
      submit({
        data: {
          place_id: placeId,
          evidence: String(form.get("evidence")),
          contact: String(form.get("contact")),
        },
      }),
    onSuccess: () => {
      setOpen(false);
      client.invalidateQueries({ queryKey: ["private", "my-claims"] });
    },
    onError: (e) => setError(e.message),
  });
  const pending = query.data?.some((claim) => claim.status === "pending");
  return (
    <section className="business-claim-section">
      <h3>{en ? "Business ownership" : "Sở hữu doanh nghiệp"}</h3>
      {query.data?.map((claim) => (
        <div className="business-claim-status" key={claim.id}>
          <span className="status-pill">
            {claim.status === "pending"
              ? en
                ? "Claim awaiting approval"
                : "Chờ duyệt sở hữu"
              : claim.status === "approved"
                ? en
                  ? "Your ownership is approved"
                  : "Đã duyệt sở hữu"
                : en
                  ? "Claim rejected"
                  : "Đã từ chối"}
          </span>
          {claim.review_note && <p>{claim.review_note}</p>}
        </div>
      ))}
      {owned ? (
        <p>
          {en
            ? "Ownership has been approved by administration."
            : "Quyền sở hữu đã được quản trị duyệt."}
        </p>
      ) : !user ? (
        <Button asChild variant="outline" size="sm">
          <Link to="/auth">
            {en ? "Sign in to claim this business" : "Đăng nhập để yêu cầu sở hữu"}
          </Link>
        </Button>
      ) : !pending && !open ? (
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          {en ? "Claim this business" : "Yêu cầu sở hữu"}
        </Button>
      ) : null}
      {open && !owned && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            mutation.mutate(new FormData(e.currentTarget));
          }}
        >
          <div className="field">
            <label htmlFor="claim-contact">
              {en ? "Business contact" : "Liên hệ doanh nghiệp"}
            </label>
            <Input id="claim-contact" name="contact" required minLength={3} maxLength={300} />
          </div>
          <div className="field">
            <label htmlFor="claim-evidence">
              {en ? "Ownership evidence" : "Bằng chứng sở hữu"}
            </label>
            <Textarea
              id="claim-evidence"
              name="evidence"
              required
              minLength={20}
              maxLength={2000}
            />
          </div>
          <p className="muted-note mb-3">
            {en
              ? "Claims are private and require administrator approval. Do not submit passwords or wallet secrets."
              : "Yêu cầu riêng tư và cần duyệt. Không gửi mật khẩu hoặc bí mật ví."}
          </p>
          {error && (
            <p className="form-errors" role="alert">
              {error}
            </p>
          )}
          <Button size="sm" disabled={mutation.isPending}>
            {en ? "Submit claim" : "Gửi yêu cầu"}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
            {en ? "Cancel" : "Hủy"}
          </Button>
        </form>
      )}
    </section>
  );
}
