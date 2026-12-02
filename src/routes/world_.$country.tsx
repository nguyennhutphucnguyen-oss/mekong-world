import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { CountryChat } from "@/components/mekong/country-chat";
import { CountryFlag } from "@/components/mekong/country-flag";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Camera, Globe2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MomentCard } from "@/components/mekong/moment-card";
import { useMekong } from "@/components/mekong/context";
import { forumQuery } from "@/lib/mekong/forum-queries";
import { COUNTRY_CODES, countryName } from "@/lib/mekong/countries";
import { pageHead } from "@/lib/mekong/content";
import { COUNTRY_GUIDE_TABS } from "@/lib/mekong/knowledge";
import { CountryGuidePanel, CountryIntro } from "@/components/mekong/country-guide";
export const Route = createFileRoute("/world_/$country")({
  validateSearch: z.object({ post: z.uuid().optional(), page: z.number().int().min(0).catch(0).optional(), section: z.enum(COUNTRY_GUIDE_TABS).optional().catch(undefined) }),
  loaderDeps: ({ search }) => ({ post: search.post, page: search.page }),
  loader: ({ context, params, deps }) => { if (!COUNTRY_CODES.includes(params.country.toUpperCase())) throw notFound(); return context.queryClient.ensureQueryData(forumQuery(params.country.toUpperCase(), deps.page ?? 0, deps.post)); },
  head: ({ loaderData }) => pageHead(loaderData ? `${countryName(loaderData.country)} · World Forum` : "World Forum unavailable", loaderData ? `Authentic photos, culture and personal stories from ${countryName(loaderData.country)} in MEKONG ❤️ WORLD.` : "Explore MEKONG WORLD country and territory forums."),
  component: CountryForum,
});
function CountryForum() {
 const uiCopy = useUiCopy();

  const { country } = Route.useParams(), code = country.toUpperCase(), search = Route.useSearch(), navigate = Route.useNavigate();
  const { language } = useMekong(), en = language === "en", page = search.page ?? 0;
  const { data } = useSuspenseQuery(forumQuery(code, page, search.post));
  const section = search.post ? "community" : search.section ?? COUNTRY_GUIDE_TABS[0];
  return <div className="page-width forum-page fade-in"><Link to="/world" className="section-link"><ArrowLeft size={14}/>{en ? uiCopy.u_1fc5ecde87 : uiCopy.u_1fc5ecde87}</Link><header className="country-header">
      <h1 className="forum-country-title"><span><CountryFlag code={code} language={language}/></span>{countryName(code, language)}</h1>
      <CountryIntro country={code}/>
      <Button asChild size="lg" className="country-share"><Link to="/world/compose" search={{ country: code }}><Camera/>{en ? uiCopy.u_b0efa11dd4 : uiCopy.u_b0efa11dd4}</Link></Button>
    </header>
    <CountryGuidePanel country={code} section={section} onSection={next => navigate({ search: { section: next } })}/>
    {section === "community" && <><CountryChat key={code} country={code}/>{search.post && <Button asChild variant="link" className="mb-5"><Link to="/world/$country" params={{ country: code }} search={{}}>{en ? uiCopy.u_bfeb61d874 : uiCopy.u_bfeb61d874}</Link></Button>}
    {data.posts.length ? <section className="gallery-masonry forum-stories" aria-label={en ? uiCopy.u_c2d9202a68 : uiCopy.u_c2d9202a68}>{data.posts.map(p => <MomentCard key={p.id} moment={p} avatars={data.avatars}/>)}</section> : <section className="gallery-empty"><Globe2 size={40}/><h2>{en ? uiCopy.u_2858ca9c72 : uiCopy.u_2858ca9c72}</h2><p>{search.post ? (en ? uiCopy.u_ece8f8bbf2 : uiCopy.u_ece8f8bbf2) : (en ? uiCopy.u_902da7d406 : uiCopy.u_902da7d406)}</p></section>}
    {!search.post && data.total > 24 && <nav className="flex justify-center items-center gap-4 my-8" aria-label={en ? uiCopy.u_a75fc51f08 : uiCopy.u_a75fc51f08}><Button variant="outline" size="icon" aria-label={en ? uiCopy.u_d676ae2541 : uiCopy.u_d676ae2541} disabled={page === 0} onClick={() => navigate({ search: { section: "community", page: page - 1 } })}><ArrowLeft/></Button><span>{page + 1} / {Math.ceil(data.total / 24)}</span><Button variant="outline" size="icon" aria-label={en ? "Next page" : uiCopy.u_48201dec5b} disabled={(page + 1) * 24 >= data.total} onClick={() => navigate({ search: { section: "community", page: page + 1 } })}><ArrowRight/></Button></nav>}</>}
  </div>;
}