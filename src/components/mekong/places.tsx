import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { countryName } from "@/lib/mekong/countries";
import { Link } from "@tanstack/react-router";
import {
  Bookmark,
  MapPin,
  ArrowUpRight,
  Utensils,
  Coffee,
  ShoppingBag,
  Compass,
  Flower2,
  Ship,
  House,
  Landmark,
  PartyPopper,
  Store,
  Camera,
  ArrowRight,
  BookOpen,
  Hammer,
  Hotel,
} from "lucide-react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { images } from "@/lib/mekong/content";
import { toggleFavorite } from "@/lib/mekong/data.functions";
import type { Place } from "@/lib/mekong/queries";
import { discoveryQuery } from "@/lib/mekong/queries";
import { useMekong, usePrivateData } from "./context";
import { BusinessTrust } from "./trust-indicators";
export const categoryIcons = [
  { key: "food", icon: Utensils },
  { key: "coffee", icon: Coffee },
  { key: "specialties", icon: ShoppingBag },
  { key: "flowers", icon: Flower2 },
  { key: "crafts", icon: Hammer },
  { key: "hotels", icon: Hotel },
  { key: "experiences", icon: Ship },
  { key: "homestays", icon: House },
  { key: "culture", icon: Landmark },
  { key: "festivals", icon: PartyPopper },
  { key: "services", icon: Store },
] as const;
export function Categories() {
  const { language } = useMekong();
  const { data } = useSuspenseQuery(discoveryQuery);
  return (
    <div className="category-strip">
      {data.categories.map((category) => {
        const Icon = categoryIcons.find((c) => c.key === category.slug)?.icon ?? Compass;
        return (
          <Button asChild variant="ghost" className="category-item" key={category.id}>
            <Link to="/explore" search={{ category: category.slug }}>
              <span className="category-icon">
                <Icon />
              </span>
              {language === "vi" ? category.name_vi : category.name}
            </Link>
          </Button>
        );
      })}
    </div>
  );
}
export function PlaceCard({ place }: { place: Place }) {
 const uiCopy = useUiCopy();

  const { t, language, user } = useMekong();
  const privateData = usePrivateData();
  const saved = privateData.data?.favorites.some((f) => f.place_id === place.id) ?? false;
  const client = useQueryClient();
  const toggle = useServerFn(toggleFavorite);
  const mutation = useMutation({
    mutationFn: () => toggle({ data: { place_id: place.id, saved } }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["private"] }),
    onError: (e) => toast.error(e.message),
  });
  const { data } = useSuspenseQuery(discoveryQuery);
  const cat = data.categories.find((c) => c.id === place.category_id);
  const Icon = categoryIcons.find((c) => c.key === cat?.slug)?.icon ?? Compass;
  return (
    <article className="place-card">
      <div className="place-image">
        <Link to="/places/$id" params={{ id: place.id }}>
          {!place.is_demo && !place.cover_url ? <div className="flex items-center justify-center h-full bg-muted text-muted-foreground text-xs">{language === "en" ? uiCopy.u_5956ffdb71 : uiCopy.u_5956ffdb71}</div> : <img
            src={place.cover_url ?? (place.is_demo ? images[place.image_key] ?? images["flowers"] : undefined)}
            alt={language === "vi" ? place.name_vi : place.name}
            loading="lazy"
          />}
        </Link>
        <span className="place-category">
          <Icon size={11} />
          {cat ? (language === "vi" ? cat.name_vi : cat.name) : place.category}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="save-place"
          aria-label={saved ? t.saved : t.save}
          title={saved ? t.saved : t.save}
          disabled={mutation.isPending}
          onClick={() => {
            if (!user) {
              toast(t.authNeeded);
              return;
            }
            mutation.mutate();
          }}
        >
          <Bookmark fill={saved ? "currentColor" : "none"} />
        </Button>
      </div>
      <div className="place-body">
        <Link to="/places/$id" params={{ id: place.id }}>
          <h3>{language === "vi" ? place.name_vi : place.name}</h3>
        </Link>
        <div className="place-meta">
          <MapPin size={11} />
          {place.city}, {countryName(place.country_code,language)}
        </div>
        <div className="place-meta">{place.reliable_rating!==null?`${Number(place.reliable_rating).toFixed(1)}/5 · ${place.reliable_rating_count} ${language==="en"?uiCopy.u_62588cd0fd:uiCopy.u_62588cd0fd}`:(language==="en"?uiCopy.u_9e96fd7f12:uiCopy.u_9e96fd7f12)}</div>
        {place.latest_experience&&<small className="muted-note">{language==="en"?uiCopy.u_18f36e31c9:uiCopy.u_18f36e31c9}: {place.latest_experience}</small>}
        {place.business_status!=="unknown"&&<small className="muted-note block">{place.business_status.replaceAll("_"," ")}{place.status_as_of?` · ${place.status_as_of}`:""}</small>}
        <div className="place-bottom">
          <span>
            <i className="demo-dot" />
            {place.is_demo ? t.demo : <BusinessTrust place={place}/>}
          </span>
          <Link to="/places/$id" params={{ id: place.id }} aria-label={place.name}>
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}
export function EmptyMoments() {
  const { t } = useMekong();
  return (
    <div className="empty-moments">
      <span className="empty-icon">
        <Camera size={24} />
      </span>
      <div>
        <h3>{t.empty}</h3>
        <p>{t.emptyCopy}</p>
        <Button asChild size="sm">
          <Link to="/create">
            <Camera />
            {t.share}
          </Link>
        </Button>
      </div>
    </div>
  );
}
export function PassportBand() {
 const uiCopy = useUiCopy();

  const { t } = useMekong();
  return (
    <aside className="passport-band">
      <span className="section-eyebrow">
        {t.home === uiCopy.u_738a4cd148 ? uiCopy.u_2ead03262e : uiCopy.u_2ead03262e}
      </span>
      <h3>{t.passport}</h3>
      <p>{t.passportCopy}</p>
      <Link to="/profile">
        {t.startJourney}
        <ArrowRight size={14} />
      </Link>
      <small>{t.nonMonetary}</small>
      <BookOpen />
    </aside>
  );
}
