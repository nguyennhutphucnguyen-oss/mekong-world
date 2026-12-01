import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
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
import { Money } from "./money";
type Item = Awaited<ReturnType<typeof getPlaceItems>>[number];
export function AdminPlaceCatalog({ placeId }: { placeId: string }) {
 const uiCopy = useUiCopy();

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
        <h2>{en ? uiCopy.u_9ec3b72536 : uiCopy.u_9ec3b72536}</h2>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setEditing("new");
            setError("");
          }}
        >
          <Plus />
          {en ? uiCopy.u_82527a4b72 : uiCopy.u_82527a4b72}
        </Button>
      </div>
      {query.isPending && <p>{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p>}
      {query.isError && <p role="alert">{query.error.message}</p>}
      {query.data?.map((i) => (
        <div className="admin-row" key={i.id}>
          <div>
            <p>{i.name}</p>
            <small>
              {i.kind} · {originalPrice(i.price_amount, i.currency_code, language)} ·{" "}
              {i.active ? (en ? uiCopy.u_36fd92c123 : uiCopy.u_36fd92c123) : en ? uiCopy.u_f4ea7c3071 : uiCopy.u_f4ea7c3071}
            </small>
            {i.price_amount!==null&&<Money amount={i.price_amount} currency={i.currency_code}/>}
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
          <p>{en ? uiCopy.u_fcfc4de6d9 : uiCopy.u_fcfc4de6d9}</p>
          <Button
            type="button"
            variant="destructive"
            disabled={deletion.isPending}
            onClick={() => deletion.mutate(deleting)}
          >
            {en ? uiCopy.u_386f8ff3a8 : uiCopy.u_386f8ff3a8}
          </Button>
          <Button type="button" variant="outline" onClick={() => setDeleting(null)}>
            {en ? uiCopy.u_34ca764caf : uiCopy.u_34ca764caf}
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
              <label htmlFor="item-kind">{en ? uiCopy.u_32891c3ec3 : uiCopy.u_32891c3ec3}</label>
              <select
                id="item-kind"
                name="kind"
                className="field-select"
                defaultValue={item?.kind ?? "menu"}
              >
                <option value="menu">{en ? uiCopy.u_589a003f80 : uiCopy.u_589a003f80}</option>
                <option value="product">{en ? uiCopy.u_2a8479d859 : uiCopy.u_2a8479d859}</option>
                <option value="service">{en ? uiCopy.u_2c50939960 : uiCopy.u_2c50939960}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="item-order">{en ? uiCopy.u_e207454bf8 : uiCopy.u_e207454bf8}</label>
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
              <label htmlFor="item-name">{en ? uiCopy.u_cc08b1cc73 : uiCopy.u_cc08b1cc73}</label>
              <Input
                id="item-name"
                name="name"
                required
                maxLength={120}
                defaultValue={item?.name ?? ""}
              />
            </div>
            <div className="field">
              <label htmlFor="item-vi">{en ? uiCopy.u_8e6d8b4631 : uiCopy.u_8e6d8b4631}</label>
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
                {en ? uiCopy.u_9a4bf63009 : uiCopy.u_9a4bf63009}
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
                {en ? uiCopy.u_83e9d352b7 : uiCopy.u_83e9d352b7}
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
              <label htmlFor="item-price">{en ? uiCopy.u_70f6ecdea1 : uiCopy.u_70f6ecdea1}</label>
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
                {en ? uiCopy.u_b455a0f221 : uiCopy.u_b455a0f221}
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
            {en ? uiCopy.u_2a48ea973e : uiCopy.u_2a48ea973e}
          </label>
          <div className="flex gap-2">
            <Button disabled={mutation.isPending}>{en ? uiCopy.u_f41430e48d : uiCopy.u_f41430e48d}</Button>
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              {en ? uiCopy.u_34ca764caf : uiCopy.u_34ca764caf}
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
