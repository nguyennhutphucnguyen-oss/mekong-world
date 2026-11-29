import { passportRank } from "@/lib/mekong/validation";
export function Avatar({
  name,
  url,
  points,
  size = "sm",
}: {
  name?: string | null | undefined;
  url?: string | null | undefined;
  points?: number;
  size?: "sm" | "lg";
}) {
  const rank = points === undefined ? null : passportRank(points);
  return (
    <span
      className={`avatar ${size === "lg" ? "avatar-lg" : ""} ${rank ? `frame-${rank.id}` : ""}`}
      data-rank={rank?.id}
    >
      {url ? <img src={url} alt="" loading="lazy" /> : (name ?? "M").slice(0, 1)}
    </span>
  );
}
