import { flushSync } from "react-dom";
import { InlinePostEditor } from "./inline-post-editor";
import { MoreHorizontal,Pencil } from "lucide-react";
import { DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { loadOfficialPlaces } from "@/lib/mekong/global-covers";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { PhotoLightbox } from "./photo-lightbox";
import { MemberPhotoActions } from "./member-photo-lightbox";
import { getCountryGallery } from "@/lib/mekong/country-gallery.functions";
import { readAttachments } from "@/lib/mekong/feedback-validation";
import { postLocation } from "@/lib/mekong/post-location";
import { readProvenance } from "@/lib/mekong/gallery-validation";
import { countryName } from "@/lib/mekong/countries";
import { supabase } from "@/integrations/supabase/client";
import type { Moment } from "@/lib/mekong/queries";
import { useGlobalCover } from "./global-cover";
import { MomentMedia } from "./media";
import { MemberIdentity } from "./identity-badge";
import { useMekong } from "./context";

type Photo = { key: string; url: string | null; post: Moment | null; index: number; place: string; author: string; license: string; source: string; time: string };
export function CountryPhotoGallery({ country }: { country: string }) {
  const { user, language } = useMekong(), en = language === "en", get = useServerFn(getCountryGallery);
  const local = useGlobalCover(country);
  const officialPlaces = useQuery({ queryKey: ["official-place-manifest"], queryFn: loadOfficialPlaces, staleTime: Infinity });
  const query = useInfiniteQuery({ queryKey: ["country-photo-gallery", country, user?.id], initialPageParam: 0, queryFn: ({ pageParam }) => get({ data: { country, page: pageParam } }), getNextPageParam: (page, pages) => page.more ? pages.length : undefined });
  const [selected, setSelected] = useState<string | null>(null),[editing,setEditing]=useState<Moment|null>(null),[savedPost,setSavedPost]=useState<Moment|null>(null),editor=useRef<HTMLTextAreaElement>(null), end = useRef<HTMLDivElement>(null);
  const pages = query.data?.pages ?? [];
  const photos: Photo[] = [];
  if (local.cover) photos.push({ key: `cover:${country}`, url: local.cover.file, post: null, index: 0, place: en ? local.cover.landmark_en || local.cover.place_en : local.cover.landmark_vi || local.cover.place_en, author: local.cover.author, license: local.cover.license, source: local.cover.source, time: "" });
  for (const photo of officialPlaces.data ?? []) if (photo.code === country) photos.push({ key: `repo:${photo.file}`, url: photo.file, post: null, index: 0, place: en ? photo.place_en : photo.place_vi || photo.place_en, author: photo.author, license: photo.license, source: photo.source, time: "" });
  for (const page of pages) {
    for (const row of page.official) photos.push({ key: row.id, url: supabase.storage.from("official-photos").getPublicUrl(row.image_path).data.publicUrl, post: null, index: 0, place: en ? row.place_en : row.place_vi || row.place_en, author: row.author, license: row.license, source: row.source, time: row.created_at });
    for (const original of page.posts) {const post=savedPost?.id===original.id&&savedPost.revision>=original.revision?savedPost:original;
      const media = readAttachments(post.attachments),provenance=readProvenance(post.photo_provenance),declared=postLocation(post,language,provenance?.locality,provenance?.province);
      const list = media.length ? media.map((item, index) => ({ type: item.type, index })) : post.media_type === "image" ? [{ type: "image", index: 0 }] : [];
      for (const item of list) if (item.type === "image") photos.push({ key: `${post.id}:${item.index}`, url: null, post, index: item.index, place: declared?.label || post.business_name || countryName(country, language), author: post.profiles?.username ?? "", license: "", source: "", time: post.created_at });
    }
  }
  const unique = [...new Map(photos.map(photo => [photo.key, photo])).values()];
  // Real activity leads established galleries; official images remain first when no community exists.
  const hasMembers = unique.some(photo => photo.post);
  if (hasMembers) unique.sort((a, b) => b.time.localeCompare(a.time));
  useEffect(() => { const target = end.current; if (!target || !query.hasNextPage) return; const observer = new IntersectionObserver(entries => { if (entries[0]?.isIntersecting && !query.isFetchingNextPage) void query.fetchNextPage(); }, { rootMargin: "300px" }); observer.observe(target); return () => observer.disconnect(); }, [query.hasNextPage, query.isFetchingNextPage, query.fetchNextPage]);
  const index = unique.findIndex(photo => photo.key === selected);
  return <section className="country-photo-section"><h2>{en ? `Stories from ${countryName(country, language)}` : `Thế giới câu chuyện ${countryName(country, language)}`}</h2>
    <div className="country-photo-grid">{unique.map(item => <Button key={item.key} type="button" variant="ghost" className="country-photo-tile" aria-label={`${item.place} · ${item.post ? item.author : en ? "Official" : "Chính thức"}`} onClick={() => setSelected(item.key)}>
      {item.url ? <img src={item.url} alt={item.place} loading="lazy"/> : item.post && <MomentMedia postId={item.post.id} path={readAttachments(item.post.attachments)[item.index]?.path ?? item.post.media_path} type="image" index={item.index} alt={item.place} preview/>}
    </Button>)}</div>
    {(query.isPending && !unique.length) && <div className="country-photo-grid">{Array.from({length:6}, (_, index) => <div key={index} className="country-photo-tile country-photo-skeleton"/>)}</div>}
    {query.isError && <Button variant="ghost" onClick={() => void query.refetch()}>{en ? "Photos unavailable · Retry" : "Chưa tải được ảnh · Thử lại"}</Button>}
    {!unique.length && !query.isPending && !local.loading && !officialPlaces.isPending && !query.isError && <p>{en ? "No photos yet" : "Chưa có ảnh"}</p>}
    <div ref={end}/>
    <PhotoLightbox editContent={editing?<InlinePostEditor post={editing} editor={editor} onCancel={()=>setEditing(null)} onSaved={post=>{setSavedPost(post);setEditing(null);}}/>:null} index={index} onIndex={next=>{const item=unique[next];if(item)setSelected(item.key);}} onClose={()=>{setSelected(null);setEditing(null);}} photos={unique.map(item=>({id:item.key,url:item.url,title:item.place,country,caption:item.post?.body??"",member:!!item.post,avatar:item.post?.profiles?.avatar_path?pages.map(page=>page.avatars[item.post?.profiles?.avatar_path??""]).find(Boolean)??null:null,media:item.post?<MomentMedia postId={item.post.id} path={readAttachments(item.post.attachments)[item.index]?.path??item.post.media_path} type="image" index={item.index} alt={item.place}/>:null,author:item.post?<MemberIdentity name={item.author} userId={item.post.user_id}/>:<span>{en?"Official":"Chính thức"}</span>,credit:!item.post?<span>© {item.author} · {item.license}{item.source.startsWith("https://")&&<> · <a href={item.source} target="_blank" rel="noopener noreferrer">{en?"Source":"Nguồn"}</a></>}</span>:null,menu:item.post&&user?.id===item.post.user_id?<DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={en?"Post menu":"Tuỳ chọn bài viết"}><MoreHorizontal/></Button></DropdownMenuTrigger><DropdownMenuContent className="photo-lightbox-menu" onCloseAutoFocus={event=>{event.preventDefault();editor.current?.focus({preventScroll:true});}}><DropdownMenuItem onSelect={()=>{flushSync(()=>setEditing(item.post));editor.current?.focus({preventScroll:true});}}><Pencil/>{en?"Edit":"Sửa"}</DropdownMenuItem></DropdownMenuContent></DropdownMenu>:null,actions:item.post?<MemberPhotoActions post={item.post}/>:null,save:item.post?<MemberPhotoActions post={item.post} saveOnly/>:null}))}/>

  </section>;
}