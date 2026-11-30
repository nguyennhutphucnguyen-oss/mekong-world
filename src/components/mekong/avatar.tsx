export function Avatar({
  name,
  url,
  frame,
  size = "sm",
}: {
  name?: string | null | undefined;
  url?: string | null | undefined;
  frame?: string | null | undefined;
  size?: "sm" | "lg";
}) {
  return (
    <span
      className={`avatar ${size === "lg" ? "avatar-lg" : ""} ${frame ? `frame-${frame}` : ""}`}
      data-rank={frame ?? undefined}
    >
      {url ? <img src={url} alt="" loading="lazy" /> : (name ?? "M").slice(0, 1)}
    </span>
  );
}
