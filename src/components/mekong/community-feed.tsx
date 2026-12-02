import { useEffect, useRef } from "react";
import { sc } from "@/lib/mekong/share-copy";
import { Link } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Smile, Link2, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCommunityFeed, getMemberShares } from "@/lib/mekong/share.functions";
import { MomentCard } from "./moment-card";
import { Avatar } from "./avatar";
import { useProfileExtras } from "./use-profile-extras";
import { useMekong } from "./context";

/** Compact entry into the single share composer. */
export function HomeComposerBar() {
  const { language } = useMekong(), en = language === "en", extras = useProfileExtras();
  return <div className="home-composer-bar">
    <Avatar name="" url={extras.data?.avatarUrl} />
    <Link to="/create" search={{ kind: "share" }} className="home-composer-input">{sc(en, "s_ddea25c8")}</Link>
    <Link to="/create" search={{ kind: "share", focus: "image" }} aria-label={sc(en, "s_c03d53b7")}><ImagePlus size={20} /></Link>
    <Link to="/create" search={{ kind: "share", focus: "feeling" }} aria-label={sc(en, "s_76fbabb8")}><Smile size={20} /></Link>
    <Link to="/create" search={{ kind: "share", focus: "link" }} aria-label={sc(en, "s_97e7c9a7")}><Link2 size={20} /></Link>
  </div>;
}
function useMore(fetchNext: () => void, enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = ref.current; if (!el || !enabled) return; const o = new IntersectionObserver(e => { if (e[0]?.isIntersecting) fetchNext(); }, { rootMargin: "400px" }); o.observe(el); return () => o.disconnect(); }, [fetchNext, enabled]);
  return ref;
}
export function CommunityFeed({ mode, onMode }: { mode: "for_you" | "following"; onMode: (m: "for_you" | "following") => void }) {
  const { language, user } = useMekong(), en = language === "en";
  const get = useServerFn(getCommunityFeed);
  const q = useInfiniteQuery({ queryKey: ["community-feed", mode, user?.id], initialPageParam: 0, queryFn: ({ pageParam }) => get({ data: { mode, page: pageParam } }), getNextPageParam: (last, all) => last.more ? all.length : undefined, enabled: mode === "for_you" || !!user });
  const sentinel = useMore(() => { if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); }, !!q.hasNextPage);
  const posts = q.data?.pages.flatMap(p => p.posts.map(post => ({ post, avatars: p.avatars }))) ?? [];
  return <section className="community-connect" aria-labelledby="community-connect-title">
    <h2 id="community-connect-title" className="section-title">{sc(en, "s_7d61983c")}</h2>
    <div className="community-filters" role="tablist">{([["for_you", sc(en, "s_004f4c09")], ["following", sc(en, "s_6f796b0e")]] as const).map(([id, l]) => <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => onMode(id)}>{l}</button>)}</div>
    {mode === "following" && !user ? <p className="muted-note">{sc(en, "s_9d84d790")}</p>
      : q.isPending ? <p role="status" className="muted-note">{sc(en, "s_5f02f05c")}</p>
      : q.isError ? <div role="alert" className="grid gap-2"><p>{sc(en, "s_725eaea9")}</p><Button variant="outline" onClick={() => void q.refetch()}>{sc(en, "s_6327b4e5")}</Button></div>
      : posts.length === 0 ? <div className="pf-empty"><span><MessageSquareText /></span><p>{mode === "following" ? (sc(en, "s_2fc0409d")) : (sc(en, "s_4238bc1c"))}</p></div>
      : <div className="community-list">{posts.map(({ post, avatars }) => <MomentCard key={post.id} moment={post} avatars={avatars} />)}</div>}
    <div ref={sentinel} aria-hidden="true" />{q.isFetchingNextPage && <p role="status" className="muted-note">{sc(en, "s_348d6996")}</p>}
  </section>;
}
/** Profile › Chia sẻ: pinned first, privacy filtered by the viewer's session. */
export function MemberShares({ userId, own }: { userId: string; own: boolean }) {
  const { language, user } = useMekong(), en = language === "en";
  const get = useServerFn(getMemberShares);
  const q = useInfiniteQuery({ queryKey: ["member-shares", userId, user?.id], initialPageParam: 0, queryFn: ({ pageParam }) => get({ data: { user: userId, page: pageParam } }), getNextPageParam: (last, all) => last.more ? all.length : undefined });
  const sentinel = useMore(() => { if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); }, !!q.hasNextPage);
  const pinned = q.data?.pages[0]?.pinned ?? [];
  const posts = q.data?.pages.flatMap(p => p.posts.map(post => ({ post, avatars: p.avatars }))) ?? [];
  if (q.isPending) return <p role="status" className="muted-note py-6">{sc(en, "s_5f02f05c")}</p>;
  return <div className="pf-list">
    {own && <HomeComposerBar />}
    {posts.length === 0 ? <div className="pf-empty"><span><MessageSquareText /></span><p>{own ? (sc(en, "s_532eaecd")) : (sc(en, "s_fe96d5ee"))}</p></div>
      : posts.map(({ post, avatars }) => <MomentCard key={post.id} moment={post} avatars={avatars} pinned={pinned.includes(post.id)} pinCount={pinned.length} />)}
    <div ref={sentinel} aria-hidden="true" />
  </div>;
}
