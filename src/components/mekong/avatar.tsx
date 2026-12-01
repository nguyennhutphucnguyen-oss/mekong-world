import type React from "react";
export function Avatar({
  name,
  url,
  frame,
  size = "sm",
  badge,
}: {
  badge?: React.ReactNode;
  name?: string | null | undefined;
  url?: string | null | undefined;
  frame?: string | null | undefined;
  size?: "sm" | "lg";
}) {
  const core = (
    <span
      className={`avatar ${size === "lg" ? "avatar-lg" : ""} ${frame ? `frame-${frame}` : ""}`}
      data-rank={frame ?? undefined}
    >
      {url ? <img src={url} alt="" loading="lazy" /> : (name ?? "M").slice(0, 1)}
    </span>
  );
  return badge ? <span className="avatar-wrap">{core}{badge}</span> : core;
}
