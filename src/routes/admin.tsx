import {createFileRoute, Navigate} from "@tanstack/react-router";
import {lazy, Suspense} from "react";
import {useQuery} from "@tanstack/react-query";
import {useServerFn} from "@tanstack/react-start";
import {useMekong} from "@/components/mekong/context";
import {getOwnerAccess} from "@/lib/mekong/owner-access.functions";
import {pageHead} from "@/lib/mekong/content";
const AdminWorkspace = lazy(() => import("@/components/mekong/admin-workspace"));
export const Route = createFileRoute("/admin")({head: () => pageHead("MEKONG WORLD Founder Console", "Owner-only MEKONG WORLD management, Testnet tools and verified operational insights."), component: OwnerGate});
function OwnerGate() {
 const {user, ready} = useMekong(), get = useServerFn(getOwnerAccess);
 const q = useQuery({queryKey: ["private", "owner-console-access", user?.id], queryFn: () => get(), enabled: !!user && ready, retry: false, staleTime: 0});
 if (!ready || (user && q.isPending)) return <p className="page-width py-10" role="status">…</p>;
 if (!user || q.data !== true) return <Navigate to="/" replace/>;
 return <Suspense fallback={<p className="page-width py-10" role="status">…</p>}><AdminWorkspace/></Suspense>;
}
