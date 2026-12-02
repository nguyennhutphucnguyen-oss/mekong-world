import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getCachedContentTranslation, translatePublicContent } from "@/lib/mekong/translation.functions";
import { navigationWords } from "@/lib/mekong/languages";
import { useMekong } from "./context";
import { useUiCopy } from "./use-ui-copy";

export function useContentTranslation({ kind, id, original, source = "auto" }: { kind: "post" | "comment" | "place" | "guide" | "alert"; id: string; original: string; source?: string }) {
  const { preferredLanguage, autoTranslate, user } = useMekong(), uiCopy = useUiCopy(), words = navigationWords(preferredLanguage);
  const [requested, setRequested] = useState(false), [showOriginal, setShowOriginal] = useState(false);
  const cache = useServerFn(getCachedContentTranslation), translate = useServerFn(translatePublicContent);
  // Comment translations are explicitly requested: no initial request or initial error.
  const enabled = source !== preferredLanguage && (requested || (kind !== "comment" && autoTranslate)) && !!original.trim();
  const query = useQuery({ queryKey: ["content-translation", kind, id, preferredLanguage, original, user?.id], enabled, staleTime: 300000, retry: false, queryFn: async () => {
    const data = { kind, id, target: preferredLanguage }, existing = await cache({ data });
    if (existing) return existing;
    if (!user) throw new Error(uiCopy.u_d729583811);
    return translate({ data });
  } });
  return {
    query, requested, showOriginal, preferredLanguage,
    text: query.data && !showOriginal ? query.data.text : original,
    label: query.isFetching ? "…" : query.data ? (showOriginal ? words.translation : words.original) : words.translate,
    toggle: () => { setRequested(true); setShowOriginal(query.data ? !showOriginal : false); if (requested && query.isError) void query.refetch(); },
  };
}