import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Camera, MapPin, Clock, Phone, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { MomentCard } from "@/components/mekong/moment-card";
import { EmptyMoments } from "@/components/mekong/places";
import { discoveryQuery } from "@/lib/mekong/queries";
import { images, pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/places/$id")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(discoveryQuery);
    const place = data.places.find((p) => p.id === params.id);
    if (!place) throw notFound();
    return place;
  },
  head: ({ loaderData }) =>
    pageHead(
      loaderData?.name ?? "Place unavailable",
      loaderData?.description ?? "Discover a local Mekong destination.",
      loaderData ? (images[loaderData.image_key] ?? images["flowers"]) : undefined,
    ),
  component: Place,
});
function Place() {
  const place = Route.useLoaderData();
  const { data } = useSuspenseQuery(discoveryQuery);
  const { t, language } = useMekong();
  const posts = data.posts.filter((p) => p.place_id === place.id);
  return (
    <div className="page-width fade-in">
      <div className="page-heading section-top">
        <div>
          <p className="section-eyebrow">
            {place.is_demo ? t.demo : place.verified ? t.verified : t.communityListed}
          </p>
          <h1>{language === "vi" ? place.name_vi : place.name}</h1>
          <p className="flex gap-1 items-center">
            <MapPin size={13} />
            {place.city}, {place.province}
          </p>
        </div>
        <Button asChild size="sm">
          <Link
            to="/create"
            search={{ place: place.id, name: language === "vi" ? place.name_vi : place.name }}
          >
            <Camera />
            {t.review}
          </Link>
        </Button>
      </div>
      <img
        src={images[place.image_key] ?? images["flowers"]}
        className="place-cover"
        alt={place.name}
      />
      <div className="detail-layout">
        <section>
          <h2>{language === "en" ? "The local story" : "Câu chuyện địa phương"}</h2>
          <p>{language === "vi" ? place.description_vi : place.description}</p>
          {place.is_demo && <p className="guide-note mt-3">{t.guideNote}</p>}
          <h2>{t.moments}</h2>
          {posts.length ? posts.map((p) => <MomentCard key={p.id} moment={p} />) : <EmptyMoments />}
        </section>
        <aside className="detail-facts">
          <div>
            <strong className="flex gap-2 items-center">
              <ShieldCheck size={15} />
              {place.verified ? t.verified : t.communityListed}
            </strong>
            <p>
              {language === "en"
                ? "No verified ownership or partnership is implied."
                : "Không xác nhận quyền sở hữu hay quan hệ đối tác."}
            </p>
          </div>
          <div>
            <strong className="flex gap-2 items-center">
              <MapPin size={15} />
              {t.address}
            </strong>
            <p>{place.address || (language === "en" ? "Not yet verified" : "Chưa xác minh")}</p>
          </div>
          <div>
            <strong className="flex gap-2 items-center">
              <Clock size={15} />
              {language === "en" ? "Opening hours" : "Giờ mở cửa"}
            </strong>
            <p>
              {place.opening_hours || (language === "en" ? "Not yet verified" : "Chưa xác minh")}
            </p>
          </div>
          <div>
            <strong className="flex gap-2 items-center">
              <Phone size={15} />
              {language === "en" ? "Contact" : "Liên hệ"}
            </strong>
            <p>{place.contact || (language === "en" ? "Not yet verified" : "Chưa xác minh")}</p>
          </div>
          <p className="muted-note">
            {language === "en"
              ? "Owner claims and verified menus are planned for a future update."
              : "Yêu cầu sở hữu và thực đơn xác minh sẽ được bổ sung sau."}
          </p>
        </aside>
      </div>
    </div>
  );
}
