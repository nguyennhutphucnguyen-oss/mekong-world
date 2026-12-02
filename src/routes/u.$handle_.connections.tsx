import { Suspense } from "react";
import { createFileRoute, ClientOnly, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { ArrowLeft } from "lucide-react";
import { getPublicProfile } from "@/lib/mekong/public-profile.functions";
import { pageHead } from "@/lib/mekong/content";
import { ConnectionsList } from "@/components/mekong/connections-list";
import { useMekong } from "@/components/mekong/context";
import { Button } from "@/components/ui/button";
import { RouteError } from "@/components/route-error";
const profileQuery = (handle: string) => queryOptions({ queryKey: ["public-profile", handle.toLowerCase()], queryFn: () => getPublicProfile({ data: { handle } }), staleTime: 30000 });
export const Route = createFileRoute("/u/$handle_/connections")({
  validateSearch: z.object({ tab: z.enum(["followers", "following"]).default("followers") }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(profileQuery(params.handle)),
  head: ({ params }) => pageHead(`Theo dõi @${params.handle} · MEKONG WORLD`, `Người theo dõi và đang theo dõi của @${params.handle} trên MEKONG WORLD.`),
  component: Connections,
  errorComponent: RouteError,
  notFoundComponent: () => <div className="page-width py-12">Không tìm thấy hồ sơ.</div>,
});
function LoadingList() { return <div role="status" aria-label="Đang tải" className="space-y-3 py-4">{[0,1,2,3].map(n => <div key={n} className="h-16 animate-pulse rounded bg-muted motion-reduce:animate-none"/>)}</div>; }
function Connections() {
  const { handle } = Route.useParams(), { tab } = Route.useSearch(), navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(profileQuery(handle));
  const { user, language } = useMekong(), en = language === "en";
  const own = data.state === "ok" && user?.id === data.profile.id;
  return <section className="mx-auto w-full max-w-xl px-3 pb-6">
    <header className="flex min-h-16 items-center gap-3 border-b border-border">
      <Button asChild variant="ghost" size="icon" className="min-h-11 min-w-11" aria-label={en ? "Back to profile" : "Quay lại hồ sơ"}>{own ? <Link to="/profile"><ArrowLeft size={20}/></Link> : <Link to="/u/$handle" params={{ handle }}><ArrowLeft size={20}/></Link>}</Button>
      <div className="min-w-0"><h1 className="truncate text-lg font-semibold">{data.state === "ok" ? data.profile.username : `@${handle}`}</h1><p className="truncate text-sm text-muted-foreground">@{handle}</p></div>
    </header>
    <div role="tablist" aria-label={en ? "Follow lists" : "Danh sách theo dõi"} className="grid grid-cols-2 border-b border-border py-2 gap-2">
      {(["followers", "following"] as const).map(key => <Button key={key} role="tab" aria-selected={tab === key} variant={tab === key ? "default" : "ghost"} className="min-h-11" onClick={() => void navigate({ search: { tab: key }, replace: true })}>{key === "followers" ? (en ? "Followers" : "Người theo dõi") : (en ? "Following" : "Đang theo dõi")}{data.state === "ok" && <span className="text-xs">{data.stats[key]}</span>}</Button>)}
    </div>
    {data.state === "ok" ? <ClientOnly fallback={<LoadingList/>}><Suspense fallback={<LoadingList/>}><ConnectionsList key={`${data.profile.id}:${tab}:${user?.id ?? "guest"}`} userId={data.profile.id} tab={tab}/></Suspense></ClientOnly> : <p className="py-10 text-center">{en ? "Profile unavailable." : "Không tìm thấy hồ sơ."}</p>}
  </section>;
}
