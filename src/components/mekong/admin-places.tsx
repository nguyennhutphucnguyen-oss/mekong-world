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
      if (!confirm) throw new Error("Select place");
      return state({ data: { id: confirm.place.id, action: confirm.action } });
    },
    onSuccess: () => {
      setConfirm(null);
      client.invalidateQueries();
    },
    onError: (e) => setError(e.message),
  });
  const labels = {
    hide: en ? "Hide place" : "Ẩn địa điểm",
    restore: en ? "Restore place" : "Khôi phục",
    delete: en ? "Delete place" : "Xóa địa điểm",
    feature: en ? "Feature place" : "Đánh dấu nổi bật",
    unfeature: en ? "Remove feature" : "Bỏ nổi bật",
    verify: en ? "Verify business" : "Xác minh doanh nghiệp",
    unverify: en ? "Remove verification" : "Bỏ xác minh",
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
            aria-label={en ? "Search places" : "Tìm địa điểm"}
            placeholder={en ? "Search place name" : "Tìm tên địa điểm"}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={100}
          />
          <Button size="icon" variant="outline" aria-label={en ? "Search places" : "Tìm địa điểm"}>
            <Search />
          </Button>
        </form>
        <select
          className="field-select"
          aria-label={en ? "Place visibility" : "Trạng thái địa điểm"}
          value={status}
          onChange={(e) => {
            const v = e.target.value;
            if (v === "all" || v === "published" || v === "hidden" || v === "trash") {
              setStatus(v);
              setPage(0);
            }
          }}
        >
          <option value="all">{en ? "All places" : "Tất cả"}</option>
          <option value="published">{en ? "Published" : "Công khai"}</option>
          <option value="hidden">{en ? "Hidden" : "Ẩn"}</option>
          <option value="trash">{en ? "Deleted / trash" : "Đã xóa / thùng rác"}</option>
        </select>
        <Button onClick={() => setEditing("new")}>
          <Plus />
          {en ? "Create place" : "Tạo địa điểm"}
        </Button>
      </div>
      {query.isPending && <p>{en ? "Loading…" : "Đang tải…"}</p>}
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
                    ? "Deleted"
                    : "Đã xóa"
                  : place.is_published
                    ? en
                      ? "Published"
                      : "Công khai"
                    : en
                      ? "Hidden"
                      : "Ẩn"}
              </span>
              <span className="status-pill">
                {place.is_demo
                  ? en
                    ? "Demo guide"
                    : "Hướng dẫn mẫu"
                  : place.verified
                    ? en
                      ? "Verified business"
                      : "Đã xác minh"
                    : en
                      ? "Community listed"
                      : "Cộng đồng giới thiệu"}
              </span>
              {place.owner_id && (
                <span className="status-pill">{en ? "Approved owner" : "Chủ đã duyệt"}</span>
              )}
            </div>
          </div>
          <div className="place-management-actions">
            {place.is_business && <Button asChild variant="outline" size="icon" title={en?"Business Insight":"Thông tin doanh nghiệp"}><Link to="/insights/$id" params={{id:place.id}} aria-label={`Business insight for ${place.name}`}><ChartNoAxesCombined/></Link></Button>}
            <Button
              size="icon"
              variant="outline"
              aria-label={`Edit ${place.name}`}
              title={en ? "Edit place" : "Sửa địa điểm"}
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
                title={en ? "Community feedback" : "Phản hồi cộng đồng"}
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
          {en ? "No places match this filter." : "Không có địa điểm phù hợp."}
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
                  ? "Create place"
                  : "Tạo địa điểm"
                : en
                  ? "Edit place"
                  : "Sửa địa điểm"}
            </DialogTitle>
            <DialogDescription>
              {en
                ? "Place details, photos and catalog. New places are hidden until published."
                : "Chi tiết, ảnh và danh mục. Địa điểm mới được ẩn cho đến khi công khai."}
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
                  ? "Move to recoverable trash. Public access is removed; linked feedback and photos are retained."
                  : "Đưa vào thùng rác có thể khôi phục. Ẩn công khai, giữ phản hồi và ảnh."
                : confirm?.action === "verify"
                  ? en
                    ? "Confirm business evidence has been reviewed. This does not assign ownership."
                    : "Xác nhận đã kiểm tra bằng chứng. Không gán chủ sở hữu."
                  : en
                    ? "This change is recorded in the administrative audit log."
                    : "Thay đổi được ghi nhật ký quản trị."}
            </DialogDescription>
          </DialogHeader>
          {error && <p role="alert">{error}</p>}
          <Button
            variant={confirm?.action === "delete" ? "destructive" : "default"}
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {en ? "Confirm change" : "Xác nhận"}
          </Button>
        </DialogContent>
      </Dialog>
      {businesses && <AdminBusinessClaims />}
    </>
  );
}
