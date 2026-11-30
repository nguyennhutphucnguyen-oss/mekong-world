import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getPublishedMomentMedia, getMemberMomentMedia } from "@/lib/mekong/media.functions";
import { useMekong } from "./context";
export function MomentMedia({
  path,
  postId,
  type,
  alt,
  index,
  attachmentPath,
}: {
  path: string | null;
  postId: string;
  type: string | null;
  alt: string;
  index?: number;
  attachmentPath?: string;
}) {
  const { t, language, user, ready } = useMekong();
  const publicMedia = useServerFn(getPublishedMomentMedia);
  const memberMedia = useServerFn(getMemberMomentMedia);
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!path || !ready) return;
    setUrl(null);
    setFailed(false);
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
  }, [path, postId, index, attachmentPath, user?.id, ready, publicMedia, memberMedia]);
  if (!path) return null;
  if (failed)
    return (
      <p className="muted-note px-4 pb-4">
        {language === "en" ? "This media is unavailable." : "Ảnh hoặc video không khả dụng."}
      </p>
    );
  if (!url) return <p className="muted-note px-4 pb-4">{t.loading}</p>;
  return type === "video" ? (
    <video className="moment-media" src={url} controls onError={() => setFailed(true)} />
  ) : (
    <img
      className="moment-media"
      src={url}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
