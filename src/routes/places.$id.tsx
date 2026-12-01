import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { SmartRide } from "@/components/mekong/smart-ride";
import { getPlaceReviewSummary } from "@/lib/mekong/global-places.functions";
import { trustedFirst } from "@/lib/mekong/trusted-reviews";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { offersDelivery, offersRooms, phoneLink, storedDeliveryLinks } from "@/lib/mekong/place-links";
import { useBusinessEvent } from "@/components/mekong/use-business-event";
import { countryName } from "@/lib/mekong/countries";
import { QuickRating } from "@/components/mekong/quick-rating";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useState } from "react";
import {
  Camera,
  MapPin,
  Clock,
  Phone,
  ShieldCheck,
  ExternalLink,
  UtensilsCrossed,
  BedDouble,
  Navigation,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useMekong } from "@/components/mekong/context";
import { MomentCard } from "@/components/mekong/moment-card";
import { EmptyMoments } from "@/components/mekong/places";
import { BusinessPayments } from "@/components/mekong/business-payments";
import { Money } from "@/components/mekong/money";
import { PayWithPi } from "@/components/mekong/pi-payments";
import { BusinessDetailsView } from "@/components/mekong/business-details-view";
import { OpeningHoursSummary, OpenNowLine } from "@/components/mekong/opening-hours-summary";
import { ServedLanguagesLine } from "@/components/mekong/served-languages";
import { weekScheduleSchema, type WeekSchedule } from "@/lib/mekong/opening-hours";
import { isServedCode } from "@/lib/mekong/served-languages";
function generalOf(details: unknown): Record<string, unknown> { const g = details && typeof details === "object" ? (details as Record<string, unknown>)["general"] : null; return g && typeof g === "object" ? g as Record<string, unknown> : {}; }
import { BusinessClaim } from "@/components/mekong/business-claim";
import { getPublicPlace, getPlaceFeedback } from "@/lib/mekong/places.functions";
import { originalPrice } from "@/lib/mekong/place-validation";
import { images, pageHead } from "@/lib/mekong/content";
import { BusinessTrust } from "@/components/mekong/trust-indicators";
import { TranslatedContent } from "@/components/mekong/translated-content";
import { CheckInButton } from "@/components/mekong/explorer";
const detailQuery = (id: string) =>
  queryOptions({
    queryKey: ["place-detail", id],
    queryFn: () => getPublicPlace({ data: id }),
    staleTime: 30000,
    refetchInterval: 240000,
  });
const feedbackQuery = (id: string, page: number) =>
  queryOptions({
    queryKey: ["place-feedback", id, page],
    queryFn: () => getPlaceFeedback({ data: { placeId: id, page } }),
    staleTime: 30000,
  });
