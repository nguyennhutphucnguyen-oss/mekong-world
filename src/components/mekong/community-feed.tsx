import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { ShareComposer } from "./share-composer";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { sc } from "@/lib/mekong/share-copy";
import { Link } from "@tanstack/react-router";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, ArrowUp, ImagePlus, Smile, Link2, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCommunityFeed, getCommunityFeedUpdates, getMemberShares } from "@/lib/mekong/share.functions";
import { HOME_POST_PUBLISHED, HOME_NEWS_PREVIEW_SIZE, NEWS_PAGE_SIZE, NEWS_POLL_MS, uniqueNews } from "@/lib/mekong/home-news";
import { MomentCard } from "./moment-card";
import { Avatar } from "./avatar";
import { useProfileExtras } from "./use-profile-extras";
import { useMekong } from "./context";
type Mode = "latest" | "following";
type FeedRow = { post: Awaited<ReturnType<typeof getCommunityFeed>>["posts"][number]; avatars: Record<string, string> };
export function HomeComposerBar() {
  const { language, user, t } = useMekong(), en = language === "en", extras = useProfileExtras();
  const [expanded, setExpanded] = useState(false), [discard, setDiscard] = useState(false), [focus, setFocus] = useState<"image" | "feeling" | "link" | undefined>();
  const root = useRef<HTMLDivElement>(null), textarea = useRef<HTMLTextAreaElement>(null), dirty = useRef(false);
  const setDirty = useCallback((value: boolean) => { dirty.current = value; }, []);
  const close = useCallback(() => { setExpanded(false); setFocus(undefined); dirty.current = false; }, []);
  const requestClose = useCallback(() => { if (dirty.current || textarea.current?.value.trim()) setDiscard(true); else close(); }, [close]);
  function expand(tool?: "image" | "feeling" | "link") {
    if (!user) { toast(t.authNeeded); return; }
    flushSync(() => { setFocus(tool); setExpanded(true); });
    textarea.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!expanded) return;
    const outside = (e: PointerEvent) => { const target = e.target; if (!(target instanceof Element) || root.current?.contains(target) || target.closest('[role="dialog"],[role="alertdialog"],[role="menu"],[data-radix-popper-content-wrapper]')) return; requestClose(); };
    document.addEventListener("pointerdown", outside); return () => document.removeEventListener("pointerdown", outside);
  }, [expanded, requestClose]);
  return <><div ref={root} className={`home-composer-slot${expanded ? " is-expanded" : ""}`}>{expanded ? <ShareComposer inline textareaRef={textarea} focus={focus} onCancel={requestClose} onDirtyChange={setDirty} onPosted={close}/> : <div className="home-composer-bar"><Avatar name="" url={extras.data?.avatarUrl}/><Button variant="ghost" className="home-composer-input" onClick={() => expand()}>{sc(en, "s_ddea25c8")}</Button><Button variant="ghost" size="icon" aria-label={sc(en, "s_c03d53b7")} onClick={() => expand("image")}><ImagePlus size={20}/></Button><Button variant="ghost" size="icon" aria-label={sc(en, "s_76fbabb8")} onClick={() => expand("feeling")}><Smile size={20}/></Button><Button variant="ghost" size="icon" aria-label={sc(en, "s_97e7c9a7")} onClick={() => expand("link")}><Link2 size={20}/></Button></div>}</div><AlertDialog open={discard} onOpenChange={setDiscard}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{en ? "Discard post?" : "Bỏ bài viết?"}</AlertDialogTitle><AlertDialogDescription>{en ? "Your unsaved text and attachments will be removed." : "Nội dung và tệp chưa đăng sẽ bị xoá."}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>{en ? "Keep draft" : "Giữ bài viết"}</AlertDialogCancel><AlertDialogAction onClick={close}>{en ? "Discard" : "Bỏ bài viết"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></>;
}
function useMore(fetchNext: () => void, enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = ref.current; if (!el || !enabled) return; const observer = new IntersectionObserver(entries => { if (entries[0]?.isIntersecting) fetchNext(); }, { rootMargin: "400px" }); observer.observe(el); return () => observer.disconnect(); }, [fetchNext, enabled]); return ref;
}
function useNewsUpdates(mode: Mode, scope: string, snapshot: string | null, load: () => Promise<unknown>) {
  const { user } = useMekong(), get = useServerFn(getCommunityFeedUpdates), latest = useRef(load); latest.current = load;
  const q = useQuery({ queryKey: ["community-feed-updates", scope, snapshot], queryFn: () => snapshot ? get({ data: { mode, since: snapshot } }) : 0, enabled: !!snapshot && (mode === "latest" || !!user), refetchInterval: NEWS_POLL_MS, refetchIntervalInBackground: false, refetchOnWindowFocus: false, retry: false });
  useEffect(() => { const own = () => { void latest.current(); }; window.addEventListener(HOME_POST_PUBLISHED, own); return () => window.removeEventListener(HOME_POST_PUBLISHED, own); }, [scope]); return q.data ?? 0;
}
function FeedSkeleton({ en }: { en: boolean }) { return <div className="community-feed-loading" role="status" aria-label={sc(en, "s_5f02f05c")}>{[0, 1].map(i => <div key={i} className="community-feed-skeleton"><div/><div/><div/></div>)}</div>; }
function NewsFeedView({ top, mode, onMode, posts, loading, error, pending, count, onNew, retry, children }: { top: RefObject<HTMLElement | null>; mode: Mode; onMode: (mode: Mode) => void; posts: FeedRow[]; loading: boolean; error: boolean; pending: boolean; count: number; onNew: () => void; retry: () => void; children?: ReactNode }) {
  const { language, user } = useMekong(), en = language === "en";
  return <section ref={top} className="home-news-feed" aria-labelledby="news-feed-title"><h2 id="news-feed-title" className="section-title">{sc(en, "news_feed")}</h2><div className="community-filters" role="tablist" aria-label={sc(en, "news_feed")}>{([["latest", sc(en, "for_you")], ["following", sc(en, "s_6f796b0e")]] as const).map(([id, label]) => <Button key={id} type="button" role="tab" aria-selected={mode === id} variant={mode === id ? "default" : "outline"} onClick={() => onMode(id)}>{label}</Button>)}</div>{count > 0 && <Button className="community-new-posts" size="sm" onClick={onNew} disabled={pending}><ArrowUp size={14}/>{sc(en, "new_posts").replace("{0}", String(count))}</Button>}
    {mode === "following" && !user ? <p className="muted-note">{sc(en, "s_9d84d790")}</p> : loading ? <FeedSkeleton en={en}/> : error ? <div role="alert"><p>{sc(en, "s_725eaea9")}</p><Button variant="outline" onClick={retry}>{sc(en, "s_6327b4e5")}</Button></div> : !posts.length ? <div className="pf-empty"><span><MessageSquareText/></span><p>{sc(en, mode === "following" ? "s_2fc0409d" : "s_4238bc1c")}</p></div> : <div className="community-list">{posts.map(row => <MomentCard key={row.post.id} moment={row.post} avatars={row.avatars}/>)}</div>}{children}</section>;
}
/** Full shared feed: infinite history lives only on /community. */
export function CommunityFeed({ mode, onMode }: { mode: Mode; onMode: (mode: Mode) => void }) {
  const { user, language } = useMekong(), get = useServerFn(getCommunityFeed), client = useQueryClient(), scope = `full:${mode}:${user?.id ?? "guest"}`, top = useRef<HTMLElement>(null);
  const frozen = useRef<{ scope: string; snapshot: string | null }>({ scope, snapshot: null }); if (frozen.current.scope !== scope) frozen.current = { scope, snapshot: null };
  const key = ["community-feed", "full", mode, user?.id] as const;
  const q = useInfiniteQuery({ queryKey: key, initialPageParam: { page: 0, before: null as string | null }, queryFn: ({ pageParam }) => get({ data: { mode, page: pageParam.page, before: pageParam.before ?? frozen.current.snapshot, limit: NEWS_PAGE_SIZE } }), getNextPageParam: (last, pages) => last.more ? { page: pages.length, before: pages[0]?.snapshot ?? last.snapshot } : undefined, enabled: mode === "latest" || !!user, staleTime: Infinity, refetchOnWindowFocus: false });
  const snapshot = q.data?.pages[0]?.snapshot ?? null; useEffect(() => { if (snapshot) frozen.current.snapshot = snapshot; }, [snapshot]);
  async function loadNew(scroll = false) { frozen.current.snapshot = null; client.setQueryData<typeof q.data>(key, old => old ? { pages: old.pages.slice(0, 1), pageParams: old.pageParams.slice(0, 1) } : old); await q.refetch(); if (scroll) top.current?.scrollIntoView({ block: "start", behavior: "smooth" }); }
  const count = useNewsUpdates(mode, scope, snapshot, () => loadNew());
  const sentinel = useMore(() => { if (!q.isFetchingNextPage) void q.fetchNextPage(); }, !!q.hasNextPage);
  const rows = uniqueNews(q.data?.pages.flatMap(p => p.posts.map(post => ({ post, avatars: p.avatars }))) ?? []);
  return <NewsFeedView top={top} mode={mode} onMode={onMode} posts={rows} loading={q.isPending} error={q.isError} pending={q.isFetching} count={count} onNew={() => void loadNew(true)} retry={() => void q.refetch()}><div ref={sentinel} aria-hidden="true"/>{q.isFetchingNextPage && <FeedSkeleton en={language === "en"}/>}</NewsFeedView>;
}
/** Six-item Home preview: no infinite query, observer or inline section insertion. */
export function HomeFeed({ mode, onMode }: { mode: Mode; onMode: (mode: Mode) => void }) {
  const { user, language } = useMekong(), get = useServerFn(getCommunityFeed), scope = `preview:${mode}:${user?.id ?? "guest"}`, top = useRef<HTMLElement>(null);
  const frozen = useRef<{ scope: string; snapshot: string | null }>({ scope, snapshot: null }); if (frozen.current.scope !== scope) frozen.current = { scope, snapshot: null };
  const q = useQuery({ queryKey: ["community-feed", "preview", mode, user?.id], queryFn: () => get({ data: { mode, page: 0, before: frozen.current.snapshot, limit: HOME_NEWS_PREVIEW_SIZE } }), enabled: mode === "latest" || !!user, staleTime: Infinity, refetchOnWindowFocus: false });
  const snapshot = q.data?.snapshot ?? null; useEffect(() => { if (snapshot) frozen.current.snapshot = snapshot; }, [snapshot]);
  async function loadNew(scroll = false) { frozen.current.snapshot = null; await q.refetch(); if (scroll) top.current?.scrollIntoView({ block: "start", behavior: "smooth" }); }
  const count = useNewsUpdates(mode, scope, snapshot, () => loadNew()), rows = (q.data?.posts ?? []).slice(0, HOME_NEWS_PREVIEW_SIZE).map(post => ({ post, avatars: q.data?.avatars ?? {} }));
  return <NewsFeedView top={top} mode={mode} onMode={onMode} posts={rows} loading={q.isPending} error={q.isError} pending={q.isFetching} count={count} onNew={() => void loadNew(true)} retry={() => void q.refetch()}><Button asChild variant="outline" className="full-feed-link"><Link to="/community" search={{ feed: mode }}>{language === "vi" ? "Xem thêm bài viết" : "More posts"}<ArrowRight size={16}/></Link></Button></NewsFeedView>;
}
export function MemberShares({ userId, own }: { userId: string; own: boolean }) {
  const { language, user } = useMekong(), en = language === "en", get = useServerFn(getMemberShares);
  const q = useInfiniteQuery({ queryKey: ["member-shares", userId, user?.id], initialPageParam: 0, queryFn: ({ pageParam }) => get({ data: { user: userId, page: pageParam } }), getNextPageParam: (last, pages) => last.more ? pages.length : undefined });
  const sentinel = useMore(() => { if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); }, !!q.hasNextPage), pinned = q.data?.pages[0]?.pinned ?? [], posts = q.data?.pages.flatMap(p => p.posts.map(post => ({ post, avatars: p.avatars }))) ?? [];
  if (q.isPending) return <p className="muted-note py-6">{sc(en, "s_5f02f05c")}</p>;
  return <div className="pf-list">{own && <HomeComposerBar/>}{!posts.length ? <div className="pf-empty"><span><MessageSquareText/></span><p>{sc(en, own ? "s_532eaecd" : "s_fe96d5ee")}</p></div> : posts.map(row => <MomentCard key={row.post.id} moment={row.post} avatars={row.avatars} pinned={pinned.includes(row.post.id)} pinCount={pinned.length}/>)}<div ref={sentinel} aria-hidden="true"/></div>;
}
