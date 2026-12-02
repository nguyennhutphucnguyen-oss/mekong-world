import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { UserCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { getConnections } from "@/lib/mekong/connections.functions";
import { toggleFollow } from "@/lib/mekong/data.functions";
import type { getProfileExtras } from "@/lib/mekong/data.functions";
import { CONNECTION_PAGE_SIZE, nextFollowCount } from "@/lib/mekong/connections";
import type { getPublicProfile } from "@/lib/mekong/public-profile.functions";
import { useMekong } from "./context";
import { Avatar } from "./avatar";
import { Button } from "@/components/ui/button";

export function ConnectionsList({ userId, tab }: { userId: string; tab: "followers" | "following" }) {
  const { user, language } = useMekong(), en = language === "en", client = useQueryClient();
  const read = useServerFn(getConnections), follow = useServerFn(toggleFollow);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const list = useSuspenseInfiniteQuery({
    queryKey: ["connections", userId, tab, user?.id ?? null],
    queryFn: ({ pageParam }) => read({ data: { userId, tab, offset: pageParam } }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => last.hasMore ? pages.length * CONNECTION_PAGE_SIZE : undefined,
    staleTime: 15000,
  });
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = sentinel.current;
    if (!node || !list.hasNextPage || list.isFetchingNextPage || list.isFetchNextPageError) return;
    const observer = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) void list.fetchNextPage(); }, { rootMargin: "150px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [list.hasNextPage, list.isFetchingNextPage, list.isFetchNextPageError, list.fetchNextPage]);
  const mutation = useMutation({
    mutationFn: ({ id, following }: { id: string; following: boolean }) => follow({ data: { user_id: id, following } }),
    onMutate: async ({ id, following }) => {
      const extrasKey = ["private", user?.id, "extras"];
      await Promise.all([client.cancelQueries({ queryKey: ["public-profile"] }), client.cancelQueries({ queryKey: extrasKey })]);
      const profiles = client.getQueriesData({ queryKey: ["public-profile"] });
      const extras = client.getQueryData<Awaited<ReturnType<typeof getProfileExtras>>>(extrasKey);
      const person = list.data.pages.flatMap(page => page.people).find(p => p.id === id);
      client.setQueryData<Awaited<ReturnType<typeof getProfileExtras>>>(extrasKey, old => old ? { ...old, followingCount: nextFollowCount(old.followingCount, following), following: following ? old.following.filter(p => p.id !== id) : person && !old.following.some(p => p.id === id) ? [...old.following, { id: person.id, username: person.username, handle: person.handle }] : old.following } : old);
      client.setQueriesData<Awaited<ReturnType<typeof getPublicProfile>>>({ queryKey: ["public-profile"] }, old => {
        if (old?.state !== "ok") return old;
        return { ...old, stats: { ...old.stats, followers: old.profile.id === id ? nextFollowCount(old.stats.followers, following) : old.stats.followers, following: old.profile.id === user?.id ? nextFollowCount(old.stats.following, following) : old.stats.following } };
      });
      setOverrides(old => ({ ...old, [id]: !following }));
      return { profiles, extrasKey, extras };
    },
    onError: (_error, { id, following }, context) => { for (const [key, value] of context?.profiles ?? []) client.setQueryData(key, value); if (context?.extras) client.setQueryData(context.extrasKey, context.extras); setOverrides(old => ({ ...old, [id]: following })); toast.error(en ? "Could not update follow. Please retry." : "Chưa cập nhật được theo dõi. Vui lòng thử lại."); },
    onSuccess: async () => {
      await Promise.all([client.invalidateQueries({ queryKey: ["connections"] }), client.invalidateQueries({ queryKey: ["private"] }), client.invalidateQueries({ queryKey: ["public-profile"] })]);
      setOverrides({});
    },
  });
  const first = list.data.pages[0];
  if (first?.state !== "ok") return <p role="status" className="py-10 text-center text-muted-foreground">{first?.state === "private" ? (en ? "This follow list is private." : "Danh sách theo dõi đã được ẩn.") : (en ? "Profile unavailable." : "Không tìm thấy hồ sơ.")}</p>;
  const people = [...new Map(list.data.pages.flatMap(p => p.people).map(p => [p.id, p])).values()];
  return <div>
    {!people.length && <p className="py-12 text-center text-muted-foreground">{tab === "followers" ? (en ? "No followers yet" : "Chưa có người theo dõi") : (en ? "Not following anyone yet" : "Chưa theo dõi ai")}</p>}
    {people.map(person => {
      const following = overrides[person.id] ?? person.following;
      return <div key={person.id} className="flex min-h-20 items-center gap-3 border-b border-border py-3">
        <Link to="/u/$handle" params={{ handle: person.handle }} className="flex min-w-0 flex-1 items-center gap-3" aria-label={`${person.username} @${person.handle}`}>
          <Avatar name={person.username} url={person.avatarUrl}/>
          <span className="min-w-0"><strong className="block truncate text-sm font-semibold">{person.username}</strong><span className="block truncate text-sm text-muted-foreground">@{person.handle}</span></span>
        </Link>
        {user?.id !== person.id && (user ? <Button size="sm" variant={following ? "outline" : "default"} className="min-h-11 shrink-0 gap-1 px-2" disabled={mutation.isPending} onClick={() => mutation.mutate({ id: person.id, following })}>{following ? <UserCheck size={16}/> : <UserPlus size={16}/>}<span className="text-xs">{following ? (en ? "Following" : "Đang theo dõi") : (en ? "Follow" : "Theo dõi")}</span></Button> : <Button asChild size="sm" className="min-h-11 shrink-0"><Link to="/auth">{en ? "Follow" : "Theo dõi"}</Link></Button>)}
      </div>;
    })}
    <div ref={sentinel} className="min-h-12 text-center py-3" role="status">{list.isFetchingNextPage && (en ? "Loading…" : "Đang tải…")}{list.isFetchNextPageError && <Button variant="outline" onClick={() => void list.fetchNextPage()}>{en ? "Retry" : "Thử lại"}</Button>}</div>
  </div>;
}
