import { useSecureUpload } from "@/components/mekong/use-secure-upload";
import { COUNTRY_CODES, countryName } from "@/lib/mekong/countries";
import { FIAT_CODES } from "@/lib/mekong/place-validation";
import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Upload, X, ArrowUp, ArrowDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  getPlaceManagement,
  savePlace,
  checkPlaceDuplicates,
  getAdminPlacePhotos,
} from "@/lib/mekong/places.functions";
import { placeSchema, type PlaceInput } from "@/lib/mekong/place-validation";
import { useMekong } from "./context";
import { BusinessPayments } from "./business-payments";
import { AdminPlaceCatalog } from "./admin-place-catalog";
type Data = Awaited<ReturnType<typeof getPlaceManagement>>;
type Place = Data["places"][number];
export function AdminPlaceEditor({
  place,
  data,
  onClose,
  businesses,
}: {
  place: Place | null;
  data: Data;
  onClose: () => void;
  businesses: boolean;
}) {
  const secureUpload = useSecureUpload();
  const { user, language } = useMekong();
  const en = language === "en";
  const [cover, setCover] = useState<string | null>(place?.cover_path ?? null);
  const [gallery, setGallery] = useState<string[]>(place?.gallery_paths ?? []);
  const [localPhotos, setLocalPhotos] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [duplicateAcknowledged, setDuplicateAcknowledged] = useState(false);
  const [duplicates, setDuplicates] = useState<Awaited<ReturnType<typeof checkPlaceDuplicates>>>(
    [],
  );
  const initialTranslations =
    place?.translations &&
    typeof place.translations === "object" &&
    !Array.isArray(place.translations)
      ? Object.entries(place.translations).flatMap(([code, entry]) =>
          typeof entry === "object" && entry !== null && !Array.isArray(entry)
            ? [
                {
                  code,
                  name: typeof entry["name"] === "string" ? entry["name"] : "",
                  description: typeof entry["description"] === "string" ? entry["description"] : "",
                },
              ]
            : [],
        )
      : [];
  const [translations, setTranslations] = useState(initialTranslations);
  const [langCode, setLangCode] = useState("");
  const save = useServerFn(savePlace);
  const check = useServerFn(checkPlaceDuplicates);
  const client = useQueryClient();
  const fetchPhotos = useServerFn(getAdminPlacePhotos);
  const photos = useQuery({
    queryKey: ["private", "place-photos", user?.id, place?.id],
    enabled: Boolean(place),
    queryFn: () => {
      if (!place) throw new Error("Place required");
      return fetchPhotos({ data: place.id });
    },
    refetchInterval: 240000,
  });
  function readForm(form: HTMLFormElement): PlaceInput {
    const f = new FormData(form);
    const str = (key: string) => String(f.get(key) ?? "");
    const num = (key: string) => (str(key) ? Number(str(key)) : null);
    return placeSchema.parse({
      id: place?.id ?? null,
      country_code: str("country_code"),locality:str("locality"),currency_code:str("currency_code"),vegetarian:f.get("vegetarian")==="on",serves_beer:f.get("serves_beer")==="on",business_status:str("business_status"),status_as_of:str("status_as_of")||null,season_months:f.getAll("season_months").map(Number),
      name: str("name"),
      name_vi: str("name_vi"),
      category_id: str("category_id"),
      region_id: str("region_id") || null,
      city: str("city"),
      province: str("province"),
      description: str("description"),
      description_vi: str("description_vi"),
      address: str("address"),
      opening_hours: str("opening_hours"),
      contact: str("contact"),
      google_maps_url: str("google_maps_url"),
      latitude: num("latitude"),
      longitude: num("longitude"),
      cover_path: cover,
      gallery_paths: gallery,
      translations: Object.fromEntries(
        translations.map((t) => [t.code, { name: t.name, description: t.description }]),
      ),
      is_business: f.get("is_business") === "on",
      is_published: f.get("is_published") === "on",
      is_demo: f.get("is_demo") === "on",
      featured: f.get("featured") === "on",
      duplicate_acknowledged: duplicateAcknowledged,
    });
  }
  const mutation = useMutation({
    mutationFn: (values: PlaceInput) => save({ data: values }),
    onSuccess: () => {
      client.invalidateQueries();
      onClose();
    },
    onError: (e) => setError(e.message),
  });
  async function upload(files: FileList | null, isCover: boolean) {
    if (!user || !files?.length) return;
    const list = Array.from(files);
    if ((!isCover && gallery.length + list.length > 12) || (isCover && list.length > 1)) {
      setError(
        en ? "Maximum 12 gallery photos and one cover." : "Tối đa 12 ảnh thư viện và một ảnh bìa.",
      );
      return;
    }
    setUploading(true);
    setError("");
    try {
      for (const file of list) {
        const ext = (
          { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<
            string,
            string
          >
        )[file.type];
        if (!ext || file.size > 10 * 1024 * 1024)
          throw new Error(
            en
              ? "JPEG, PNG or WebP, up to 10 MB per image."
              : "JPEG, PNG hoặc WebP, tối đa 10 MB mỗi ảnh.",
          );
        const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
        const result = await secureUpload("place-media", path, file, { contentType: file.type });
        if (result.error) throw new Error("Photo upload failed");
        const signed = await supabase.storage.from("place-media").createSignedUrl(path, 300);
        if (signed.error) throw new Error("Photo preview unavailable");
        setLocalPhotos((previous) => ({ ...previous, [path]: signed.data.signedUrl }));
        if (isCover) setCover(path);
        else setGallery((previous) => [...previous, path]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }
  return (
    <div>
      <form
        id="place-editor-form"
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          try {
            mutation.mutate(readForm(e.currentTarget));
          } catch (e) {
            setError(e instanceof Error ? e.message : "Check the fields");
          }
        }}
      >
        <div className="field-row"><label className="field">{en?"Country / territory":"Quốc gia / lãnh thổ"}<select name="country_code" className="field-select" defaultValue={place?.country_code??"VN"}>{COUNTRY_CODES.map(c=><option key={c} value={c}>{countryName(c,language)}</option>)}</select></label><label className="field">{en?"Local currency":"Tiền tệ địa phương"}<select name="currency_code" className="field-select" defaultValue={place?.currency_code??"VND"}>{FIAT_CODES.map(c=><option key={c}>{c}</option>)}</select></label></div>
        <label className="field">{en?"Locality":"Địa phương"}<Input name="locality" defaultValue={place?.locality??""} maxLength={100}/></label>
        <div className="field-row"><label className="field">{en?"Business status":"Tình trạng hoạt động"}<select name="business_status" className="field-select" defaultValue={place?.business_status??"unknown"}>{["unknown","operating","temporarily_closed","permanently_closed","seasonal"].map(v=><option key={v} value={v}>{v.replaceAll("_"," ")}</option>)}</select></label><label className="field">{en?"Status date":"Ngày cập nhật tình trạng"}<Input name="status_as_of" type="date" defaultValue={place?.status_as_of??""}/></label></div>
        <div className="place-toggles"><label className="evidence-row"><input type="checkbox" name="vegetarian" defaultChecked={place?.vegetarian??false}/>{en?"Vegetarian":"Chay"}</label><label className="evidence-row"><input type="checkbox" name="serves_beer" defaultChecked={place?.serves_beer??false}/>{en?"Serves beer":"Có bia"}</label></div><div className="season-months">{Array.from({length:12},(_,i)=>i+1).map(n=><label className="evidence-row" key={n}><input type="checkbox" name="season_months" value={n} defaultChecked={place?.season_months.includes(n)??false}/>{n}</label>)}</div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="place-name">{en ? "English place name" : "Tên tiếng Anh"}</label>
            <Input
              id="place-name"
              name="name"
              required
              maxLength={120}
              defaultValue={place?.name ?? ""}
            />
          </div>
          <div className="field">
            <label htmlFor="place-name-vi">{en ? "Vietnamese place name" : "Tên tiếng Việt"}</label>
            <Input
              id="place-name-vi"
              name="name_vi"
              required
              maxLength={120}
              defaultValue={place?.name_vi ?? ""}
            />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="place-category">{en ? "Category" : "Danh mục"}</label>
            <select
              id="place-category"
              name="category_id"
              required
              className="field-select"
              defaultValue={place?.category_id ?? ""}
            >
              <option value="">{en ? "Select category" : "Chọn danh mục"}</option>
              {data.categories
                .filter((c) => c.active && !["tourism", "shopping"].includes(c.slug))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {language === "vi" ? c.name_vi : c.name}
                  </option>
                ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="place-region">{en ? "Geographic region" : "Khu vực địa lý"}</label>
            <select
              id="place-region"
              name="region_id"
              className="field-select"
              defaultValue={place?.region_id ?? ""}
            >
              <option value="">{en ? "No region selected" : "Chưa chọn khu vực"}</option>
              {data.regions
                .filter((r) => r.active)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {language === "vi" ? r.name_vi : r.name} · {r.kind}
                  </option>
                ))}
            </select>
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="place-city">{en ? "City / locality" : "Thành phố / địa phương"}</label>
            <Input
              id="place-city"
              name="city"
              required
              maxLength={100}
              defaultValue={place?.city ?? "Sa Dec"}
            />
          </div>
          <div className="field">
            <label htmlFor="place-province">{en ? "Province" : "Tỉnh"}</label>
            <Input
              id="place-province"
              name="province"
              required
              maxLength={100}
              defaultValue={place?.province ?? "Dong Thap"}
            />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="place-description">
              {en ? "English description" : "Mô tả tiếng Anh"}
            </label>
            <Textarea
              id="place-description"
              name="description"
              maxLength={5000}
              rows={5}
              defaultValue={place?.description ?? ""}
            />
          </div>
          <div className="field">
            <label htmlFor="place-description-vi">
              {en ? "Vietnamese description" : "Mô tả tiếng Việt"}
            </label>
            <Textarea
              id="place-description-vi"
              name="description_vi"
              maxLength={5000}
              rows={5}
              defaultValue={place?.description_vi ?? ""}
            />
          </div>
        </div>
        <section className="place-editor-section">
          <h3>{en ? "Additional languages" : "Ngôn ngữ bổ sung"}</h3>
          {translations.map((t, index) => (
            <div key={t.code}>
              <div className="flex justify-between items-center mb-2">
                <strong>{t.code}</strong>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove ${t.code}`}
                  onClick={() =>
                    setTranslations((previous) => previous.filter((_, i) => i !== index))
                  }
                >
                  <X />
                </Button>
              </div>
              <Input
                aria-label={`${t.code} name`}
                value={t.name}
                maxLength={120}
                onChange={(e) =>
                  setTranslations((previous) =>
                    previous.map((entry, i) =>
                      i === index ? { ...entry, name: e.target.value } : entry,
                    ),
                  )
                }
              />
              <Textarea
                className="mt-2 mb-4"
                aria-label={`${t.code} description`}
                value={t.description}
                maxLength={5000}
                onChange={(e) =>
                  setTranslations((previous) =>
                    previous.map((entry, i) =>
                      i === index ? { ...entry, description: e.target.value } : entry,
                    ),
                  )
                }
              />
            </div>
          ))}
          <div className="flex gap-2">
            <Input
              aria-label={en ? "New language code" : "Mã ngôn ngữ mới"}
              placeholder="fr"
              value={langCode}
              maxLength={5}
              onChange={(e) => setLangCode(e.target.value)}
            />
            <Button
              type="button"
              variant="outline"
              disabled={
                !/^[a-z]{2}(-[A-Z]{2})?$/.test(langCode) ||
                ["en", "vi"].includes(langCode) ||
                translations.some((t) => t.code === langCode) ||
                translations.length >= 10
              }
              onClick={() => {
                setTranslations((previous) => [
                  ...previous,
                  { code: langCode, name: "", description: "" },
                ]);
                setLangCode("");
              }}
            >
              {en ? "Add language" : "Thêm ngôn ngữ"}
            </Button>
          </div>
        </section>
        <div className="field mt-5">
          <label htmlFor="place-address">{en ? "Street address" : "Địa chỉ"}</label>
          <Input
            id="place-address"
            name="address"
            maxLength={500}
            defaultValue={place?.address ?? ""}
          />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="place-lat">{en ? "Latitude" : "Vĩ độ"}</label>
            <Input
              id="place-lat"
              name="latitude"
              type="number"
              step="any"
              min={-90}
              max={90}
              defaultValue={place?.latitude ?? ""}
            />
          </div>
          <div className="field">
            <label htmlFor="place-lng">{en ? "Longitude" : "Kinh độ"}</label>
            <Input
              id="place-lng"
              name="longitude"
              type="number"
              step="any"
              min={-180}
              max={180}
              defaultValue={place?.longitude ?? ""}
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="place-maps">{en ? "Google Maps link" : "Liên kết Google Maps"}</label>
          <Input
            id="place-maps"
            name="google_maps_url"
            type="url"
            maxLength={500}
            defaultValue={place?.google_maps_url ?? ""}
          />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="place-hours">{en ? "Opening hours" : "Giờ mở cửa"}</label>
            <Textarea
              id="place-hours"
              name="opening_hours"
              maxLength={1000}
              defaultValue={place?.opening_hours ?? ""}
            />
          </div>
          <div className="field">
            <label htmlFor="place-contact">
              {en ? "Contact information" : "Thông tin liên hệ"}
            </label>
            <Textarea
              id="place-contact"
              name="contact"
              maxLength={500}
              defaultValue={place?.contact ?? ""}
            />
          </div>
        </div>
        <section className="place-editor-section">
          <h3>{en ? "Cover photo" : "Ảnh bìa"}</h3>
          {cover && (
            <div className="place-cover-preview">
              {(localPhotos[cover] ?? photos.data?.[cover] ?? place?.cover_url) ? (
                <img
                  src={localPhotos[cover] ?? photos.data?.[cover] ?? place?.cover_url ?? ""}
                  alt={en ? "Cover preview" : "Xem ảnh bìa"}
                />
              ) : (
                <p>{en ? "Saved cover photo" : "Ảnh bìa đã lưu"}</p>
              )}
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={en ? "Remove cover" : "Bỏ ảnh bìa"}
                onClick={() => setCover(null)}
              >
                <X />
              </Button>
            </div>
          )}
          <label className="place-upload-label">
            <Upload size={16} />
            {en ? "Upload cover photo" : "Tải ảnh bìa"}
            <input
              type="file"
              aria-label={en ? "Cover photo upload" : "Tải ảnh bìa"}
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(e) => {
                void upload(e.target.files, true);
                e.currentTarget.value = "";
              }}
            />
          </label>
        </section>
        <section className="place-editor-section">
          <h3>
            {en ? "Gallery photos" : "Ảnh thư viện"} · {gallery.length}/12
          </h3>
          <div className="place-gallery-manager">
            {gallery.map((path, index) => (
              <div key={path}>
                {(localPhotos[path] ?? photos.data?.[path]) ? (
                  <img
                    src={localPhotos[path] ?? photos.data?.[path]}
                    alt={`Gallery ${index + 1}`}
                  />
                ) : (
                  <span>
                    {en ? "Saved photo" : "Ảnh đã lưu"} {index + 1}
                  </span>
                )}
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label={`Move photo ${index + 1} up`}
                    disabled={index === 0}
                    onClick={() =>
                      setGallery((previous) => {
                        const copy = [...previous];
                        const a = copy[index];
                        const b = copy[index - 1];
                        if (a && b) {
                          copy[index - 1] = a;
                          copy[index] = b;
                        }
                        return copy;
                      })
                    }
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label={`Move photo ${index + 1} down`}
                    disabled={index === gallery.length - 1}
                    onClick={() =>
                      setGallery((previous) => {
                        const copy = [...previous];
                        const a = copy[index];
                        const b = copy[index + 1];
                        if (a && b) {
                          copy[index + 1] = a;
                          copy[index] = b;
                        }
                        return copy;
                      })
                    }
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label={`Remove photo ${index + 1}`}
                    onClick={() => setGallery((previous) => previous.filter((p) => p !== path))}
                  >
                    <X />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <label className="place-upload-label">
            <Upload size={16} />
            {en ? "Upload gallery photos" : "Tải ảnh thư viện"}
            <input
              type="file"
              multiple
              aria-label={en ? "Gallery photo upload" : "Tải ảnh thư viện"}
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading || gallery.length >= 12}
              onChange={(e) => {
                void upload(e.target.files, false);
                e.currentTarget.value = "";
              }}
            />
          </label>
          <p className="muted-note">
            {en ? "JPEG, PNG, WebP · 10 MB per image" : "JPEG, PNG, WebP · 10 MB mỗi ảnh"}
          </p>
        </section>
        <div className="place-toggles">
          {[
            {
              name: "is_business",
              label: en ? "Business listing" : "Doanh nghiệp",
              value: place?.is_business ?? businesses,
            },
            {
              name: "is_published",
              label: en ? "Published" : "Công khai",
              value: place?.is_published ?? false,
            },
            {
              name: "featured",
              label: en ? "Featured" : "Nổi bật",
              value: place?.featured ?? false,
            },
            {
              name: "is_demo",
              label: en ? "Demo / illustrative guide" : "Hướng dẫn mẫu / minh họa",
              value: place?.is_demo ?? false,
            },
          ].map((toggle) => (
            <label className="evidence-row" key={toggle.name}>
              <input type="checkbox" name={toggle.name} defaultChecked={toggle.value} />
              {toggle.label}
            </label>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            const form = document.getElementById("place-editor-form");
            if (!(form instanceof HTMLFormElement)) return;
            try {
              const values = readForm(form);
              const matches = await check({
                data: {
                  id: values.id,country:values.country_code,city:values.city,
                  name: values.name,
                  address: values.address,
                  latitude: values.latitude,
                  longitude: values.longitude,
                },
              });
              setDuplicates(matches);
              setError(
                matches.length
                  ? ""
                  : en
                    ? "No duplicate matches found."
                    : "Không tìm thấy trùng lặp.",
              );
            } catch (e) {
              setError(e instanceof Error ? e.message : "Check failed");
            }
          }}
        >
          <Search />
          {en ? "Check duplicates" : "Kiểm tra trùng lặp"}
        </Button>
        {duplicates.length > 0 && (
          <div className="place-duplicate-warning">
            <strong>{en ? "Possible matches" : "Có thể trùng lặp"}</strong>
            {duplicates.map((d) => (
              <p key={d.id}>
                {d.name} · {d.address || d.city}
              </p>
            ))}
          </div>
        )}
        <label className="evidence-row">
          <input
            type="checkbox"
            checked={duplicateAcknowledged}
            onChange={(e) => setDuplicateAcknowledged(e.target.checked)}
          />
          {en
            ? "I reviewed possible duplicates; this is a separate place."
            : "Đã xem trùng lặp; đây là địa điểm riêng."}
        </label>
        {error && (
          <p className="form-errors" role="alert">
            {error}
          </p>
        )}
        <div className="place-editor-actions">
          <Button disabled={mutation.isPending || uploading}>
            {uploading
              ? en
                ? "Uploading…"
                : "Đang tải…"
              : mutation.isPending
                ? en
                  ? "Saving…"
                  : "Đang lưu…"
                : en
                  ? "Save place"
                  : "Lưu địa điểm"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={mutation.isPending || uploading}
            onClick={onClose}
          >
            {en ? "Cancel" : "Hủy"}
          </Button>
        </div>
      </form>
      {place?.is_business && <section className="place-editor-section"><BusinessPayments place={place}/></section>}
      {place && <AdminPlaceCatalog placeId={place.id} />}
      {!place && (
        <p className="muted-note mt-5">
          {en
            ? "Save the place before adding menu items, products or services."
            : "Lưu địa điểm trước khi thêm thực đơn, sản phẩm hoặc dịch vụ."}
        </p>
      )}
    </div>
  );
}
