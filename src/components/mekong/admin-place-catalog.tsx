import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getPlaceItems, savePlaceItem, deletePlaceItem } from "@/lib/mekong/places.functions";
import { FIAT_CODES, originalPrice } from "@/lib/mekong/place-validation";
import { useMekong } from "./context";
type Item = Awaited<ReturnType<typeof getPlaceItems>>[number];
export function AdminPlaceCatalog({ placeId }: { placeId: string }) {
  const { user, language } = useMekong();
  const en = language === "en";
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState("");
  const fetch = useServerFn(getPlaceItems);
  const save = useServerFn(savePlaceItem);
  const remove = useServerFn(deletePlaceItem);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["private", "place-catalog", user?.id, placeId],
    queryFn: () => fetch({ data: placeId }),
  });
  const mutation = useMutation({
    mutationFn: (form: FormData) =>
      save({
        data: {
          id: editing && editing !== "new" ? editing.id : null,
          place_id: placeId,
          kind:
            form.get("kind") === "product"
              ? "product"
              : form.get("kind") === "service"
                ? "service"
                : "menu",
          name: String(form.get("name")),
          name_vi: String(form.get("name_vi")),
          description: String(form.get("description")),
          description_vi: String(form.get("description_vi")),
          price_amount:
            String(form.get("price_amount")) === "" ? null : Number(form.get("price_amount")),
          currency_code: String(form.get("currency_code")),
          active: form.get("active") === "on",
          sort_order: Number(form.get("sort_order")),
        },
      }),
    onSuccess: () => {
      setEditing(null);
      client.invalidateQueries();
    },
    onError: (e) => setError(e.message),
  });
  const deletion = useMutation({
    mutationFn: (id: string) => remove({ data: id }),
    onSuccess: () => {
      setDeleting(null);
      client.invalidateQueries();
    },
    onError: (e) => setError(e.message),
  });
  const item = editing && editing !== "new" ? editing : null;
  return (
    <section className="founder-section">
      <div className="founder-section-title">
        <h2>{en ? "Menu, products & services" : "Thực đơn, sản phẩm & dịch vụ"}</h2>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setEditing("new");
            setError("");
          }}
        >
          <Plus />
          {en ? "Add item" : "Thêm mục"}
        </Button>
      </div>
      <p className="muted-note mb-4">
        {en
          ? "Original fiat prices only. Live fiat/Pi conversion and checkout are not active."
          : "Chỉ giá tiền gốc. Chưa bật quy đổi tiền/Pi hay thanh toán."}
      </p>
      {query.isPending && <p>{en ? "Loading…" : "Đang tải…"}</p>}
      {query.isError && <p role="alert">{query.error.message}</p>}
      {query.data?.map((i) => (
        <div className="admin-row" key={i.id}>
          <div>
            <p>{i.name}</p>
            <small>
              {i.kind} · {originalPrice(i.price_amount, i.currency_code, language)} ·{" "}
              {i.active ? (en ? "Visible" : "Hiện") : en ? "Hidden" : "Ẩn"}
            </small>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label={`Edit ${i.name}`}
              onClick={() => {
                setEditing(i);
                setError("");
              }}
            >
              <Pencil />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label={`Delete ${i.name}`}
              onClick={() => setDeleting(i.id)}
            >
              <Trash2 />
            </Button>
          </div>
        </div>
      ))}
      {deleting && (
        <div className="place-confirm">
          <p>{en ? "Delete this catalog item?" : "Xóa mục này?"}</p>
          <Button
            type="button"
            variant="destructive"
            disabled={deletion.isPending}
            onClick={() => deletion.mutate(deleting)}
          >
            {en ? "Confirm deletion" : "Xác nhận xóa"}
          </Button>
          <Button type="button" variant="outline" onClick={() => setDeleting(null)}>
            {en ? "Cancel" : "Hủy"}
          </Button>
        </div>
      )}
      {editing && (
        <form
          className="place-catalog-editor"
          key={item?.id ?? "new"}
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate(new FormData(e.currentTarget));
          }}
        >
          <div className="field-row">
            <div className="field">
              <label htmlFor="item-kind">{en ? "Item type" : "Loại mục"}</label>
              <select
                id="item-kind"
                name="kind"
                className="field-select"
                defaultValue={item?.kind ?? "menu"}
              >
                <option value="menu">{en ? "Menu" : "Thực đơn"}</option>
                <option value="product">{en ? "Product" : "Sản phẩm"}</option>
                <option value="service">{en ? "Service" : "Dịch vụ"}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="item-order">{en ? "Order" : "Thứ tự"}</label>
              <Input
                id="item-order"
                name="sort_order"
                type="number"
                min={0}
                max={999}
                defaultValue={item?.sort_order ?? 0}
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="item-name">{en ? "English item name" : "Tên tiếng Anh"}</label>
              <Input
                id="item-name"
                name="name"
                required
                maxLength={120}
                defaultValue={item?.name ?? ""}
              />
            </div>
            <div className="field">
              <label htmlFor="item-vi">{en ? "Vietnamese item name" : "Tên tiếng Việt"}</label>
              <Input
                id="item-vi"
                name="name_vi"
                maxLength={120}
                defaultValue={item?.name_vi ?? ""}
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="item-description">
                {en ? "English item description" : "Mô tả tiếng Anh"}
              </label>
              <Textarea
                id="item-description"
                name="description"
                maxLength={1500}
                defaultValue={item?.description ?? ""}
              />
            </div>
            <div className="field">
              <label htmlFor="item-description-vi">
                {en ? "Vietnamese item description" : "Mô tả tiếng Việt"}
              </label>
              <Textarea
                id="item-description-vi"
                name="description_vi"
                maxLength={1500}
                defaultValue={item?.description_vi ?? ""}
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="item-price">{en ? "Original price" : "Giá gốc"}</label>
              <Input
                id="item-price"
                name="price_amount"
                type="number"
                min={0}
                max={999999999999}
                step="0.0001"
                defaultValue={item?.price_amount ?? ""}
              />
            </div>
            <div className="field">
              <label htmlFor="item-currency">
                {en ? "Original fiat currency" : "Mã tiền tệ gốc"}
              </label>
              <select
                id="item-currency"
                name="currency_code"
                className="field-select"
                defaultValue={item?.currency_code ?? "VND"}
              >
                {FIAT_CODES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <label className="evidence-row">
            <input type="checkbox" name="active" defaultChecked={item?.active ?? true} />
            {en ? "Visible" : "Hiển thị"}
          </label>
          <div className="flex gap-2">
            <Button disabled={mutation.isPending}>{en ? "Save item" : "Lưu mục"}</Button>
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              {en ? "Cancel" : "Hủy"}
            </Button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="form-errors">
          {error}
        </p>
      )}
    </section>
  );
}
