import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { getPlaceManagement, saveTaxonomy } from "@/lib/mekong/places.functions";
import { useMekong } from "./context";
type Management = Awaited<ReturnType<typeof getPlaceManagement>>;
export function AdminTaxonomy({
  module,
  founder,
}: {
  module: "categories" | "regions";
  founder: boolean;
}) {
  const { user, language } = useMekong();
  const en = language === "en";
  const fetch = useServerFn(getPlaceManagement);
  const save = useServerFn(saveTaxonomy);
  const client = useQueryClient();
  const [editing, setEditing] = useState<
    Management["categories"][number] | Management["regions"][number] | "new" | null
  >(null);
  const [error, setError] = useState("");
  const query = useQuery({
    queryKey: ["private", "taxonomy", user?.id],
    queryFn: () => fetch({ data: { page: 0, search: "", status: "all", businesses: false } }),
  });
  const mutation = useMutation({
    mutationFn: (form: FormData) =>
      save({
        data: {
          table: module === "categories" ? "place_categories" : "geographic_regions",
          id: editing && editing !== "new" ? editing.id : null,
          name: String(form.get("name")),
          name_vi: String(form.get("name_vi")),
          slug: String(form.get("slug") ?? "region"),
          active: form.get("active") === "on",
          sort_order: Number(form.get("sort_order") ?? 0),
          kind:
            form.get("kind") === "country"
              ? "country"
              : form.get("kind") === "region"
                ? "region"
                : form.get("kind") === "province"
                  ? "province"
                  : form.get("kind") === "district"
                    ? "district"
                    : "city",
          parent_id: String(form.get("parent_id") ?? "") || null,
        },
      }),
    onSuccess: () => {
      setEditing(null);
      client.invalidateQueries();
      toast.success(en ? "Saved" : "Đã lưu");
    },
    onError: (e) => setError(e.message),
  });
  const rows = module === "categories" ? query.data?.categories : query.data?.regions;
  const row = editing && editing !== "new" ? editing : null;
  return (
    <>
      <div className="flex items-center justify-between gap-3 mb-5">
        <p className="muted-note">
          {en
            ? "Existing place records remain linked when labels or visibility change."
            : "Giữ liên kết địa điểm khi thay đổi nhãn hoặc trạng thái."}
        </p>
        <Button
          disabled={!founder}
          onClick={() => {
            setEditing("new");
            setError("");
          }}
        >
          <Plus />
          {en ? "Add" : "Thêm"}
        </Button>
      </div>
      {!founder && (
        <p className="muted-note">
          {en
            ? "Only the verified founder can change categories and regions."
            : "Chỉ sáng lập được thay đổi danh mục và khu vực."}
        </p>
      )}
      {query.isPending && <p>{en ? "Loading…" : "Đang tải…"}</p>}
      {query.isError && <p role="alert">{query.error.message}</p>}
      {rows?.map((item) => (
        <div className="admin-row" key={item.id}>
          <div>
            <p>{language === "vi" ? item.name_vi : item.name}</p>
            <small>
              {"slug" in item ? item.slug : item.kind} ·{" "}
              {item.active ? (en ? "Active" : "Hoạt động") : en ? "Hidden" : "Ẩn"}
            </small>
          </div>
          <Button
            variant="outline"
            size="icon"
            title={en ? "Edit" : "Sửa"}
            aria-label={`${en ? "Edit" : "Sửa"} ${item.name}`}
            disabled={!founder}
            onClick={() => {
              setEditing(item);
              setError("");
            }}
          >
            <Pencil />
          </Button>
        </div>
      ))}
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) setEditing(null);
        }}
      >
        <DialogContent className="dialog-body">
          <DialogHeader>
            <DialogTitle>
              {en ? "Manage" : "Quản lý"}{" "}
              {module === "categories" ? (en ? "category" : "danh mục") : en ? "region" : "khu vực"}
            </DialogTitle>
            <DialogDescription>
              {en
                ? "Hide unused entries to retain existing links."
                : "Ẩn mục không sử dụng để giữ liên kết hiện tại."}
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <form
              key={row?.id ?? "new"}
              onSubmit={(e) => {
                e.preventDefault();
                setError("");
                mutation.mutate(new FormData(e.currentTarget));
              }}
            >
              <div className="field">
                <label htmlFor="taxonomy-name">{en ? "English name" : "Tên tiếng Anh"}</label>
                <Input
                  id="taxonomy-name"
                  name="name"
                  required
                  maxLength={100}
                  defaultValue={row?.name ?? ""}
                />
              </div>
              <div className="field">
                <label htmlFor="taxonomy-vi">{en ? "Vietnamese name" : "Tên tiếng Việt"}</label>
                <Input
                  id="taxonomy-vi"
                  name="name_vi"
                  required
                  maxLength={100}
                  defaultValue={row?.name_vi ?? ""}
                />
              </div>
              {module === "categories" ? (
                <>
                  <div className="field">
                    <label htmlFor="taxonomy-slug">
                      {en ? "Permanent identifier" : "Mã cố định"}
                    </label>
                    <Input
                      id="taxonomy-slug"
                      name="slug"
                      required
                      maxLength={30}
                      pattern="[a-z][a-z0-9-]*"
                      readOnly={Boolean(row)}
                      defaultValue={row && "slug" in row ? row.slug : ""}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="taxonomy-order">{en ? "Display order" : "Thứ tự"}</label>
                    <Input
                      id="taxonomy-order"
                      type="number"
                      name="sort_order"
                      min={0}
                      max={999}
                      defaultValue={row && "sort_order" in row ? row.sort_order : 0}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="field">
                    <label htmlFor="region-kind">{en ? "Region level" : "Cấp khu vực"}</label>
                    <select
                      id="region-kind"
                      name="kind"
                      className="field-select"
                      defaultValue={row && "kind" in row ? row.kind : "city"}
                    >
                      <option value="country">{en ? "Country" : "Quốc gia"}</option>
                      <option value="region">{en ? "Region" : "Vùng"}</option>
                      <option value="province">{en ? "Province" : "Tỉnh"}</option>
                      <option value="city">{en ? "City" : "Thành phố"}</option>
                      <option value="district">{en ? "District" : "Quận/huyện"}</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="region-parent">{en ? "Parent region" : "Khu vực cha"}</label>
                    <select
                      id="region-parent"
                      name="parent_id"
                      className="field-select"
                      defaultValue={row && "parent_id" in row ? (row.parent_id ?? "") : ""}
                    >
                      <option value="">{en ? "None" : "Không"}</option>
                      {query.data?.regions
                        .filter((r) => r.id !== row?.id)
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {language === "vi" ? r.name_vi : r.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </>
              )}
              <label className="evidence-row">
                <input type="checkbox" name="active" defaultChecked={row?.active ?? true} />
                {en ? "Visible to visitors" : "Hiển thị công khai"}
              </label>
              {error && (
                <p className="form-errors" role="alert">
                  {error}
                </p>
              )}
              <Button disabled={mutation.isPending}>{en ? "Save changes" : "Lưu thay đổi"}</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