export const Route = createFileRoute("/places/$id")({
  loader: async ({ context, params }) => {
    const [detail] = await Promise.all([
      context.queryClient.ensureQueryData(detailQuery(params.id)),
      context.queryClient.ensureQueryData(feedbackQuery(params.id, 0)),
    ]);
    if (!detail) throw notFound();
    return detail;
  },
  head: ({ loaderData }) =>
    pageHead(
      loaderData?.place.name ?? UI_COPY.en.u_3cda3be95b,
      loaderData?.place.description ?? "Discover a local Mekong destination.",
      loaderData
        ? (loaderData.place.cover_url ?? images[loaderData.place.image_key] ?? images["flowers"])
        : undefined,
    ),
  component: Place,
});
function Place() {
 const uiCopy = useUiCopy();

  const { id } = Route.useParams();
  const { data: detail } = useSuspenseQuery(detailQuery(id));
  const { t, language, user } = useMekong();
  const en = language === "en";
  const [page, setPage] = useState(0);
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const [descriptionLanguage, setDescriptionLanguage] = useState("");
  const feedback = useQuery(feedbackQuery(id, page));
  const summary = useQuery({ queryKey: ["place-review-summary", id], queryFn: () => getPlaceReviewSummary({ data: id }), staleTime: 60000 });
  const trustedIds = summary.data?.trustedIds ?? [];
  const recordDirections = useBusinessEvent(id,detail?.place.is_business??false);
  if (!detail)
    return (
      <div className="page-width py-16">
        <h1 className="section-title">{en ? uiCopy.u_3cda3be95b : uiCopy.u_3cda3be95b}</h1>
      </div>
    );
  const { place, gallery, items } = detail;
  const general = generalOf(place.category_details), parsedHours = weekScheduleSchema.safeParse(general["hours_v2"]);
  const schedule = parsedHours.success ? parsedHours.data as WeekSchedule : null, served = Array.isArray(general["served_languages"]) ? (general["served_languages"] as unknown[]).filter(isServedCode) : [];
  const translations =
    place.translations &&
    typeof place.translations === "object" &&
    !Array.isArray(place.translations)
      ? place.translations
      : {};
  const translation = descriptionLanguage ? translations[descriptionLanguage] : null;
  const translated =
    translation && typeof translation === "object" && !Array.isArray(translation)
      ? translation
      : null;
  const name =
    translated && typeof translated["name"] === "string" && translated["name"]
      ? translated["name"]
      : language === "vi"
        ? place.name_vi
        : place.name;
  const tel = phoneLink(place.contact);
  const delivery = offersDelivery(place.category) ? storedDeliveryLinks(place.delivery_links) : [];
  const roomUrl = offersRooms(place.category) && place.room_booking_url.startsWith("https://") ? place.room_booking_url : null;
  const description =
    translated && typeof translated["description"] === "string"
      ? translated["description"]
      : language === "vi"
        ? place.description_vi
        : place.description;
  const photos = [place.cover_url, ...gallery].filter((url): url is string => Boolean(url));
  const mapLink =
    place.google_maps_url ||
    (place.latitude !== null && place.longitude !== null
      ? `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`
      : "");
  return (
    <div className="page-width fade-in">
      <header className="place-head">
        <span className="place-head-chip">{place.is_demo ? t.demo : <BusinessTrust place={place}/>}</span>
        <h1 className="place-head-title">{name}</h1>
        <p className="place-head-address"><MapPin size={14} className="shrink-0" /><span className="truncate">{place.locality && `${place.locality}, `}{place.city}, {place.province} · {countryName(place.country_code,language)}</span></p>
        {(!!summary.data?.all_count || schedule) && <p className="place-head-meta">
          {!!summary.data?.all_count && <span>★ {Number(summary.data.all_avg).toFixed(1)} · {summary.data.all_count}</span>}
          {schedule && <OpenNowLine schedule={schedule} en={en} />}
        </p>}
        <div className="place-head-actions">
          {detail && !detail.place.is_demo && <Button asChild variant="outline"><Link to="/journey" search={{place:id}}>{en?uiCopy.u_9b336ad64e:uiCopy.u_9b336ad64e}</Link></Button>}
          <Button asChild><Link to="/create" search={{ place: place.id, name }}><Camera />{t.review}</Link></Button>
        </div>
      </header>
      {!place.is_demo && !place.cover_url ? <div className="place-cover flex items-center justify-center bg-muted text-muted-foreground">{en ? uiCopy.u_5956ffdb71 : uiCopy.u_5956ffdb71}</div> : <img
        src={place.cover_url ?? images[place.image_key] ?? images["flowers"]}
        className="place-cover"
        alt={name}
      />}
      {photos.length > 1 && (
        <div className="place-public-gallery">
          {photos.map((url, index) => (
            <Button
              variant="ghost"
              className="place-gallery-thumb"
              key={url}
              aria-label={`${en ? uiCopy.u_2ecfb09351 : uiCopy.u_2ecfb09351} ${index + 1}`}
              onClick={() => setGalleryIndex(index)}
            >
              <img src={url} alt={`${name} · ${index + 1}`} />
            </Button>
          ))}
        </div>
      )}
      <div className="detail-layout">
        <section>
          <div className="place-description-heading">
            <h2>{en ? uiCopy.u_109a0c4bbc : uiCopy.u_109a0c4bbc}</h2>
            {Object.keys(translations).length > 0 && (
              <select
                className="field-select"
                aria-label={en ? uiCopy.u_08e3d48abb : uiCopy.u_08e3d48abb}
                value={descriptionLanguage}
                onChange={(e) => setDescriptionLanguage(e.target.value)}
              >
                <option value="">{en ? uiCopy.u_4993440c23 : uiCopy.u_4993440c23}</option>
                {Object.keys(translations).map((code) => (
                  <option key={code} value={code}>
                    {code.toUpperCase()}
                  </option>
                ))}
              </select>
            )}
          </div>
          <TranslatedContent kind="place" id={place.id} original={description || place.description} source={language}/>
          {place.is_demo && <p className="guide-note mt-3">{t.guideNote}</p>}
          {(["menu", "product", "service"] as const).map((kind) => {
            const rows = items.filter((item) => item.kind === kind);
            if (!rows.length) return null;
            return (
              <section className="place-public-catalog" key={kind}>
                <h2>
                  {kind === "menu"
                    ? en
                      ? uiCopy.u_589a003f80
                      : uiCopy.u_589a003f80
                    : kind === "product"
                      ? en
                        ? uiCopy.u_2a8479d859
                        : uiCopy.u_2a8479d859
                      : en
                        ? uiCopy.u_2c50939960
                        : uiCopy.u_2c50939960}
                </h2>
                {rows.map((item) => (
                  <article key={item.id}>
                    <div>
                      <h3>{language === "vi" && item.name_vi ? item.name_vi : item.name}</h3>
                      <p>
                        {language === "vi" && item.description_vi
                          ? item.description_vi
                          : item.description}
                      </p>
                    </div>
                    <strong className="grid justify-items-end gap-1">
                      {item.price_amount===null?originalPrice(null, item.currency_code, language):<Money amount={item.price_amount} currency={item.currency_code}/>}
                      {place.verified && item.price_amount !== null && <PayWithPi input={{ kind: "business", item_id: item.id }} />}
                    </strong>
                  </article>
                ))}
              </section>
            );
          })}
          <BusinessDetailsView template={place.business_template} details={place.category_details} currency={place.currency_code} />
          <QuickRating placeId={place.id} ownerId={place.owner_id}/>
          <section className="trusted-reviews mt-4" aria-label={en ? "Trusted reviews" : "Đánh giá đáng tin"}>
            <h2>{en ? "Trusted reviews" : "Đánh giá đáng tin"}{summary.data?.trustedCount ? <span className="ml-2 text-base font-normal">★ {summary.data.trustedAvg} · {summary.data.trustedCount} {en ? "reviews from senior explorers" : "đánh giá từ Nhà thám hiểm cấp cao"}</span> : null}</h2>
            {summary.data && !summary.data.trustedCount && <p className="muted-note">{en ? "No reviews from senior explorers yet" : "Chưa có đánh giá từ Nhà thám hiểm cấp cao"}</p>}
            {(feedback.data?.posts ?? []).filter(p => trustedIds.includes(p.id)).slice(0, 3).map(post => <MomentCard key={`t-${post.id}`} moment={post} />)}
            {summary.data?.trustedCount ? <a href="#all-reviews" className="text-sm font-medium text-primary">{en ? "See all" : "Xem tất cả"}</a> : null}
          </section>
          <h2 id="all-reviews">{en ? uiCopy.u_94f8f4c660 : uiCopy.u_94f8f4c660}{summary.data?.allCount ? <span className="ml-2 text-base font-normal">{en ? "All reviews" : "Tất cả đánh giá"} ★ {summary.data.allAvg} · {summary.data.allCount}</span> : null}</h2>
          {feedback.isPending ? (
            <p>{t.loading}</p>
          ) : feedback.isError ? (
            <p role="alert">{en ? uiCopy.u_884079d73b : uiCopy.u_884079d73b}</p>
          ) : feedback.data?.posts.length ? (
            trustedFirst(feedback.data.posts, trustedIds).map((post) => <MomentCard key={post.id} moment={post} />)
          ) : (
            <EmptyMoments />
          )}
          {feedback.data && feedback.data.total > 20 && (
            <div className="founder-pagination">
              <span>
                {page + 1}/{Math.ceil(feedback.data.total / 20)}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={en ? uiCopy.u_d676ae2541 : uiCopy.u_d676ae2541}
                  disabled={page === 0}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={en ? "Next feedback page" : uiCopy.u_48201dec5b}
                  disabled={(page + 1) * 20 >= feedback.data.total}
                  onClick={() => setPage(page + 1)}
                >
                  <ChevronRight />
                </Button>
              </div>
            </div>
          )}
        </section>
        <aside className="detail-facts">
          <div>
            <strong className="flex gap-2 items-center">
              <ShieldCheck size={15} />
              {place.verified ? t.verified : t.communityListed}
            </strong>
            <p>
              {place.verified
                ? en
                  ? uiCopy.u_fb7ac8a222
                  : uiCopy.u_fb7ac8a222
                : en
                  ? uiCopy.u_284de94e94
                  : uiCopy.u_284de94e94}
            </p>
          </div>
          <div>
            <strong className="flex gap-2 items-center">
              <MapPin size={15} />
              {t.address}
            </strong>
            <p>{place.address || (en ? uiCopy.u_05547c929f : uiCopy.u_05547c929f)}</p>
            {mapLink && (
              <Button asChild variant="outline" size="sm" className="mt-3">
                <a href={mapLink} target="_blank" rel="noopener noreferrer">{uiCopy.u_40cd7fa704}<ExternalLink />
                </a>
              </Button>
            )}
            {place.latitude !== null && place.longitude !== null && (
              <p>
                {place.latitude}, {place.longitude}
              </p>
            )}
          </div>
          {(schedule || place.opening_hours) && <div>
            <strong className="flex gap-2 items-center"><Clock size={15} />{en ? uiCopy.u_be5eb8d380 : uiCopy.u_be5eb8d380}</strong>
            {schedule ? <OpeningHoursSummary schedule={schedule} en={en} /> : <p className="whitespace-pre-wrap">{place.opening_hours}</p>}
          </div>}
          {!!served.length && <ServedLanguagesLine codes={served} en={en} />}
          {place.contact && <div>
            <strong className="flex gap-2 items-center"><Phone size={15} />{en ? uiCopy.u_603522f107 : uiCopy.u_603522f107}</strong>
            {tel ? <a className="flex min-h-12 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline" href={tel}><Phone size={16} />{en ? "Call" : "Gọi"} · <span className="tabular-nums">{place.contact}</span></a> : <p className="whitespace-pre-wrap">{place.contact}</p>}
          </div>}
          <div className="place-actions">
            {tel && <Button asChild variant="outline"><a href={tel}><Phone />{en ? uiCopy.u_603522f107 : uiCopy.u_603522f107}</a></Button>}
            {delivery.length > 0 && (delivery.length === 1 ? <Button asChild><a href={delivery[0]!.url} target="_blank" rel="noopener noreferrer"><UtensilsCrossed />{en ? uiCopy.u_c320725a5a : uiCopy.u_c320725a5a}</a></Button> : <DropdownMenu><DropdownMenuTrigger asChild><Button><UtensilsCrossed />{en ? uiCopy.u_c320725a5a : uiCopy.u_c320725a5a}</Button></DropdownMenuTrigger><DropdownMenuContent>{delivery.map(l => <DropdownMenuItem key={l.url} asChild><a href={l.url} target="_blank" rel="noopener noreferrer">{l.name}<ExternalLink /></a></DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>)}
            {roomUrl && <Button asChild><a href={roomUrl} target="_blank" rel="noopener noreferrer"><BedDouble />{en ? uiCopy.u_15e6a1907c : uiCopy.u_15e6a1907c}</a></Button>}
            {place.latitude!==null&&place.longitude!==null&&<Button asChild variant="outline"><a onClick={recordDirections} href={`https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`} target="_blank" rel="noopener noreferrer"><Navigation />{en?uiCopy.u_982c95c3d7:uiCopy.u_982c95c3d7}</a></Button>}
            {place.latitude!==null&&place.longitude!==null&&<SmartRide destination={{ name, address: place.address, latitude: place.latitude, longitude: place.longitude, country: place.country_code, city: place.city }}/>}
            {user&&place.latitude!==null&&place.longitude!==null&&<CheckInButton placeId={place.id} en={en}/>}
          </div>
          {place.is_business && <BusinessPayments place={place}/>}
          {place.is_business && (
            <BusinessClaim placeId={place.id} owned={Boolean(place.owner_id)} />
          )}
        </aside>
      </div>
      <Dialog
        open={galleryIndex !== null}
        onOpenChange={(open) => {
          if (!open) setGalleryIndex(null);
        }}
      >
        <DialogContent className="place-photo-dialog">
          <DialogHeader>
            <DialogTitle>{name}</DialogTitle>
            <DialogDescription>
              {en ? uiCopy.u_c893f92eeb : uiCopy.u_c893f92eeb} {(galleryIndex ?? 0) + 1}/{photos.length}
            </DialogDescription>
          </DialogHeader>
          {galleryIndex !== null && <img src={photos[galleryIndex]} alt={name} />}
          <div className="flex justify-between">
            <Button
              variant="outline"
              size="icon"
              aria-label={en ? uiCopy.u_55321e897c : uiCopy.u_55321e897c}
              disabled={galleryIndex === null || galleryIndex === 0}
              onClick={() => setGalleryIndex((index) => (index === null ? null : index - 1))}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={en ? uiCopy.u_4e6d97c5e9 : uiCopy.u_4e6d97c5e9}
              disabled={galleryIndex === null || galleryIndex >= photos.length - 1}
              onClick={() => setGalleryIndex((index) => (index === null ? null : index + 1))}
            >
              <ChevronRight />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
