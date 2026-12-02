import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { Camera, ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { MomentCard } from "@/components/mekong/moment-card";
import { useMekong } from "@/components/mekong/context";
import { getGallery } from "@/lib/mekong/gallery.functions";
import { pageHead } from "@/lib/mekong/content";
const query = (page: number, photo?: string) => queryOptions({ queryKey: ["gallery", page, photo ?? ""], queryFn: () => getGallery({ data: { page, ...(photo ? { photo } : {}) } }), staleTime: 30000, refetchInterval: 240000 });
export const Route = createFileRoute("/gallery")({
  validateSearch: z.object({ photo: z.uuid().optional(), page: z.number().int().min(0).catch(0).optional() }),
  head: () => pageHead(UI_COPY.en.u_37857fa551, "A unified photo gallery celebrating authentic Mekong Delta landscapes, culture, people and local life, with credited photographers."),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(query(deps.page ?? 0, deps.photo)),
  component: Gallery,
});
function Gallery() {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en"; const search = Route.useSearch(), navigate = Route.useNavigate(); const page = search.page ?? 0;
  const { data } = useSuspenseQuery(query(page, search.photo));
  const [selected, setSelected] = useState<string | null>(search.photo ?? null);
  const index = data.posts.findIndex(p => p.id === selected), photo = data.posts[index];
  const close = () => { setSelected(null); if (search.photo) navigate({ search: {} }); };
  return <div className="page-width gallery-page fade-in"><header className="gallery-heading"><div><p className="section-eyebrow">{uiCopy.u_ad6016449d}</p><h1>{en ? uiCopy.u_37857fa551 : uiCopy.u_37857fa551}</h1><p>{en ? uiCopy.u_fbe2fd4f7d : uiCopy.u_fbe2fd4f7d}</p></div><Button asChild><Link to="/gallery/upload"><Camera/>{en ? uiCopy.u_d787318af7 : uiCopy.u_d787318af7}</Link></Button></header>
    <nav className="beauty-view-tabs" aria-label={uiCopy.u_a0461d251c}><Button asChild variant="secondary"><Link to="/gallery" search={{}}>{en ? uiCopy.u_b6dbc56d28 : uiCopy.u_b6dbc56d28}</Link></Button><Button asChild variant="ghost"><Link to="/world">{uiCopy.u_b30da061d1}<ArrowRight/></Link></Button></nav>
    {search.photo && <Button asChild variant="link" className="mb-5"><Link to="/gallery" search={{}}>{en ? uiCopy.u_be4965c111 : uiCopy.u_be4965c111}</Link></Button>}
    {data.posts.length ? <section className="gallery-masonry" aria-label={en ? uiCopy.u_16bf1f417e : uiCopy.u_16bf1f417e}>{data.posts.map(p => <MomentCard key={p.id} moment={p} photoTile avatars={data.avatars} onOpen={() => setSelected(p.id)}/>)}</section> : <section className="gallery-empty"><Camera size={42}/><h2>{en ? uiCopy.u_afad792888 : uiCopy.u_afad792888}</h2><p>{search.photo ? (en ? uiCopy.u_7afa8b84ff : uiCopy.u_7afa8b84ff) : (en ? uiCopy.u_459de828a1 : uiCopy.u_459de828a1)}</p></section>}
    {!search.photo && data.total > 24 && <nav className="flex items-center justify-center gap-4 my-8" aria-label={uiCopy.u_7bc32c167d}><Button variant="outline" size="icon" aria-label={en ? uiCopy.u_d676ae2541 : uiCopy.u_d676ae2541} disabled={page === 0} onClick={() => navigate({ search: { page: page - 1 } })}><ArrowLeft/></Button><span>{page + 1} / {Math.ceil(data.total / 24)}</span><Button variant="outline" size="icon" aria-label={en ? "Next page" : uiCopy.u_48201dec5b} disabled={(page + 1) * 24 >= data.total} onClick={() => navigate({ search: { page: page + 1 } })}><ArrowRight/></Button></nav>}
    <Dialog open={!!photo} onOpenChange={open => { if (!open) close(); }}><DialogContent className="gallery-viewer"><DialogTitle className="sr-only">{en ? uiCopy.u_9849fa74f0 : uiCopy.u_9849fa74f0}</DialogTitle><DialogDescription className="sr-only">{photo?.body || (en ? uiCopy.u_19582c0d98 : uiCopy.u_19582c0d98)}</DialogDescription>{photo && <><MomentCard key={photo.id} moment={photo} detail avatars={data.avatars}/><div className="gallery-viewer-controls"><Button variant="outline" size="icon" aria-label={en ? uiCopy.u_55321e897c : uiCopy.u_55321e897c} disabled={index <= 0} onClick={() => setSelected(data.posts[index - 1]?.id ?? null)}><ArrowLeft/></Button><span>{index + 1} / {data.posts.length}</span><Button variant="outline" size="icon" aria-label={en ? uiCopy.u_4e6d97c5e9 : uiCopy.u_4e6d97c5e9} disabled={index >= data.posts.length - 1} onClick={() => setSelected(data.posts[index + 1]?.id ?? null)}><ArrowRight/></Button>{photo.latitude !== null && photo.longitude !== null && <Button asChild variant="link"><a href={`https://www.google.com/maps/search/?api=1&query=${photo.latitude},${photo.longitude}`} target="_blank" rel="noopener noreferrer"><MapPin/>{en ? uiCopy.u_dab033186a : uiCopy.u_dab033186a}</a></Button>}</div></>}</DialogContent></Dialog>
  </div>;
}