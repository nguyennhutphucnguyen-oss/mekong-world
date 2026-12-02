import { ImageOff } from "lucide-react";
import { momentGridWords } from "@/lib/mekong/post-location";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useEffect, useState } from "react";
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
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false), [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!path || !ready) return;
    setUrl(null);
    setFailed(false);
    setLoaded(false);
    let active = true;
    async function load() {
      try {
        const signedUrl = await (user ? memberMedia : publicMedia)({ data: { postId, ...(index === undefined ? {} : { index }), ...(attachmentPath ? { attachmentPath } : {}) } });
        if (active) {
          setUrl(signedUrl);
          setFailed(false);
        }
      } catch {
        if (active) {
          setUrl(null);
          setFailed(true);
        }
      }
    }
    load();
    const timer = setInterval(load, 4 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [path, postId, index, attachmentPath, user?.id, ready, publicMedia, memberMedia, retry]);
  const fallback=<div className="moment-tile-fallback"><ImageOff size={20}/><span>{placeholderCaption.split("\n")[0]?.trim()||momentGridWords[language].empty}</span></div>;
  if(!path)return preview?fallback:null;
  if(preview&&failed)return fallback;
  return <div className="moment-media-stage">
    {failed ? <div className="moment-media-error"><ImageOff size={18}/><span>{language === "en" ? "Could not load image" : "Không tải được ảnh"} ·</span><Button type="button" variant="link" size="sm" onClick={e => { e.stopPropagation(); setRetry(n => n + 1); }}>{language === "en" ? "Retry" : "Thử lại"}</Button></div> : <>
    {!loaded && <div className="moment-media-skeleton" aria-label={language === "en" ? "Loading photo" : "Đang tải ảnh"} role="status"/>}
    {url && (type === "video" ? <video className="moment-media" src={preview?`${url}#t=0.001`:url} controls={!preview} muted={preview} playsInline preload={preview?"metadata":"auto"} onLoadedData={() => setLoaded(true)} onError={() => setFailed(true)}/> : (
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
