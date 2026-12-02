import { ImageOff } from "lucide-react";
import { momentGridWords } from "@/lib/mekong/post-location";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useScreenActivity } from "./use-screen-activity";
import { useServerFn } from "@tanstack/react-start";
import { getPublishedMomentMedia, getMemberMomentMedia } from "@/lib/mekong/media.functions";
import { useMekong } from "./context";
import { Button } from "@/components/ui/button";
export function MomentMedia({
  path,
  postId,
  type,
  alt,
  index,
  attachmentPath, preview = false, placeholderCaption = "",
}: {
  path: string | null;
  postId: string;
  type: string | null;
  alt: string;
  index?: number;
  attachmentPath?: string; preview?: boolean; placeholderCaption?: string;
}) {
 const uiCopy = useUiCopy();

  const { t, language, user, ready } = useMekong();
  const publicMedia = useServerFn(getPublishedMomentMedia);
  const memberMedia = useServerFn(getMemberMomentMedia);
  const { ref, active } = useScreenActivity<HTMLDivElement>();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const media = useQuery({
    queryKey: ["moment-media", user?.id ?? "anon", postId, path, index ?? null, attachmentPath ?? null],
    queryFn: () => (user ? memberMedia : publicMedia)({ data: { postId, ...(index === undefined ? {} : { index }), ...(attachmentPath ? { attachmentPath } : {}) } }),
    enabled: Boolean(path) && ready && active,
    staleTime: 4 * 60 * 1000,
    refetchInterval: active ? 4 * 60 * 1000 : false,
    refetchIntervalInBackground: false, refetchOnWindowFocus: false, retry: false,
  });
  const url = media.data ?? null;
  useEffect(() => { setFailed(false); setLoaded(false); }, [url]);
  const fallback=<div className="moment-tile-fallback"><ImageOff size={20}/><span>{placeholderCaption.split("\n")[0]?.trim()||momentGridWords[language].empty}</span></div>;
  if(!path)return preview?fallback:null;
  if(preview&&(failed||media.isError))return <div ref={ref}>{fallback}</div>;
  return <div ref={ref} className="moment-media-stage">
    {failed||media.isError ? <div className="moment-media-error"><ImageOff size={18}/><span>{language === "en" ? "Could not load image" : "Không tải được ảnh"} ·</span><Button type="button" variant="link" size="sm" onClick={e => { e.stopPropagation(); setFailed(false); void media.refetch(); }}>{language === "en" ? "Retry" : "Thử lại"}</Button></div> : <>
    {!loaded && <div className="moment-media-skeleton" aria-label={language === "en" ? "Loading photo" : "Đang tải ảnh"} role="status"/>}
    {url && (type === "video" ? <video className="moment-media" src={active?(preview?`${url}#t=0.001`:url):undefined} controls={!preview} muted={preview} playsInline preload={active?"metadata":"none"} onLoadedData={() => setLoaded(true)} onError={() => setFailed(true)}/> : (
    <img
      className="moment-media"
      src={url}
      alt={alt}
      loading="lazy"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
    />
    ))}</>}
  </div>;
}
