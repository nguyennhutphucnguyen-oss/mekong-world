import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import coverCatalog from "../../public/covers/covers.json";
import { pageHead } from "@/lib/mekong/content";
import { coverLabel, loadOfficialPlaces } from "@/lib/mekong/global-covers";
import { CountryFlag } from "@/components/mekong/country-flag";
import { useMekong } from "@/components/mekong/context";

const creditsQuery = queryOptions({ queryKey: ["photo-cover-credits"], queryFn: async () => coverCatalog, staleTime: Infinity });
export const Route = createFileRoute("/photo-credits")({
  head: () => pageHead("Photo credits", "Authors, original sources and licences for MEKONG WORLD country covers and official place photographs."),
  loader: ({ context }) => context.queryClient.ensureQueryData(creditsQuery),
  component: PhotoCredits,
});
function PhotoCredits() {
  const { language } = useMekong(), en = language === "en", { data: covers } = useSuspenseQuery(creditsQuery);
  const hydrated = useHydrated();
  const places = useQuery({ queryKey: ["official-place-manifest"], queryFn: loadOfficialPlaces, enabled: hydrated, staleTime: Infinity });
  const photos = [...covers, ...(places.data ?? [])];
  return <div className="page-width photo-credits-page"><header className="page-heading"><h1>{en ? "Photo credits" : "Nguồn ảnh"}</h1></header>
    <ul className="photo-credits-list">{photos.map(cover => <li key={cover.file}>
      <img src={cover.file} alt="" width={72} height={48} loading="lazy"/>
      <div className="min-w-0"><h2><CountryFlag code={cover.code} language={language} size="sm"/>{en ? cover.country_en : cover.country_vi}</h2><p>{coverLabel(cover, language)}</p>
        <p>© {cover.author || (en ? "Author not supplied" : "Chưa có tên tác giả")} · {cover.license}</p>
        <div className="photo-credits-links"><a href={cover.source} target="_blank" rel="noopener noreferrer">{en ? "Original source" : "Nguồn gốc"}<ExternalLink size={12}/></a>{cover.license_url && <a href={cover.license_url} target="_blank" rel="noopener noreferrer">{en ? "License" : "Giấy phép"}<ExternalLink size={12}/></a>}</div>
      </div>
    </li>)}</ul>
  </div>;
}