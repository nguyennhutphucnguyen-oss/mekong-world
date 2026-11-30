import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Plus, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { EmptyMoments, PassportBand } from "@/components/mekong/places";
import { MomentCard } from "@/components/mekong/moment-card";
import { discoveryQuery } from "@/lib/mekong/queries";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/community")({
  validateSearch: z.object({ moment: z.string().optional() }),
  head: () =>
    pageHead(
      "Mekong Moments",
      "Authentic community stories, photographs and reviews from Vietnam’s Mekong Delta.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(discoveryQuery),
  component: Community,
});
function Community() {
  const { t, language } = useMekong();
  const { data } = useSuspenseQuery(discoveryQuery);
  const { moment } = Route.useSearch();
  const posts = moment ? data.posts.filter((p) => p.id === moment) : data.posts;
  return (
    <div className="page-width fade-in">
      <div className="page-heading section-top">
        <div>
          <h1>{t.moments}</h1>
          <p>{t.momentsCopy}</p>
        </div>
        <Button asChild size="sm">
          <Link to="/create">
            <Plus />
            {t.share}
          </Link>
        </Button>
      </div>
      <div className="community-layout">
        <section>
          <Button asChild variant="outline" className="mb-6"><Link to="/gallery">{language === "en" ? "Mekong Beauty · Photo gallery" : "Vẻ đẹp Mekong · Thư viện ảnh"} →</Link></Button>
          {posts.length ? posts.map((p) => <MomentCard key={p.id} moment={p} />) : <EmptyMoments />}
        </section>
        <aside className="community-aside">
          <Leaf className="text-primary" size={26} />
          <h3>{language === "en" ? "A community, rooted here." : "Cộng đồng từ miền Tây."}</h3>
          <p>
            {language === "en"
              ? "Share what you experienced, give credit to local people, and keep every review honest. Your small discoveries make a difference."
              : "Chia sẻ trải nghiệm thực tế, tôn trọng người địa phương và đánh giá trung thực. Mỗi khám phá nhỏ đều có ý nghĩa."}
          </p>
          <div className="mt-4">
            <Link to="/guidelines">{t.guidelines} →</Link>
          </div>
          <PassportBand />
        </aside>
      </div>
    </div>
  );
}
