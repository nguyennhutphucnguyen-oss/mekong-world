import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
/** Wraps an author's avatar/name so it opens their public profile. */
export function AuthorLink({ handle, className, children }: { handle: string | null | undefined; className?: string; children: ReactNode }) {
  if (!handle) return <div className={className}>{children}</div>;
  return <Link to="/u/$handle" params={{ handle }} className={className} onClick={e => e.stopPropagation()}>{children}</Link>;
}
