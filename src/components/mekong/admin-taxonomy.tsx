import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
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
 const uiCopy = useUiCopy();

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
      toast.success(en ? uiCopy.u_58985892fb : uiCopy.u_58985892fb);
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
            ? uiCopy.u_b09f4af754
            : uiCopy.u_b09f4af754}
        </p>
        <Button
          disabled={!founder}
          onClick={() => {
            setEditing("new");
            setError("");
          }}
        >
          <Plus />
          {en ? uiCopy.u_cc88682f18 : uiCopy.u_cc88682f18}
        </Button>
      </div>
      {!founder && (
        <p className="muted-note">
          {en
            ? uiCopy.u_20e585dd2b
            : uiCopy.u_20e585dd2b}
        </p>
      )}
      {query.isPending && <p>{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p>}
      {query.isError && <p role="alert">{query.error.message}</p>}
      {rows?.map((item) => (
        <div className="admin-row" key={item.id}>
          <div>
            <p>{language === "vi" ? item.name_vi : item.name}</p>
            <small>
              {"slug" in item ? item.slug : item.kind} ·{" "}
              {item.active ? (en ? uiCopy.u_ad939f0450 : uiCopy.u_ad939f0450) : en ? uiCopy.u_f4ea7c3071 : uiCopy.u_f4ea7c3071}
            </small>
          </div>
          <Button
            variant="outline"
            size="icon"
            title={en ? uiCopy.u_0963749f2c : uiCopy.u_0963749f2c}
            aria-label={`${en ? uiCopy.u_0963749f2c : uiCopy.u_0963749f2c} ${item.name}`}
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
              {en ? uiCopy.u_320c0d21d7 : uiCopy.u_320c0d21d7}{" "}
              {module === "categories" ? (en ? "category" : "category") : en ? "region" : "region"}
            </DialogTitle>
            <DialogDescription>
              {en
                ? uiCopy.u_74f6a6ddc0
                : uiCopy.u_74f6a6ddc0}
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
                <label htmlFor="taxonomy-name">{en ? uiCopy.u_cc08b1cc73 : uiCopy.u_cc08b1cc73}</label>
                <Input
                  id="taxonomy-name"
                  name="name"
                  required
                  maxLength={100}
                  defaultValue={row?.name ?? ""}
                />
              </div>
              <div className="field">
                <label htmlFor="taxonomy-vi">{en ? uiCopy.u_8e6d8b4631 : uiCopy.u_8e6d8b4631}</label>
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
                      {en ? uiCopy.u_df82724769 : uiCopy.u_df82724769}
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
                    <label htmlFor="taxonomy-order">{en ? uiCopy.u_e207454bf8 : uiCopy.u_e207454bf8}</label>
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
                    <label htmlFor="region-kind">{en ? uiCopy.u_c883f03d41 : uiCopy.u_c883f03d41}</label>
                    <select
                      id="region-kind"
                      name="kind"
                      className="field-select"
                      defaultValue={row && "kind" in row ? row.kind : "city"}
                    >
                      <option value="country">{en ? uiCopy.u_99962bacb4 : uiCopy.u_99962bacb4}</option>
                      <option value={"region"}>{en ? uiCopy.u_441b4dde7e : uiCopy.u_441b4dde7e}</option>
                      <option value="province">{en ? uiCopy.u_f969fb25b7 : uiCopy.u_f969fb25b7}</option>
                      <option value="city">{en ? uiCopy.u_bc2f1b8969 : uiCopy.u_bc2f1b8969}</option>
                      <option value="district">{en ? uiCopy.u_1beb380cc3 : uiCopy.u_1beb380cc3}</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="region-parent">{en ? uiCopy.u_b89780aa31 : uiCopy.u_b89780aa31}</label>
                    <select
                      id="region-parent"
                      name="parent_id"
                      className="field-select"
                      defaultValue={row && "parent_id" in row ? (row.parent_id ?? "") : ""}
                    >
                      <option value="">{en ? uiCopy.u_3b4a527f1d : uiCopy.u_3b4a527f1d}</option>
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
                {en ? uiCopy.u_2422730a66 : uiCopy.u_2422730a66}
              </label>
              {error && (
                <p className="form-errors" role="alert">
                  {error}
                </p>
              )}
              <Button disabled={mutation.isPending}>{en ? uiCopy.u_c05f72bd8c : uiCopy.u_c05f72bd8c}</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
