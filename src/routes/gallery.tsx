import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { Camera, ArrowLeft, ArrowRight, MapPin, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { MomentCard } from "@/components/mekong/moment-card";
import { useMekong } from "@/components/mekong/context";
import { getGallery } from "@/lib/mekong/gallery.functions";
import { pageHead } from "@/lib/mekong/content";
const query = (page: number, photo?: string, mystery = false) => queryOptions({ queryKey: ["gallery", page, photo ?? "", mystery], queryFn: () => getGallery({ data: { page, ...(photo ? { photo } : {}), mystery } }), staleTime: 30000, refetchInterval: 240000 });
export const Route = createFileRoute("/gallery")({
  validateSearch: z.object({ photo: z.uuid().optional(), page: z.number().int().min(0).catch(0).optional(), mystery: z.boolean().optional() }),
  head: () => pageHead("Mekong Beauty", "A unified photo gallery celebrating authentic Mekong Delta landscapes, culture, people and local life, with credited photographers."),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(query(deps.page ?? 0, deps.photo, deps.mystery)),
  component: Gallery,
});
function Gallery() {
  const { language } = useMekong(), en = language === "en"; const search = Route.useSearch(), navigate = Route.useNavigate(); const page = search.page ?? 0;
  const { data } = useSuspenseQuery(query(page, search.photo, search.mystery));
  const [selected, setSelected] = useState<string | null>(search.photo ?? null);
  const index = data.posts.findIndex(p => p.id === selected), photo = data.posts[index];
  const close = () => { setSelected(null); if (search.photo) navigate({ search: {} }); };
  return <div className="page-width gallery-page fade-in"><header className="gallery-heading"><div><p className="section-eyebrow">MEKONG WORLD</p><h1>{en ? "Mekong Beauty" : "Vẻ đẹp Mekong"}</h1><p>{en ? "Landscapes. Culture. People. From Mekong to the World." : "Cảnh sắc. Văn hóa. Con người. Từ Mekong ra thế giới."}</p></div><Button asChild><Link to="/gallery/upload"><Camera/>{en ? "Share a photo" : "Chia sẻ ảnh"}</Link></Button></header>
    <nav className="beauty-view-tabs" aria-label="Beauty views"><Button asChild variant={search.mystery?"ghost":"secondary"}><Link to="/gallery" search={{}}>{en ? "All photos" : "Tất cả ảnh"}</Link></Button><Button asChild variant={search.mystery?"secondary":"ghost"}><Link to="/gallery" search={{mystery:true}}><Sparkles/>Mekong Mystery</Link></Button><Button asChild variant="ghost"><Link to="/world">World Forum<ArrowRight/></Link></Button></nav>
    {search.photo && <Button asChild variant="link" className="mb-5"><Link to="/gallery" search={{}}>{en ? "← All photos" : "← Tất cả ảnh"}</Link></Button>}
    {data.posts.length ? <section className="gallery-masonry" aria-label={en ? "Mekong photo gallery" : "Thư viện ảnh Mekong"}>{data.posts.map(p => <MomentCard key={p.id} moment={p} photoTile avatars={data.avatars} onOpen={() => setSelected(p.id)}/>)}</section> : <section className="gallery-empty"><Camera size={42}/><h2>{en ? "The Mekong, through your eyes." : "Mekong qua góc nhìn của bạn."}</h2><p>{search.photo ? (en ? "This photo is not available publicly." : "Ảnh này chưa được công khai.") : (en ? "No published photos yet." : "Chưa có ảnh được đăng.")}</p></section>}
    {!search.photo && data.total > 24 && <nav className="flex items-center justify-center gap-4 my-8" aria-label="Gallery pages"><Button variant="outline" size="icon" aria-label={en ? "Previous page" : "Trang trước"} disabled={page === 0} onClick={() => navigate({ search: { page: page - 1, mystery:search.mystery } })}><ArrowLeft/></Button><span>{page + 1} / {Math.ceil(data.total / 24)}</span><Button variant="outline" size="icon" aria-label={en ? "Next page" : "Trang sau"} disabled={(page + 1) * 24 >= data.total} onClick={() => navigate({ search: { page: page + 1, mystery:search.mystery } })}><ArrowRight/></Button></nav>}
    <Dialog open={!!photo} onOpenChange={open => { if (!open) close(); }}><DialogContent className="gallery-viewer"><DialogTitle className="sr-only">{en ? "Mekong photo" : "Ảnh Mekong"}</DialogTitle><DialogDescription className="sr-only">{photo?.body || (en ? "Mekong Delta" : "Đồng bằng sông Cửu Long")}</DialogDescription>{photo && <><MomentCard key={photo.id} moment={photo} avatars={data.avatars}/><div className="gallery-viewer-controls"><Button variant="outline" size="icon" aria-label={en ? "Previous photo" : "Ảnh trước"} disabled={index <= 0} onClick={() => setSelected(data.posts[index - 1]?.id ?? null)}><ArrowLeft/></Button><span>{index + 1} / {data.posts.length}</span><Button variant="outline" size="icon" aria-label={en ? "Next photo" : "Ảnh sau"} disabled={index >= data.posts.length - 1} onClick={() => setSelected(data.posts[index + 1]?.id ?? null)}><ArrowRight/></Button>{photo.latitude !== null && photo.longitude !== null && <Button asChild variant="link"><a href={`https://www.google.com/maps/search/?api=1&query=${photo.latitude},${photo.longitude}`} target="_blank" rel="noopener noreferrer"><MapPin/>{en ? "View locality" : "Xem địa phương"}</a></Button>}</div></>}</DialogContent></Dialog>
  </div>;
}