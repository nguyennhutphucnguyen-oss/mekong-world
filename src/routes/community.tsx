import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { getCommunityMoment } from "@/lib/mekong/community-moment.functions";
import { notificationWords } from "@/lib/mekong/notification-target";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Plus, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { EmptyMoments, PassportBand } from "@/components/mekong/places";
import { MomentCard } from "@/components/mekong/moment-card";
import { discoveryQuery } from "@/lib/mekong/queries";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/community")({
  validateSearch: z.object({ moment: z.uuid().optional(), comment:z.uuid().optional() }),
  head: () =>
    pageHead(
      "Mekong Moments",
      "Authentic community stories, photographs and reviews from Vietnam’s Mekong Delta.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(discoveryQuery),
  component: Community,
});
function Community() {
 const uiCopy = useUiCopy();

  const { t, language, user, ready } = useMekong();
  const { data } = useSuspenseQuery(discoveryQuery);
  const {moment,comment}=Route.useSearch(),get=useServerFn(getCommunityMoment);
  const single=useQuery({queryKey:["community-moment",moment,user?.id??"guest"],queryFn:()=>get({data:moment??""}),enabled:!!moment&&ready,staleTime:0,retry:false});
  const posts=moment?(single.data?[single.data.post]:[]):data.posts;
  useEffect(()=>{if(moment&&(single.data===null||single.isError))toast.error(notificationWords[language].unavailable);},[moment,single.data,single.isError,language]);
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
          <Button asChild variant="outline" className="mb-6"><Link to="/gallery">{language === "en" ? uiCopy.u_7593ed6e74 : uiCopy.u_7593ed6e74} →</Link></Button>
          {moment&&single.isPending?<p role="status">{t.loading}</p>:posts.length?posts.map(p=><MomentCard key={p.id} moment={p} focusComment={comment} {...(single.data?{avatars:single.data.avatars}:{})}/>):<EmptyMoments/>}
        </section>
        <aside className="community-aside">
          <Leaf className="text-primary" size={26} />
          <h3>{language === "en" ? uiCopy.u_c8a2d33068 : uiCopy.u_c8a2d33068}</h3>
          <p>
            {language === "en"
              ? uiCopy.u_d6e5e89a67
              : uiCopy.u_d6e5e89a67}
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
