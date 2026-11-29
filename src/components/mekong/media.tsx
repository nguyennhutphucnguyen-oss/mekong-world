import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMekong } from "./context";
export function MomentMedia({
  path,
  type,
  alt,
}: {
  path: string | null;
  type: string | null;
  alt: string;
}) {
  const { t, language } = useMekong();
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!path) return;
    let active = true;
    async function load() {
      const { data, error } = await supabase.storage
        .from("community-media")
        .createSignedUrl(path ?? "", 3600);
      if (active) {
        setUrl(data?.signedUrl ?? null);
        setFailed(!!error);
      }
    }
    load();
    const timer = setInterval(load, 50 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [path]);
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
