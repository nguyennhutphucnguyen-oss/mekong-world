import { createContext, lazy, Suspense, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ClientOnly, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useBlocker } from "@tanstack/react-router";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ProvinceSelect, WardSelect } from "./area-select";
import { loadRegions, matchRegion, regionName } from "@/lib/mekong/admin-areas";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Search, ArrowLeft, ArrowRight, Camera, Check, ImageIcon, MapPin, Plus, Trash2, X, Bed, Coffee, Car, Compass, Sparkles, Plane, Ship, Bus, UtensilsCrossed, Wine, Gift, Camera as CameraIcon, Smartphone, ShoppingBag, Hotel, House, Building, Users, Landmark, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { CountrySelect } from "./country-select";
import { useSecureUpload } from "./use-secure-upload";
import { useMekong } from "./context";
import { Money } from "./money";
import { BusinessDetailsView } from "./business-details-view";
import { discoveryQuery } from "@/lib/mekong/queries";
import { saveConnectPlace, getMyConnectPlaces, lookupGlobalLocation, checkBusinessAddress } from "@/lib/mekong/global-places.functions";
import { saveBusinessDetails, getBusinessPrivate, discardBusinessUploads } from "@/lib/mekong/business-wizard.functions";
import { connectPlaceSchema } from "@/lib/mekong/global-places";
import { customerCurrency } from "@/lib/mekong/pricing";
import { FIAT_CODES } from "@/lib/mekong/place-validation";
import { reorderBusinessPhotos } from "@/lib/mekong/business-registration";
import { OpeningHoursEditor } from "./opening-hours-editor";
import { BandPicker, PolicyPicker, StarPicker, Stepper, TagPicker, TimeSelect } from "./wizard-inputs";
import { ServedLanguagesPicker } from "./served-languages";
import { browserTimeZone, fromLegacy, scheduleValid, toLegacy, weekScheduleSchema, type WeekSchedule } from "@/lib/mekong/opening-hours";
import { countryLanguage, isServedCode } from "@/lib/mekong/served-languages";
import type { TranslationLanguage } from "@/lib/mekong/languages";
import { FAMILY_FIELDS, PICKER_GROUPS, pickerId, WEEKDAYS, hoursSummary, inferTemplate, missingDetails, templateById, type DayHours, type FieldSpec } from "@/lib/mekong/business-templates";
import { WIZARD_COPY } from "@/lib/mekong/merchant-copy";
import { formatUi } from "@/lib/mekong/ui-copy";
import type { Point } from "@/lib/mekong/place-links";

const PinMap = lazy(() => import("./business-pin-map"));
type OwnedPlace = Awaited<ReturnType<typeof getMyConnectPlaces>>[number];
type Rec = Record<string, unknown>;
const ICONS: Record<string, typeof Bed> = { hotel: Hotel, homestay: House, resort: Bed, hostel: Users, serviced_apartment: Building, restaurant: UtensilsCrossed, cafe: Coffee, bar: Wine, specialties: Gift, flight_agent: Plane, bus_tickets: Bus, self_drive: Car, transfer: Car, boat: Ship, tour_company: Compass, guide: Users, workshop: Sparkles, attraction: Landmark, other: MoreHorizontal, spa: Sparkles, sim: Smartphone, photography: CameraIcon, shopping: ShoppingBag };
const CARD = ["visa", "mastercard", "jcb", "unionpay"];
type Form = { template: string; templates: string[]; name: string; short: string; country: string; city: string; province: string; provinceCode: string; ward: string; wardCode: string; address: string; point: Point | null; confirmed: boolean; phone: string; email: string; website: string; languages: string; hours: Partial<Record<string, DayHours>>; schedule: WeekSchedule; served: TranslationLanguage[]; logo: string; photos: string[]; details: Rec; currency: string; methods: string[]; pi: boolean; licence: string; licencePath: string | null; rep: string };
const isRec = (v: unknown): v is Rec => !!v && typeof v === "object" && !Array.isArray(v);

function initial(place: OwnedPlace | null, categorySlug: string): Form {
  const d = isRec(place?.category_details) ? place.category_details : {}, g = isRec(d["general"]) ? d["general"] : {};
  const tpl0 = place?.business_template ?? (place ? inferTemplate(categorySlug) : "");
  return { template: tpl0, templates: place?.business_templates?.length ? place.business_templates : tpl0 ? [tpl0] : [], name: place?.name ?? "", short: (place?.description ?? "").slice(0, 160), country: place?.country_code ?? "", city: place?.city ?? "", province: place?.province || place?.city || "", provinceCode: place?.province_code ?? "", ward: place?.locality ?? "", wardCode: place?.locality_code ?? "", address: place?.address ?? "",
    point: place?.latitude != null && place.longitude != null ? { latitude: place.latitude, longitude: place.longitude } : null, confirmed: place?.latitude != null, phone: place?.contact ?? "",
    email: typeof g["email"] === "string" ? g["email"] : "", website: typeof g["website"] === "string" ? g["website"] : "", languages: typeof g["languages"] === "string" ? g["languages"] : "",
    hours: isRec(g["hours"]) ? g["hours"] as Partial<Record<string, DayHours>> : {},
    schedule: (() => { const v2 = weekScheduleSchema.safeParse(g["hours_v2"]); return v2.success ? v2.data as WeekSchedule : fromLegacy(isRec(g["hours"]) ? g["hours"] as Partial<Record<string, DayHours>> : {}, browserTimeZone()); })(),
    served: Array.isArray(g["served_languages"]) ? (g["served_languages"] as unknown[]).filter(isServedCode) : [countryLanguage(place?.country_code)], logo: typeof g["logo_path"] === "string" ? g["logo_path"] : "",
    photos: [...(place?.cover_path ? [place.cover_path] : []), ...(place?.gallery_paths ?? [])].filter((p, i, a) => a.indexOf(p) === i),
    details: Object.fromEntries(Object.entries(d).filter(([k]) => k !== "general")), currency: place?.currency_code ?? "VND", methods: place?.payment_methods ?? [], pi: g["pi_payments"] === true, licence: "", licencePath: null, rep: "" };
}

