import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, MapPin, ArrowRight, Camera, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { Categories, PlaceCard, EmptyMoments, PassportBand } from "@/components/mekong/places";
import { MomentCard } from "@/components/mekong/moment-card";
import { discoveryQuery } from "@/lib/mekong/queries";
import { heroImage, pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Local Stories. Global Connections.",
      "Discover the food, flower villages, coffee and authentic community stories of Vietnam’s Mekong Delta.",
      heroImage,
    ),
  loader: ({ context }) => {
    return context.queryClient.ensureQueryData(discoveryQuery);
  },
  component: Home,
});
function Home() {
  const { t, language } = useMekong();
  const { data } = useSuspenseQuery(discoveryQuery);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  return (
    <div className="fade-in">
      <section className="hero">
        <img
          className="hero-image"
          src={heroImage}
          alt="Yellow chrysanthemums and a wooden boat at Sa Dec Flower Village"
        />
        <div className="hero-content page-width">
          <div className="hero-eyebrow">{t.eyebrow}</div>
          <h1>
            MEKONG
            <br />
            <span>WORLD</span>
          </h1>
          <p className="hero-tagline">{t.tagline}</p>
          <p className="hero-copy">{t.heroCopy}</p>
          <div className="hero-actions">
            <Button asChild variant="hero">
              <Link to="/explore">
                {t.discover}
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="heroOutline">
              <Link to="/create">
                <Camera />
                {t.share}
              </Link>
            </Button>
          </div>
        </div>
        <div className="hero-location">
          <MapPin size={13} />
          {t.location}
        </div>
      </section>
      <div className="page-width">
        <div className="search-wrap">
          <form
            className="search-box"
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ to: "/explore", search: { q: search } });
            }}
          >
            <div className="search-input">
              <Search />
              <input
                value={search}
                maxLength={120}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.search}
                aria-label={t.searchAction}
              />
            </div>
            <span className="location-select">
              <MapPin size={13} />
              {t.location}
              <ChevronDown size={12} />
            </span>
            <Button type="submit">
              <Search />
              <span className="search-button-label">{t.searchAction}</span>
            </Button>
          </form>
        </div>
        <Categories />
        <section className="content-section">
          <div className="section-top">
            <div>
              <p className="section-eyebrow">{t.curated}</p>
              <h2 className="section-title">{t.find}</h2>
              <p className="section-subtitle">{t.findCopy}</p>
            </div>
            <Link className="section-link" to="/explore">
              {t.allPlaces}
              <ArrowRight size={14} />
            </Link>
          </div>
          <div className="place-grid">
            {data.places.slice(0, 4).map((place) => (
              <PlaceCard key={place.id} place={place} />
            ))}
          </div>
          <p className="guide-note">{t.guideNote}</p>
        </section>
        <div className="home-bottom">
          <section className="content-section">
            <div className="section-top">
              <div>
                <h2 className="section-title">{t.moments}</h2>
                <p className="section-subtitle">{t.momentsCopy}</p>
              </div>
              <Link className="section-link" to="/community">
                {t.viewCommunity}
                <ArrowRight size={14} />
              </Link>
            </div>
            {data.posts.length ? (
              data.posts.slice(0, 1).map((post) => <MomentCard key={post.id} moment={post} />)
            ) : (
              <EmptyMoments />
            )}
          </section>
          <PassportBand />
        </div>
        <section className="home-world-link"><div><p className="section-eyebrow">{language === "en" ? "BEYOND THE RIVER" : "VƯƠN XA TỪ DÒNG SÔNG"}</p><h2>MEKONG <span className="text-lotus">❤️</span> WORLD</h2></div><Button asChild variant="outline"><Link to="/world">{language === "en" ? "World Forum" : "Diễn đàn thế giới"}<ArrowRight/></Link></Button></section>
      </div>
    </div>
  );
}
