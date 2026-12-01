import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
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
 const uiCopy = useUiCopy();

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
      <h3>{en ? uiCopy.u_9947d9f67c : uiCopy.u_9947d9f67c}</h3>
      {query.data?.map((claim) => (
        <div className="business-claim-status" key={claim.id}>
          <span className="status-pill">
            {claim.status === "pending"
              ? en
                ? uiCopy.u_3d01aca52b
                : uiCopy.u_3d01aca52b
              : claim.status === "approved"
                ? en
                  ? uiCopy.u_686a75cd05
                  : uiCopy.u_686a75cd05
                : en
                  ? uiCopy.u_b148008cb7
                  : uiCopy.u_b148008cb7}
          </span>
          {claim.review_note && <p>{claim.review_note}</p>}
        </div>
      ))}
      {owned ? (
        <p>
          {en
            ? uiCopy.u_87659a9c67
            : uiCopy.u_87659a9c67}
        </p>
      ) : !user ? (
        <Button asChild variant="outline" size="sm">
          <Link to="/auth">
            {en ? uiCopy.u_fa5714d934 : uiCopy.u_fa5714d934}
          </Link>
        </Button>
      ) : !pending && !open ? (
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          {en ? uiCopy.u_71f3d64734 : uiCopy.u_71f3d64734}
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
              {en ? uiCopy.u_49bb6a7216 : uiCopy.u_49bb6a7216}
            </label>
            <Input id="claim-contact" name="contact" required minLength={3} maxLength={300} />
          </div>
          <div className="field">
            <label htmlFor="claim-evidence">
              {en ? uiCopy.u_b648099e89 : uiCopy.u_b648099e89}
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
              ? uiCopy.u_83e1b3c83d
              : uiCopy.u_83e1b3c83d}
          </p>
          {error && (
            <p className="form-errors" role="alert">
              {error}
            </p>
          )}
          <Button size="sm" disabled={mutation.isPending}>
            {en ? uiCopy.u_4bfb3901fb : uiCopy.u_4bfb3901fb}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
            {en ? uiCopy.u_34ca764caf : uiCopy.u_34ca764caf}
          </Button>
        </form>
      )}
    </section>
  );
}
