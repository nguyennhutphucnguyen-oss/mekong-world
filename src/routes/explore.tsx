import { createFileRoute, ClientOnly, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Search, Map, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMekong } from "@/components/mekong/context";
import { PlaceCard } from "@/components/mekong/places";
import { discoveryQuery } from "@/lib/mekong/queries";
import { pageHead } from "@/lib/mekong/content";
const MekongMap = lazy(() => import("@/components/mekong/map"));
export const Route = createFileRoute("/explore")({
  validateSearch: z.object({
    q: z.string().max(120).optional(),
    category: z.string().max(30).optional(),
  }),
  head: () =>
    pageHead(
      "Explore the Mekong",
      "Find flower villages, local food, coffee shops and authentic Mekong Delta experiences.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(discoveryQuery),
  component: Explore,
});
function Explore() {
  const { t, language } = useMekong();
  const { data } = useSuspenseQuery(discoveryQuery);
  const search = Route.useSearch();
  const [q, setQ] = useState(search.q ?? "");
  const [view, setView] = useState("list");
  const [city, setCity] = useState("all");
  const navigate = useNavigate();
  const places = data.places.filter(
    (p) =>
      (!search.category || p.category === search.category) &&
      (!search.q ||
        `${p.name} ${p.name_vi} ${p.category} ${p.city}`
          .toLowerCase()
          .includes(search.q.toLowerCase())) &&
      (city === "all" || p.city === city),
  );
  return (
    <div className="page-width fade-in">
      <div className="page-heading">
        <p className="section-eyebrow">{t.eyebrow}</p>
        <h1>{t.explore}</h1>
        <p>{t.findCopy}</p>
      </div>
      <div className="filter-bar">
        <form
          className="filter-search flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ to: "/explore", search: { ...search, q } });
          }}
        >
          <Input
            aria-label={t.searchAction}
            value={q}
            maxLength={120}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.search}
          />
          <Button size="icon" aria-label={t.searchAction}>
            <Search />
          </Button>
        </form>
        <select
          className="field-select"
          aria-label={language === "en" ? "Category" : "Danh mục"}
          value={search.category ?? ""}
          onChange={(e) =>
            navigate({ to: "/explore", search: { ...search, category: e.target.value } })
          }
        >
          <option value="">{t.all}</option>
          {data.categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {language === "vi" ? c.name_vi : c.name}
            </option>
          ))}
        </select>
        <select
          className="field-select"
          aria-label={language === "en" ? "City" : "Thành phố"}
          value={city}
          onChange={(e) => setCity(e.target.value)}
        >
          <option value="all">{language === "en" ? "All cities" : "Mọi thành phố"}</option>
          {[...new Set(data.places.map((place) => place.city))].sort().map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <Button
          variant={view === "list" ? "secondary" : "ghost"}
          size="icon"
          aria-label={t.list}
          title={t.list}
          onClick={() => setView("list")}
        >
          <LayoutGrid />
        </Button>
        <Button
          variant={view === "map" ? "secondary" : "ghost"}
          size="icon"
          aria-label={t.map}
          title={t.map}
          onClick={() => setView("map")}
        >
          <Map />
        </Button>
      </div>
      <div className="explore-grid">
        {view === "list" ? (
          places.length ? (
            <div className="place-grid">
              {places.map((p) => (
                <PlaceCard key={p.id} place={p} />
              ))}
            </div>
          ) : (
            <p className="muted-note py-12">{t.noResults}</p>
          )
        ) : (
          <>
            <ClientOnly
              fallback={<div className="map-frame grid place-items-center">{t.loading}</div>}
            >
              <Suspense fallback={<p>{t.loading}</p>}>
                <MekongMap places={places} />
              </Suspense>
            </ClientOnly>
            <p className="map-disclaimer">
              {language === "en"
                ? "Sa Dec area map. Demo guides have no verified coordinates; only located places appear as pins."
                : "Bản đồ khu vực Sa Đéc. Hướng dẫn mẫu chưa có tọa độ xác minh; chỉ địa điểm có tọa độ mới hiện ghim."}
            </p>
          </>
        )}
        <p className="guide-note">{t.guideNote}</p>
      </div>
    </div>
  );
}
