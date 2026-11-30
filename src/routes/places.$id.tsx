import { TravelCare } from "@/components/mekong/travel-care";
import { SmartRide } from "@/components/mekong/smart-ride";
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
import { PriceConversion } from "@/components/mekong/price-conversion";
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
      loaderData?.place.name ?? "Place unavailable",
      loaderData?.place.description ?? "Discover a local Mekong destination.",
      loaderData
        ? (loaderData.place.cover_url ?? images[loaderData.place.image_key] ?? images["flowers"])
        : undefined,
    ),
  component: Place,
});
function Place() {
  const { id } = Route.useParams();
  const { data: detail } = useSuspenseQuery(detailQuery(id));
  const { t, language, user } = useMekong();
  const en = language === "en";
  const [page, setPage] = useState(0);
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const [descriptionLanguage, setDescriptionLanguage] = useState("");
  const feedback = useQuery(feedbackQuery(id, page));
  const recordDirections = useBusinessEvent(id,detail?.place.is_business??false);
  if (!detail)
    return (
      <div className="page-width py-16">
        <h1 className="section-title">{en ? "Place unavailable" : "Địa điểm không khả dụng"}</h1>
      </div>
    );
  const { place, gallery, items } = detail;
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
      <div className="page-heading section-top">
        <div>
          <p className="section-eyebrow">
            {place.is_demo ? t.demo : <BusinessTrust place={place}/>}
          </p>
          <h1>{name}</h1>
          <p className="flex gap-1 items-center">
            <MapPin size={13} />
            {place.locality && `${place.locality}, `}{place.city}, {place.province} · {countryName(place.country_code,language)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">{detail && !detail.place.is_demo && <Button asChild variant="outline" size="sm"><Link to="/journey" search={{place:id}}>{en?"Add to My Trip":"Thêm vào chuyến đi"}</Link></Button>}
        <Button asChild size="sm">
          <Link to="/create" search={{ place: place.id, name }}>
            <Camera />
            {t.review}
          </Link>
        </Button></div>
      </div>
      {!place.is_demo && !place.cover_url ? <div className="place-cover flex items-center justify-center bg-muted text-muted-foreground">{en ? "Place photo not available" : "Chưa có ảnh địa điểm"}</div> : <img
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
              aria-label={`${en ? "Open photo" : "Mở ảnh"} ${index + 1}`}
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
            <h2>{en ? "The local story" : "Câu chuyện địa phương"}</h2>
            {Object.keys(translations).length > 0 && (
              <select
                className="field-select"
                aria-label={en ? "Description language" : "Ngôn ngữ mô tả"}
                value={descriptionLanguage}
                onChange={(e) => setDescriptionLanguage(e.target.value)}
              >
                <option value="">{en ? "English" : "Tiếng Việt"}</option>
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
                      ? "Menu"
                      : "Thực đơn"
                    : kind === "product"
                      ? en
                        ? "Products"
                        : "Sản phẩm"
                      : en
                        ? "Services"
                        : "Dịch vụ"}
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
                    <strong>
                      {originalPrice(item.price_amount, item.currency_code, language)}
                      {item.price_amount!==null&&<PriceConversion amount={item.price_amount} currency={item.currency_code}/>}
                    </strong>
                  </article>
                ))}
              </section>
            );
          })}
          <QuickRating placeId={place.id} ownerId={place.owner_id}/>
          <h2>{en ? "Community feedback" : "Phản hồi cộng đồng"}</h2>
          {feedback.isPending ? (
            <p>{t.loading}</p>
          ) : feedback.isError ? (
            <p role="alert">{en ? "Feedback could not be loaded." : "Không tải được phản hồi."}</p>
          ) : feedback.data?.posts.length ? (
            feedback.data.posts.map((post) => <MomentCard key={post.id} moment={post} />)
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
                  aria-label={en ? "Previous feedback page" : "Trang trước"}
                  disabled={page === 0}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={en ? "Next feedback page" : "Trang sau"}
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
                  ? "Business verification reviewed by administration."
                  : "Doanh nghiệp được quản trị xét xác minh."
                : en
                  ? "Community-listed information; ownership is not verified."
                  : "Thông tin cộng đồng; chưa xác minh sở hữu."}
            </p>
          </div>
          <div>
            <strong className="flex gap-2 items-center">
              <MapPin size={15} />
              {t.address}
            </strong>
            <p>{place.address || (en ? "Not supplied" : "Chưa cung cấp")}</p>
            {mapLink && (
              <Button asChild variant="outline" size="sm" className="mt-3">
                <a href={mapLink} target="_blank" rel="noopener noreferrer">
                  Google Maps
                  <ExternalLink />
                </a>
              </Button>
            )}
            {place.latitude !== null && place.longitude !== null && (
              <p>
                {place.latitude}, {place.longitude}
              </p>
            )}
          </div>
          {place.opening_hours && <div>
            <strong className="flex gap-2 items-center"><Clock size={15} />{en ? "Opening hours" : "Giờ mở cửa"}</strong>
            <p className="whitespace-pre-wrap">{place.opening_hours}</p>
          </div>}
          {place.contact && <div>
            <strong className="flex gap-2 items-center"><Phone size={15} />{en ? "Contact" : "Liên hệ"}</strong>
            <p className="whitespace-pre-wrap">{place.contact}</p>
          </div>}
          <div><strong>{en?"Reliable ratings":"Đánh giá đáng tin"}</strong><p>{place.reliable_rating!==null?`${Number(place.reliable_rating).toFixed(1)}/5 · ${place.reliable_rating_count}`:(en?"No verified ratings yet":"Chưa có đánh giá xác minh")}</p>{place.latest_experience&&<small>{en?"Latest verified experience":"Trải nghiệm xác minh gần nhất"}: {place.latest_experience}</small>}</div>
          <div><strong>{en?"Status & seasons":"Tình trạng & mùa"}</strong><p>{place.business_status.replaceAll("_"," ")}{place.status_as_of?` · ${place.status_as_of}`:""}</p>{place.season_months.length>0&&<p>{en?"Available months":"Tháng phục vụ"}: {place.season_months.join(", ")}</p>}</div>
          <div className="place-actions">
            {tel && <Button asChild variant="outline"><a href={tel}><Phone />{en ? "Contact" : "Liên hệ"}</a></Button>}
            {delivery.length > 0 && (delivery.length === 1 ? <Button asChild><a href={delivery[0]!.url} target="_blank" rel="noopener noreferrer"><UtensilsCrossed />{en ? "Order Food" : "Đặt đồ ăn"}</a></Button> : <DropdownMenu><DropdownMenuTrigger asChild><Button><UtensilsCrossed />{en ? "Order Food" : "Đặt đồ ăn"}</Button></DropdownMenuTrigger><DropdownMenuContent>{delivery.map(l => <DropdownMenuItem key={l.url} asChild><a href={l.url} target="_blank" rel="noopener noreferrer">{l.name}<ExternalLink /></a></DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>)}
            {roomUrl && <Button asChild><a href={roomUrl} target="_blank" rel="noopener noreferrer"><BedDouble />{en ? "Book Room" : "Đặt phòng"}</a></Button>}
            {place.latitude!==null&&place.longitude!==null&&<Button asChild variant="outline"><a onClick={recordDirections} href={`https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`} target="_blank" rel="noopener noreferrer"><Navigation />{en?"Directions":"Chỉ đường"}</a></Button>}
            {place.latitude!==null&&place.longitude!==null&&<SmartRide destination={{ name, address: place.address, latitude: place.latitude, longitude: place.longitude, country: place.country_code, city: place.city }}/>}
            {user&&place.latitude!==null&&place.longitude!==null&&<CheckInButton placeId={place.id} en={en}/>}
          </div>
          <TravelCare/>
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
              {en ? "Photo" : "Ảnh"} {(galleryIndex ?? 0) + 1}/{photos.length}
            </DialogDescription>
          </DialogHeader>
          {galleryIndex !== null && <img src={photos[galleryIndex]} alt={name} />}
          <div className="flex justify-between">
            <Button
              variant="outline"
              size="icon"
              aria-label={en ? "Previous photo" : "Ảnh trước"}
              disabled={galleryIndex === null || galleryIndex === 0}
              onClick={() => setGalleryIndex((index) => (index === null ? null : index - 1))}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={en ? "Next photo" : "Ảnh sau"}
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