/** Four-step registration/edit wizard with per-category templates and in-memory state only (no drafts); leaving asks once and discards unsent uploads. */
export function BusinessWizard({ place, onDone }: { place: OwnedPlace | null; onDone: () => void }) {
  const { user, language } = useMekong(), en = language === "en", w = WIZARD_COPY[language], client = useQueryClient(), upload = useSecureUpload();
  const { data: discovery } = useQuery(discoveryQuery);
  const categorySlug = discovery?.categories.find(c => c.id === place?.category_id)?.slug ?? "";
  const [f, setF] = useState<Form>(() => initial(place, categorySlug)), pristineForm = useRef(f), [step, setStep] = useState(place ? 2 : 1), [previews, setPreviews] = useState<Record<string, string>>(place?.photo_urls ?? {});
  const [terms, setTerms] = useState(!!place), [rights, setRights] = useState(!!place), [busy, setBusy] = useState(false), [showIssues, setShowIssues] = useState(false);
  // Long-press (touch) or press-and-move (mouse) a photo, then drop on another tile to reorder.
  const dragFrom = useRef<number | null>(null), [dragging, setDragging] = useState<number | null>(null);
  const startDrag = (i: number) => { dragFrom.current = i; setDragging(i); };
  const tileAt = (e: React.PointerEvent) => { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-idx]"); return el ? Number(el.getAttribute("data-idx")) : null; };
  const moveDrag = (e: React.PointerEvent) => { if (dragFrom.current === null) return; e.preventDefault(); const t = tileAt(e); if (t !== null && t !== dragFrom.current) { const from = dragFrom.current; setF(o => ({ ...o, photos: reorderBusinessPhotos(o.photos, from, t) })); dragFrom.current = t; setDragging(t); } };
  const dropDrag = () => { dragFrom.current = null; setDragging(null); };
  // Selected types in pick order (legacy ids map to their tile); the first one is the main type.
  const picked = [...new Set((f.templates.length ? f.templates : f.template ? [f.template] : []).map(pickerId))];
  const togglePick = (id: string) => setF(o => { const cur = [...new Set((o.templates.length ? o.templates : o.template ? [o.template] : []).map(pickerId))]; const nx = cur.includes(id) ? cur.filter(x => x !== id) : cur.length < 5 ? [...cur, id] : cur; return { ...o, templates: nx, template: nx[0] === pickerId(o.template) ? o.template : nx[0] ?? "" }; });
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(o => ({ ...o, [k]: v }));
  const discard = useServerFn(discardBusinessUploads), saveListing = useServerFn(saveConnectPlace), saveDetails = useServerFn(saveBusinessDetails), getPrivate = useServerFn(getBusinessPrivate), lookup = useServerFn(lookupGlobalLocation);
  const placeId = place?.id ?? null;
  useEffect(() => {
    if (!placeId) return;
    void getPrivate({ data: { place_id: placeId } }).then(priv => { if (priv) setF(o => ({ ...o, licence: priv.licence_number, licencePath: priv.licence_path, rep: priv.representative_name })); }, () => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeId]);
  // Unsent uploads from this session; removed from storage if the member leaves without submitting.
  const uploaded = useRef<string[]>([]), finished = useRef(false), [flyZoom, setFlyZoom] = useState<number | undefined>();
  const dirty = JSON.stringify(f) !== JSON.stringify(pristineForm.current) || uploaded.current.length > 0;
  const blocker = useBlocker({ shouldBlockFn: ({ current, next }) => !finished.current && dirty && (next.pathname !== current.pathname || JSON.stringify(next.search) !== JSON.stringify(current.search)), enableBeforeUnload: () => !finished.current && dirty, withResolver: true });
  const leave = () => { const paths = uploaded.current; uploaded.current = []; finished.current = true; if (paths.length) void discard({ data: { paths } }).catch(() => undefined); blocker.proceed?.(); };
  // Reverse fills only empty fields, so moving the pin never overwrites what the member typed.
  const applyArea = async (country: string, region: string, ward: string, address: string) => {
    const match = region && (!f.country || f.country === country) ? matchRegion(await loadRegions(country), region) : null;
        setF(o => { if (o.country && o.country !== country) return o; return { ...o, country: o.country || country, ...(!o.provinceCode && match ? { province: regionName(match, language), provinceCode: match.c, city: regionName(match, language) } : {}), ...(!o.ward && ward ? { ward, wardCode: "" } : {}), address: o.address || address }; });
  };
  const pickOnMap = (p: Point) => {
    setFlyZoom(undefined); setPrecision("manual"); setFound(o => o ?? { normalized: "", results: [], pick: -1 }); setF(o => ({ ...o, point: p, confirmed: false }));
    void lookup({ data: { ...p, consent: true, language: en ? "en" : "vi" } }).then(r => { if (r) void applyArea(r.country, r.region, r.locality || r.city, r.address); }, () => undefined);
  };
  // "Kiểm tra địa chỉ": AI-normalized OSM lookup only on tap, max 10 per session; location counts only after explicit confirmation.
  const checkAddr = useServerFn(checkBusinessAddress), [checks, setChecks] = useState(0), [checking, setChecking] = useState(false);
  const [found, setFound] = useState<{ normalized: string; results: { latitude: number; longitude: number; label: string; precision: "house" | "street" | "ward" }[]; pick: number } | null>(null), [checkMsg, setCheckMsg] = useState<string | null>(null), [precision, setPrecision] = useState<"house" | "street" | "ward" | "manual" | null>((place?.location_precision as "house" | "street" | "ward" | "manual" | null | undefined) ?? null);
  const canCheck = !!(f.country && f.province && f.ward && f.address.trim().length >= 2) && !checking && checks < 10;
  const PREC = { house: en ? "Exact house number" : "Đúng số nhà", street: en ? "Street match" : "Đúng tên đường", ward: en ? "Ward area" : "Khu vực phường", manual: en ? "Adjusted manually" : "Chỉnh tay" } as const;
  const choose = (r: { latitude: number; longitude: number; precision: "house" | "street" | "ward" }, i: number) => { setFound(o => o && { ...o, pick: i }); setPrecision(r.precision); setFlyZoom(r.precision === "house" ? 18 : r.precision === "street" ? 17 : 15); setF(o => ({ ...o, point: { latitude: r.latitude, longitude: r.longitude }, confirmed: false })); };
  async function runCheck() {
    if (!canCheck) return; setChecking(true); setCheckMsg(null); setChecks(n => n + 1);
    try { const r = await checkAddr({ data: { country: f.country, province: f.province, ward: f.ward, address: f.address.trim(), language: en ? "en" : "vi" } });
      if (!r.ok) { setCheckMsg(en ? "Network error. Please try again." : "Lỗi mạng, vui lòng thử lại."); return; }
      setFound({ normalized: r.normalized, results: r.results, pick: 0 });
      if (r.results[0]) choose(r.results[0], 0); else { setCheckMsg(en ? "Address not found. Drag or tap the map to place the pin manually." : "Không tìm thấy địa chỉ. Hãy kéo hoặc chạm bản đồ để đặt ghim thủ công."); setF(o => ({ ...o, confirmed: false })); }
    } catch { setCheckMsg(en ? "Network error. Please try again." : "Lỗi mạng, vui lòng thử lại."); } finally { setChecking(false); }
  }
  useEffect(() => { if (!place && f.country) setF(o => o.currency === "VND" && o.country !== "VN" ? { ...o, currency: customerCurrency(o.country, []) ?? o.currency } : o); }, [f.country, place]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [step]);
  const tpl = templateById(f.template), fields = tpl ? FAMILY_FIELDS[tpl.family].filter(x => !(x.key === "stars" && !tpl.stars)) : [];

  async function uploadFiles(files: FileList | null, onPath: (path: string) => void) {
    if (!user || !files) return; setBusy(true);
    try { for (const file of Array.from(files)) {
      const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>)[file.type];
      if (!ext || file.size > 10 * 1024 * 1024) throw new Error(w.uploadFailed);
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`, r = await upload("place-media", path, file, { contentType: file.type });
      if (r.error) throw new Error(r.error.message);
      const s = await supabase.storage.from("place-media").createSignedUrl(path, 600); if (s.data) setPreviews(p => ({ ...p, [path]: s.data.signedUrl }));
      uploaded.current = [...uploaded.current, path]; onPath(path);
    } } catch (e) { toast.error(e instanceof Error ? e.message : w.uploadFailed); } finally { setBusy(false); }
  }
  const stepIssues = (n: number): string[] => {
    const l = (s: string) => s.replace(/\*$/, "");
    if (n === 1) return !tpl ? [w.pickType] : picked.includes("other") && !String(f.details["other_type"] ?? "").trim() ? [en ? "Business type name" : "Tên loại hình"] : [];
    if (n === 2) return [!f.name.trim() && l(w.name), (!f.short.trim() || f.short.length > 160) && l(w.short), f.photos.length < 4 && l(w.photos), !f.country && l(w.country), !f.provinceCode && l(w.city), !f.ward.trim() && (en ? "Ward/commune" : "Phường/Xã"), f.address.trim().length < 3 && l(w.address), !(f.point && f.confirmed) && l(w.pin), !f.phone.trim() && l(w.phone), !scheduleValid(f.schedule) && l(w.hours), !f.served.length && l(w.languages)].filter((x): x is string => !!x);
    if (n === 3) return missingDetails(f.template, f.details).map(i => en ? i.en : i.vi);
    return [!terms && l(w.terms), !rights && l(w.rights)].filter((x): x is string => !!x);
  };
  // Each step is one browser-history entry, so ← / device Back return to the previous step with choices kept.
  useEffect(() => {
    const first = place ? 2 : 1;
    const onPop = (e: PopStateEvent) => { const s = (e.state as { bwStep?: number } | null)?.bwStep; setShowIssues(false); setStep(typeof s === "number" ? s : first); };
    window.addEventListener("popstate", onPop); return () => window.removeEventListener("popstate", onPop);
  }, [place]);
  const focusFirstIssue = () => requestAnimationFrame(() => { const el = document.querySelector<HTMLElement>(".bw [data-invalid]"); if (!el) return; el.scrollIntoView({ behavior: "smooth", block: "start" }); const c = (el.matches("input,textarea,button") ? el : el.querySelector<HTMLElement>("input:not([type=hidden]),textarea,select,button")) ?? el.parentElement?.querySelector<HTMLElement>("input,button"); c?.focus({ preventScroll: true }); });
  const next = () => { const issues = stepIssues(step); setShowIssues(issues.length > 0); if (issues.length) focusFirstIssue(); if (!issues.length && step < 4) { window.history.pushState({ ...(window.history.state ?? {}), bwStep: step + 1 }, ""); setStep(step + 1); } };
  const submit = useMutation({
    mutationFn: async () => {
      const all = [1, 2, 3, 4].flatMap(stepIssues); if (all.length) { setShowIssues(true); focusFirstIssue(); throw new Error(formatUi(w.required, [all.join(", ")])); }
      if(!tpl||!f.point)throw new Error(w.pickType);
      const category = discovery?.categories.find(c => c.slug === tpl.category)?.id ?? place?.category_id;
      if (!category) throw new Error(w.pickType);
      const listing = await saveListing({ data: connectPlaceSchema.parse({
        id: place?.id ?? null, revision: place?.listing_revision ?? 0, name: f.name.trim(), name_vi: place?.name_vi ?? "", description: f.short.trim(), description_vi: place?.description_vi ?? "", translations: place?.translations ?? {},
        country_code: f.country, province: f.province, province_code: f.provinceCode, locality_code: f.wardCode, city: f.province || f.city.trim(), locality: f.ward, address: f.address.trim(), category_id: category, currency_code: f.currency,
        contact: f.phone.trim(), opening_hours: hoursSummary(toLegacy(f.schedule), !en) || place?.opening_hours || "", is_business: true,
        latitude: f.point.latitude, longitude: f.point.longitude, coordinate_source: "manual", location_precision: precision, pin_confirmed: f.confirmed, cover_path: f.photos[0] ?? null, gallery_paths: f.photos.slice(1), rights_confirmed: true,
        payment_methods: place?.verified && place.owner_id === user?.id ? place.payment_methods : f.methods, accepted_cryptocurrencies: place?.accepted_cryptocurrencies ?? [], crypto_lawful: true,
        vegetarian: place?.vegetarian ?? false, serves_beer: place?.serves_beer ?? false, business_status: place?.business_status ?? "unknown", status_as_of: place?.status_as_of ?? null, season_months: place?.season_months ?? [],
        delivery_links: place?.delivery_links ?? [], room_booking_url: place?.room_booking_url ?? "", service_links: isRec(place?.service_links) ? place.service_links : { ordering: "", transport: "" },
      }) });
      await saveDetails({ data: { place_id: listing.id, template: f.template, templates: f.templates, details: f.details, general: { email: f.email.trim(), website: f.website.trim(), languages: f.languages.trim(), ...(f.logo ? { logo_path: f.logo } : {}), hours: toLegacy(f.schedule) as never, hours_v2: f.schedule, served_languages: f.served, pi_payments: f.pi }, private: { licence_number: f.licence.trim(), licence_path: f.licencePath, representative_name: f.rep.trim() } } });
      return listing;
    },
    onSuccess: () => { finished.current = true; uploaded.current = []; toast.success(w.sent); void client.invalidateQueries(); onDone(); },
    onError: e => toast.error(e instanceof Error ? e.message : String(e)),
  });
  const titles = [w.s1, w.s2, w.s3, w.s4];
  const previewPlace = useMemo(() => ({ name: f.name, short: f.short, city: f.city, cover: f.photos[0] ? previews[f.photos[0]] : undefined }), [f.name, f.short, f.city, f.photos, previews]);
  const issueSet = useMemo(() => new Set(showIssues ? stepIssues(step).map(issueKey) : []), [showIssues, step, f, terms, rights]); // eslint-disable-line react-hooks/exhaustive-deps
  return <IssueCtx.Provider value={{ set: issueSet, en }}><div className="bw" onKeyDown={e => { if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") e.preventDefault(); }}>
    <AlertDialog open={blocker.status === "blocked"}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{en ? "Leave registration?" : "Thoát đăng ký?"}</AlertDialogTitle><AlertDialogDescription>{en ? "The information you entered will be deleted." : "Thông tin đã nhập sẽ bị xóa."}</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel onClick={() => blocker.reset?.()}>{en ? "Stay" : "Ở lại"}</AlertDialogCancel><AlertDialogAction onClick={leave}>{en ? "Leave" : "Thoát"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    <header className="bw-head"><h1>{place ? w.edit : w.register}</h1>
      <div className="bw-progress"><span>{formatUi(w.step, [step])} · {titles[step - 1]}</span></div>
      <div className="mc-bar" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={4}><span style={{ width: `${step * 25}%` }} /></div></header>

    {step === 1 && <div className="grid gap-5"><Issue k={w.pickType} text={w.pickType} /><Issue k={en ? "Business type" : "Loại hình doanh nghiệp"} text={w.pickType} /><small className="bw-help" aria-live="polite">{en ? `${picked.length} selected (max 5)` : `Đã chọn ${picked.length} loại hình (tối đa 5)`}</small>{PICKER_GROUPS.map(g => <section key={g.id}><h2 className="bw-group">{en ? g.en : g.vi}</h2>
      <div className="bw-cards">{g.items.map(([id, vi, enLabel]) => { const I = ICONS[id] ?? Sparkles, sel = picked.indexOf(id), on = sel >= 0; return <button key={id} type="button" aria-pressed={on} disabled={!on && picked.length >= 5} className={`bw-card${on ? " active" : ""}`} onClick={() => togglePick(id)}><I size={22} strokeWidth={1.5} /><span>{en ? enLabel : vi}</span>{on && <Check size={14} className="bw-check" />}{sel === 0 && <small className="bw-main">{en ? "Main" : "Chính"}</small>}</button>; })}</div></section>)}
      {picked.includes("other") && <Field label={en ? "Business type name*" : "Tên loại hình*"}><Input className="bw-input" value={typeof f.details["other_type"] === "string" ? f.details["other_type"] : ""} maxLength={80} onChange={e => set("details", { ...f.details, other_type: e.target.value })} /></Field>}</div>}

    {step === 2 && <div className="bw-form">
      <section className="bw-section"><h2 className="bw-group">{en ? "Information" : "Thông tin"}</h2>
      <Field label={w.name}><Input className="bw-input" value={f.name} maxLength={120} onChange={e => set("name", e.target.value)} /></Field>
      <Field label={w.short}><div className="bw-count-wrap"><Textarea value={f.short} maxLength={160} rows={2} onChange={e => set("short", e.target.value)} /><small className="bw-count">{f.short.length}/160</small></div></Field></section>
      <section className="bw-section"><h2 className="bw-group">{en ? "Photos" : "Hình ảnh"}</h2><small className="bw-help">{w.photos}</small><Issue k={w.photos} text={en ? "Please add at least 4 photos" : "Vui lòng thêm ít nhất 4 ảnh"} />
      <div className="bw-cards bw-media" onPointerUp={dropDrag} onPointerCancel={() => { dragFrom.current = null; setDragging(null); }} onPointerMove={moveDrag}>
        {f.logo ? <PhotoTile src={previews[f.logo]} badge="Logo" onRemove={() => set("logo", "")} /> : <UploadTile label={w.logo} disabled={busy} onFiles={fl => void uploadFiles(fl, p => set("logo", p))} />}
        {f.photos.map((p, i) => <PhotoTile key={p} idx={i} src={previews[p]} badge={i === 0 ? (en ? "Cover" : "Bìa") : undefined} dragging={dragging === i} onHold={() => startDrag(i)} onRemove={() => set("photos", f.photos.filter(x => x !== p))} />)}
        {f.photos.length < 10 && <UploadTile label={w.addPhoto} plus multiple disabled={busy} onFiles={fl => void uploadFiles(fl, p => setF(o => ({ ...o, photos: o.photos.length < 10 ? [...o.photos, p] : o.photos })))} />}</div></section>
      <section className="bw-section"><h2 className="bw-group">{en ? "Location" : "Vị trí"}</h2>
      <Field label={w.country}><CountrySelect value={f.country} onChange={v => setF(o => ({ ...o, country: v, ...(v !== o.country ? { province: "", provinceCode: "", city: "", ward: "", wardCode: "", address: "", point: null, confirmed: false } : {}), served: o.served.length <= 1 && (!o.served[0] || o.served[0] === countryLanguage(o.country)) ? [countryLanguage(v)] : o.served }))} language={language} detectDefault={!place} required label={w.country} /></Field>
      <Field label={w.city}><ProvinceSelect label={w.city.replace(/\*$/, "")} country={f.country} language={language} en={en} value={f.province} onPick={a => { setFlyZoom(10); setF(o => a.code === o.provinceCode ? o : ({ ...o, province: a.name, provinceCode: a.code, city: a.name, ward: "", wardCode: "", address: "", point: { latitude: a.latitude, longitude: a.longitude }, confirmed: false })); }} /></Field>
      <Field label={en ? "Ward / commune*" : "Phường / Xã*"}><WardSelect label={en ? "Ward / commune" : "Phường / Xã"} country={f.country} provinceCode={f.provinceCode} language={language} en={en} value={f.ward} onPick={a => { setFlyZoom(15); setF(o => ({ ...o, ward: a.name, wardCode: a.code, point: { latitude: a.latitude, longitude: a.longitude }, confirmed: false })); }} /></Field>
      <Field label={w.address}><Input className="bw-input" value={f.address} maxLength={500} placeholder={en ? "House number, street" : "Số nhà, tên đường"} onChange={e => { const v = e.target.value; setFound(null); setPrecision(null); setF(o => ({ ...o, address: v, confirmed: false })); }} /></Field>
      <Issue k={w.pin} text={en ? "Please check and confirm the location" : "Vui lòng kiểm tra và xác nhận vị trí"} /><Button type="button" variant="outline" className="h-11 w-full" disabled={!canCheck} onClick={() => void runCheck()}><MapPin /><Search className="-ml-1 size-3.5" />{checking ? (en ? "Searching…" : "Đang tìm…") : (en ? "Check address" : "Kiểm tra địa chỉ")}</Button>
      {checks >= 10 && <p className="text-xs text-muted-foreground">{en ? "Check limit reached for this session; drag the pin to adjust." : "Đã hết 10 lượt kiểm tra trong phiên; hãy kéo ghim để chỉnh."}</p>}
      {checkMsg && <p className="text-xs text-destructive" role="alert">{checkMsg}</p>}
      {found && <div className="grid gap-2">
        <ClientOnly fallback={<div className="h-64 bg-muted" />}><Suspense fallback={<div className="h-64 bg-muted" />}><PinMap point={f.point} zoom={flyZoom} onChange={pickOnMap} /></Suspense></ClientOnly>
        {found.normalized && found.normalized !== f.address.trim() && <p className="text-xs text-muted-foreground">{en ? "AI suggestion: " : "Gợi ý chuẩn hóa: "}{found.normalized}</p>}
        {found.pick >= 0 && found.results[found.pick] && <p className="text-xs"><MapPin className="inline size-3 text-primary" /> {found.results[found.pick]!.label}</p>}
        {precision && f.point && <p className="text-xs font-semibold text-primary">{PREC[precision]}</p>}
        {found.results.length > 1 && <div className="bw-chips">{found.results.map((r, i) => <button key={i} type="button" aria-pressed={i === found.pick} className={`bw-chip${i === found.pick ? " active" : ""}`} onClick={() => choose(r, i)}>{i + 1}. {PREC[r.precision]}</button>)}</div>}
        {f.point && (f.confirmed ? <p className="text-xs font-semibold text-primary"><Check className="inline size-3" /> {en ? "Location confirmed" : "Đã xác nhận vị trí"}</p>
          : <div className="grid grid-cols-2 gap-2"><Button type="button" className="h-11" onClick={() => set("confirmed", true)}>{en ? "Confirm location" : "Xác nhận vị trí"}</Button><Button type="button" variant="outline" className="h-11" onClick={() => toast.info(en ? "Drag the pin, then confirm." : "Kéo ghim tới đúng vị trí rồi bấm Xác nhận.")}>{en ? "Drag pin to adjust" : "Kéo ghim để chỉnh"}</Button></div>)}
      </div>}</section>
      <section className="bw-section"><h2 className="bw-group">{en ? "Contact & hours" : "Liên hệ & giờ mở cửa"}</h2>
      <Field label={w.phone}><Input className="bw-input" type="tel" inputMode="tel" value={f.phone} maxLength={200} onChange={e => set("phone", e.target.value)} /></Field>
      <Field label={w.email}><Input className="bw-input" type="email" value={f.email} maxLength={200} onChange={e => set("email", e.target.value)} /></Field>
      <Field label={w.hours}><OpeningHoursEditor en={en} value={f.schedule} onChange={v => set("schedule", v)} /></Field>
      <Field label={w.languages}><ServedLanguagesPicker en={en} value={f.served} onChange={v => set("served", v)} /></Field></section>
    </div>}

    {step === 3 && tpl && <div className="bw-form">{fields.map(spec => <SpecField key={spec.key} spec={spec} value={f.details[spec.key]} currency={f.currency} en={en} busy={busy} previews={previews}
      onUpload={(fl, cb) => void uploadFiles(fl, cb)} onChange={v => set("details", { ...f.details, [spec.key]: v })} />)}</div>}

    {step === 4 && <div className="bw-form">
      <Field label={w.currency}><select className="field-select bw-input" value={f.currency} onChange={e => set("currency", e.target.value)}>{FIAT_CODES.map(c => <option key={c} value={c}>{c}</option>)}</select></Field>
      <Field label={w.methods}><div className="bw-chips">{([["cash", w.cash, ["cash"]], ["card", w.card, CARD], ["bank_transfer", w.transfer, ["bank_transfer"]]] as const).map(([k, label, codes]) => { const on = codes.some(c => f.methods.includes(c));
        return <button key={k} type="button" aria-pressed={on} className={`bw-chip${on ? " active" : ""}`} onClick={() => set("methods", on ? f.methods.filter(m => !codes.some(c => c === m)) : [...f.methods, ...codes.slice(0, k === "card" ? 2 : 1)])}>{label}</button>; })}</div></Field>
      <label className="evidence-row"><input type="checkbox" checked={f.pi} onChange={e => set("pi", e.target.checked)} />{w.piToggle} <small className="biz-chip">{w.piSoon}</small></label>
      <Field label={w.licence}><Input className="bw-input" value={f.licence} maxLength={80} onChange={e => set("licence", e.target.value)} /><small className="bw-help">{w.licenceHint}</small></Field>
      <Field label={w.licencePhoto}><div className="bw-photos">{f.licencePath ? <PhotoTile src={previews[f.licencePath]} onRemove={() => set("licencePath", null)} /> : <UploadTile label={w.licencePhoto} disabled={busy} onFiles={fl => void uploadFiles(fl, p => set("licencePath", p))} />}</div></Field>
      <Field label={w.rep}><Input className="bw-input" value={f.rep} maxLength={120} onChange={e => set("rep", e.target.value)} /></Field>
      <label className="evidence-row"><input type="checkbox" checked={rights} onChange={e => setRights(e.target.checked)} />{w.rights}</label><Issue k={w.rights} text={en ? "Please confirm" : "Vui lòng xác nhận mục này"} />
      <label className="evidence-row"><input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} /><Link to="/policies" search={{ group: "business" }} target="_blank" className="text-primary underline">{w.terms}</Link></label><Issue k={w.terms} text={en ? "Please accept the terms" : "Vui lòng đồng ý điều khoản"} />
      <section className="bw-preview" aria-label={w.preview}><h2 className="bw-group">{w.preview} · {w.customerView}</h2>
        <div className="biz-card">{previewPlace.cover ? <img src={previewPlace.cover} alt="" className="bw-preview-cover" /> : <div className="bw-preview-cover grid place-items-center bg-muted"><ImageIcon /></div>}
          <h3 className="mt-3 text-lg font-semibold">{previewPlace.name || "—"}</h3><p className="text-sm text-muted-foreground">{[previewPlace.city, tpl ? (en ? tpl.en : tpl.vi) : ""].filter(Boolean).join(" · ")}</p><p className="mt-2 text-sm">{previewPlace.short}</p>
          <BusinessDetailsView template={f.template} details={f.details} currency={f.currency} /></div></section>
    </div>}

    <footer className="bw-foot">
      {step > 1 && <Button type="button" variant="outline" className="h-12" onClick={() => window.history.back()}><ArrowLeft />{w.back}</Button>}
      {step < 4 ? <Button type="button" className="h-12 flex-1" disabled={step === 1 && !tpl} onClick={next}>{w.next}<ArrowRight /></Button>
        : <Button type="button" className="h-12 flex-1" disabled={submit.isPending || busy} onClick={() => submit.mutate()}>{place ? w.saveChanges : w.submit}</Button>}
    </footer>
  </div></IssueCtx.Provider>;
}

// Inline required-field errors: issues are matched to fields by label and disappear as soon as the field becomes valid.
const IssueCtx = createContext<{ set: Set<string>; en: boolean }>({ set: new Set(), en: false });
const issueKey = (s: string) => s.replace(/\*$/, "").replace(/\s+/g, "").toLowerCase();
const issueText = (label: string, en: boolean) => { const l = label.replace(/\*$/, "").trim(), pick = /quốc gia|tỉnh|phường|ngôn ngữ|giờ|loại hình|vị trí|ảnh|country|province|ward|language|hours|type|location|photo/i.test(l); return en ? `Please ${pick ? "select" : "enter"} ${l.toLowerCase()}` : `Vui lòng ${pick ? "chọn" : "nhập"} ${l.charAt(0).toLowerCase()}${l.slice(1)}`; };
function Issue({ k, text }: { k: string; text?: string }) { const c = useContext(IssueCtx); return c.set.has(issueKey(k)) ? <p className="bw-err" data-invalid="true">{text ?? issueText(k, c.en)}</p> : null; }
function Field({ label, children }: { label: string; children: React.ReactNode }) { const c = useContext(IssueCtx), bad = c.set.has(issueKey(label)); return <div className="bw-field" data-invalid={bad || undefined}><span className="form-label">{label}</span>{children}{bad && <p className="bw-err">{issueText(label, c.en)}</p>}</div>; }
function UploadTile({ label, onFiles, multiple = false, disabled, plus }: { label: string; onFiles: (f: FileList | null) => void; multiple?: boolean; disabled?: boolean; plus?: boolean }) {
  return <label className={`bw-upload${disabled ? " disabled" : ""}`}>{plus ? <Plus size={20} strokeWidth={1.5} /> : <Camera size={20} strokeWidth={1.5} />}<span>{label}</span><input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" multiple={multiple} disabled={disabled} onChange={e => { onFiles(e.target.files); e.target.value = ""; }} /></label>;
}
function PhotoTile({ src, badge, idx, dragging, onHold, onRemove }: { src?: string | undefined; badge?: string | undefined; idx?: number; dragging?: boolean; onHold?: () => void; onRemove: () => void }) {
  const timer = useRef<number | null>(null), clear = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = null; };
  return <figure className={`bw-tile${dragging ? " dragging" : ""}`} data-idx={idx} style={onHold ? { touchAction: dragging ? "none" : "manipulation" } : undefined}
    onPointerDown={onHold ? e => { if ((e.target as HTMLElement).closest("button")) return; clear(); timer.current = window.setTimeout(onHold, e.pointerType === "mouse" ? 120 : 350); } : undefined}
    onPointerUp={clear} onPointerLeave={clear} onContextMenu={e => onHold && e.preventDefault()}>
    {src ? <img src={src} alt="" draggable={false} /> : <ImageIcon className="m-auto text-muted-foreground" />}{badge && <span className="bw-cover">{badge}</span>}
    <button type="button" className="bw-x" aria-label="Remove" onClick={onRemove}><X size={12} /></button></figure>;
}
function SpecField({ spec, value, onChange, currency, en, busy, previews, onUpload }: { spec: FieldSpec; value: unknown; onChange: (v: unknown) => void; currency: string; en: boolean; busy: boolean; previews: Record<string, string>; onUpload: (f: FileList | null, cb: (p: string) => void) => void }) {
  const w = WIZARD_COPY[en ? "en" : "vi"], label = `${en ? spec.en : spec.vi}${spec.required ? "*" : ""}`, num = (s: string) => s === "" ? undefined : Number(s);
  const ph = spec.placeholder ? (en ? spec.placeholder[1] : spec.placeholder[0]) : undefined;
  const legacyText = typeof value === "string" && value && spec.legacy ? <small className="bw-help">{w.previous}: {value}</small> : null;
  const note = spec.note ? <small className="biz-detail-note">{en ? spec.note[1] : spec.note[0]}</small> : null;
  switch (spec.kind) {
    case "text": return <Field label={label}><Input className="bw-input" value={typeof value === "string" ? value : ""} placeholder={ph} maxLength={500} onChange={e => onChange(e.target.value)} />{note}</Field>;
    case "time": return <Field label={label}><TimeSelect label={label} value={typeof value === "string" ? value : ""} onChange={onChange} />{note}</Field>;
    case "textarea": return <Field label={label}><Textarea rows={3} value={typeof value === "string" ? value : ""} placeholder={ph} maxLength={2000} onChange={e => onChange(e.target.value)} /></Field>;
    case "number": return <Field label={label}><Stepper label={label} value={typeof value === "number" ? value : undefined} onChange={onChange} {...(spec.key === "year" ? { min: 1980, max: new Date().getFullYear() + 1 } : {})} step={spec.key === "deposit_pi" ? 1 : spec.key === "km_limit" ? 50 : 1} decimal={spec.key === "deposit_pi"} />{spec.key === "deposit_pi" && <small className="bw-help">π</small>}{note}</Field>;
    case "hours": return <Field label={label}><Stepper label={label} value={typeof value === "number" ? value : undefined} onChange={onChange} step={0.5} min={0.5} max={720} decimal />{legacyText}</Field>;
    case "stars": return <Field label={label}><StarPicker label={label} value={typeof value === "string" ? value : ""} onChange={onChange} /></Field>;
    case "tags": return <Field label={label}><TagPicker spec={spec} en={en} value={Array.isArray(value) ? value as string[] : []} onChange={onChange} />{legacyText}</Field>;
    case "band": return <Field label={label}><BandPicker spec={spec} en={en} value={value && typeof value === "object" && !Array.isArray(value) ? value as { band?: string } : {}} onChange={onChange} />{legacyText}</Field>;
    case "policy": return <Field label={label}><PolicyPicker spec={spec} en={en} value={typeof value === "string" ? value : ""} onChange={onChange} /></Field>;
    case "langs": return <Field label={label}><ServedLanguagesPicker en={en} value={Array.isArray(value) ? (value as unknown[]).filter(isServedCode) : []} onChange={onChange} />{legacyText}</Field>;
    case "money": return <Field label={label}><Input className="bw-input" inputMode="decimal" min={0} value={typeof value === "number" ? value : ""} onChange={e => onChange(num(e.target.value))} />{spec.kind === "money" && typeof value === "number" && value > 0 && <small className="bw-help"><Money amount={value} currency={currency} /></small>}</Field>;
    case "bool": return <label className="evidence-row"><input type="checkbox" checked={value === true} onChange={e => onChange(e.target.checked)} />{label}</label>;
    case "select": return <Field label={label}>{legacyText}<select className="field-select bw-input" value={typeof value === "string" ? value : ""} onChange={e => onChange(e.target.value)}><option value="">—</option>{spec.options?.map(o => <option key={o[0]} value={o[0]}>{en ? o[2] : o[1]}</option>)}</select></Field>;
    case "multi": { const arr = Array.isArray(value) ? value as string[] : [];
      return <Field label={label}>{legacyText}<div className="bw-chips">{spec.options?.map(o => { const on = arr.includes(o[0]); return <button key={o[0]} type="button" aria-pressed={on} className={`bw-chip${on ? " active" : ""}`} onClick={() => onChange(on ? arr.filter(x => x !== o[0]) : [...arr, o[0]])}>{en ? o[2] : o[1]}</button>; })}</div>{note}</Field>; }
    case "list": { const rows = Array.isArray(value) ? (value as Rec[]) : [], put = (i: number, k: string, v: unknown) => onChange(rows.map((r, n) => n === i ? { ...r, [k]: v } : r));
      return <Field label={`${label}${spec.min ? ` (≥${spec.min})` : ""}`}><div className="grid gap-3">{rows.map((row, i) => <div key={i} className="bw-item">
        {spec.fields?.map(s => <SpecField key={s.key} spec={s} value={row[s.key]} currency={currency} en={en} busy={busy} previews={previews} onUpload={onUpload} onChange={v => put(i, s.key, v)} />)}
        {spec.photo && <div className="bw-photos">{typeof row["photo"] === "string" ? <PhotoTile src={previews[row["photo"]]} onRemove={() => put(i, "photo", undefined)} /> : <UploadTile label={w.addPhoto} disabled={busy} onFiles={fl => onUpload(fl, p => put(i, "photo", p))} />}</div>}
        <Button type="button" variant="ghost" className="h-11 justify-self-start" onClick={() => onChange(rows.filter((_, n) => n !== i))}><Trash2 />{w.remove}</Button></div>)}
        <Button type="button" variant="outline" className="h-12" onClick={() => onChange([...rows, {}])}><Plus />{w.add}</Button></div></Field>; }
  }
}
