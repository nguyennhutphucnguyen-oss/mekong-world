import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Plus,
  Pencil,
  EyeOff,
  RotateCcw,
  Trash2,
  Star,
  ShieldCheck,
  Search,
  MessageSquare,
  ChartNoAxesCombined,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { getPlaceManagement, changePlaceState } from "@/lib/mekong/places.functions";
import { images } from "@/lib/mekong/content";
import { useMekong } from "./context";
import { AdminPagination } from "./admin-pagination";
import { AdminPlaceEditor } from "./admin-place-editor";
import { AdminBusinessClaims } from "./admin-business-claims";
type Place = Awaited<ReturnType<typeof getPlaceManagement>>["places"][number];
export function AdminPlaces({ businesses }: { businesses: boolean }) {
 const uiCopy = useUiCopy();

  const { user, language } = useMekong();
  const en = language === "en";
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<"all" | "published" | "hidden" | "trash">("all");
  const [editing, setEditing] = useState<Place | "new" | null>(null);
  const [confirm, setConfirm] = useState<{
    place: Place;
    action: "hide" | "restore" | "delete" | "feature" | "unfeature" | "verify" | "unverify";
  } | null>(null);
  const [error, setError] = useState("");
  const fetch = useServerFn(getPlaceManagement);
  const state = useServerFn(changePlaceState);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["private", "places-management", user?.id, page, search, status, businesses],
    queryFn: () => fetch({ data: { page, search, status, businesses } }),
  });
  const mutation = useMutation({
    mutationFn: () => {
      if (!confirm) throw new Error(uiCopy.u_9433146e77);
      return state({ data: { id: confirm.place.id, action: confirm.action } });
    },
    onSuccess: () => {
      setConfirm(null);
      client.invalidateQueries();
    },
    onError: (e) => setError(e.message),
  });
  const labels = {
    hide: en ? uiCopy.u_4867c47ec6 : uiCopy.u_4867c47ec6,
    restore: en ? uiCopy.u_0bc3b5fc5f : uiCopy.u_0bc3b5fc5f,
    delete: en ? uiCopy.u_e4b1e1128b : uiCopy.u_e4b1e1128b,
    feature: en ? uiCopy.u_04d6644397 : uiCopy.u_04d6644397,
    unfeature: en ? uiCopy.u_42d813578b : uiCopy.u_42d813578b,
    verify: en ? uiCopy.u_db7556d168 : uiCopy.u_db7556d168,
    unverify: en ? uiCopy.u_6ff9de102a : uiCopy.u_6ff9de102a,
  };
  function action(place: Place, action: NonNullable<typeof confirm>["action"]) {
    setConfirm({ place, action });
    setError("");
  }
  return (
    <>
      <div className="founder-filters">
        <form
          className="flex gap-2 flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(draft);
            setPage(0);
          }}
        >
          <Input
            aria-label={en ? uiCopy.u_b9cc85579c : uiCopy.u_b9cc85579c}
            placeholder={en ? uiCopy.u_eeebe0e944 : uiCopy.u_eeebe0e944}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={100}
          />
          <Button size="icon" variant="outline" aria-label={en ? uiCopy.u_b9cc85579c : uiCopy.u_b9cc85579c}>
            <Search />
          </Button>
        </form>
        <select
          className="field-select"
          aria-label={en ? uiCopy.u_a900627923 : uiCopy.u_a900627923}
          value={status}
          onChange={(e) => {
            const v = e.target.value;
            if (v === "all" || v === "published" || v === "hidden" || v === "trash") {
              setStatus(v);
              setPage(0);
            }
          }}
        >
          <option value="all">{en ? uiCopy.u_f7a578dcbd : uiCopy.u_f7a578dcbd}</option>
          <option value="published">{en ? uiCopy.u_cde252312d : uiCopy.u_cde252312d}</option>
          <option value="hidden">{en ? uiCopy.u_f4ea7c3071 : uiCopy.u_f4ea7c3071}</option>
          <option value="trash">{en ? uiCopy.u_527f981450 : uiCopy.u_527f981450}</option>
        </select>
        <Button onClick={() => setEditing("new")}>
          <Plus />
          {en ? uiCopy.u_ca778a9a57 : uiCopy.u_ca778a9a57}
        </Button>
      </div>
      {query.isPending && <p>{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p>}
      {query.isError && <p role="alert">{query.error.message}</p>}
      {query.data?.places.map((place) => (
        <article className="place-management-row" key={place.id}>
          <img
            src={place.cover_url ?? images[place.image_key] ?? images["flowers"]}
            alt={place.name}
          />
          <div>
            <h3>{language === "vi" ? place.name_vi : place.name}</h3>
            <p>
              {place.city}, {place.province} · {place.category}
            </p>
            <div className="flex flex-wrap gap-2 mt-2">
              <span className="status-pill">
                {place.deleted_at
                  ? en
                    ? uiCopy.u_3947afd7c0
                    : uiCopy.u_3947afd7c0
                  : place.is_published
                    ? en
                      ? uiCopy.u_cde252312d
                      : uiCopy.u_cde252312d
                    : en
                      ? uiCopy.u_f4ea7c3071
                      : uiCopy.u_f4ea7c3071}
              </span>
              <span className="status-pill">
                {place.is_demo
                  ? en
                    ? uiCopy.u_ae9298b0ee
                    : uiCopy.u_ae9298b0ee
                  : place.verified
                    ? en
                      ? uiCopy.u_d9c9c5b721
                      : uiCopy.u_d9c9c5b721
                    : en
                      ? uiCopy.u_be55f8bd3f
                      : uiCopy.u_be55f8bd3f}
              </span>
              {place.owner_id && (
                <span className="status-pill">{en ? uiCopy.u_2f4c9d263d : uiCopy.u_2f4c9d263d}</span>
              )}
            </div>
          </div>
          <div className="place-management-actions">
            {place.is_business && <Button asChild variant="outline" size="icon" title={en?uiCopy.u_4e6fdba9f9:uiCopy.u_4e6fdba9f9}><Link to="/insights/$id" params={{id:place.id}} aria-label={`Business insight for ${place.name}`}><ChartNoAxesCombined/></Link></Button>}
            <Button
              size="icon"
              variant="outline"
              aria-label={`Edit ${place.name}`}
              title={en ? uiCopy.u_daec31b467 : uiCopy.u_daec31b467}
              disabled={Boolean(place.deleted_at)}
              onClick={() => setEditing(place)}
            >
              <Pencil />
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label={`${place.is_published ? "Hide" : "Restore"} ${place.name}`}
              title={place.is_published ? labels.hide : labels.restore}
              onClick={() => action(place, place.is_published ? "hide" : "restore")}
            >
              {place.is_published ? <EyeOff /> : <RotateCcw />}
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label={`Feature ${place.name}`}
              title={place.featured ? labels.unfeature : labels.feature}
              disabled={Boolean(place.deleted_at)}
              onClick={() => action(place, place.featured ? "unfeature" : "feature")}
            >
              <Star fill={place.featured ? "currentColor" : "none"} />
            </Button>
            {place.is_business && (
              <Button
                size="icon"
                variant="outline"
                aria-label={`Verify ${place.name}`}
                title={place.verified ? labels.unverify : labels.verify}
                disabled={Boolean(place.deleted_at)}
                onClick={() => action(place, place.verified ? "unverify" : "verify")}
              >
                <ShieldCheck />
              </Button>
            )}
            <Button
              size="icon"
              variant="outline"
              aria-label={`Delete ${place.name}`}
              title={labels.delete}
              disabled={Boolean(place.deleted_at)}
              onClick={() => action(place, "delete")}
            >
              <Trash2 />
            </Button>
            {place.is_published && !place.deleted_at && (
              <Button
                asChild
                size="icon"
                variant="outline"
                title={en ? uiCopy.u_94f8f4c660 : uiCopy.u_94f8f4c660}
              >
                <Link
                  to="/places/$id"
                  params={{ id: place.id }}
                  aria-label={`Feedback for ${place.name}`}
                >
                  <MessageSquare />
                </Link>
              </Button>
            )}
          </div>
        </article>
      ))}
      {query.data?.places.length === 0 && (
        <p className="muted-note py-10">
          {en ? uiCopy.u_35b3ba5600 : uiCopy.u_35b3ba5600}
        </p>
      )}
      {query.data && (
        <AdminPagination
          page={page}
          total={query.data.total}
          onPage={setPage}
          pending={query.isFetching}
        />
      )}
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="place-editor-dialog dialog-body">
          <DialogHeader>
            <DialogTitle>
              {editing === "new"
                ? en
                  ? uiCopy.u_ca778a9a57
                  : uiCopy.u_ca778a9a57
                : en
                  ? uiCopy.u_daec31b467
                  : uiCopy.u_daec31b467}
            </DialogTitle>
            <DialogDescription>
              {en
                ? uiCopy.u_a5d99a4909
                : uiCopy.u_a5d99a4909}
            </DialogDescription>
          </DialogHeader>
          {editing && query.data && (
            <AdminPlaceEditor
              key={editing === "new" ? "new" : editing.id}
              place={editing === "new" ? null : editing}
              data={query.data}
              businesses={businesses}
              onClose={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) setConfirm(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirm ? labels[confirm.action] : ""}</DialogTitle>
            <DialogDescription>
              {confirm?.place.name} ·{" "}
              {confirm?.action === "delete"
                ? en
                  ? uiCopy.u_bf40381073
                  : uiCopy.u_bf40381073
                : confirm?.action === "verify"
                  ? en
                    ? uiCopy.u_9ec3ad560d
                    : uiCopy.u_9ec3ad560d
                  : en
                    ? uiCopy.u_a9e1c018ec
                    : uiCopy.u_a9e1c018ec}
            </DialogDescription>
          </DialogHeader>
          {error && <p role="alert">{error}</p>}
          <Button
            variant={confirm?.action === "delete" ? "destructive" : "default"}
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {en ? uiCopy.u_d53daf2f46 : uiCopy.u_d53daf2f46}
          </Button>
        </DialogContent>
      </Dialog>
      {businesses && <AdminBusinessClaims />}
    </>
  );
}
