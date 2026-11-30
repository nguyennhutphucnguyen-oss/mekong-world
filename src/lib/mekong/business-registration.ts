import { z } from "zod";
export const CRYPTO_CHOICES = ["PI", "BTC", "ETH", "USDT", "USDC"] as const;
export const cryptocurrencySchema = z.array(z.enum(CRYPTO_CHOICES)).max(5).default([]);
export const officialServiceUrl = z.string().trim().max(500).refine(value => {
  if (!value) return true;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; } catch { return false; }
}, "Use an official https service link");
export const businessServiceLinksSchema = z.object({ ordering: officialServiceUrl.default(""), transport: officialServiceUrl.default("") }).default({ ordering: "", transport: "" });
export function registrationPhotoLimit(existing: boolean) { return existing ? 100 : 10; }
export function reorderBusinessPhotos(paths: string[], from: number, to: number) {
  if (from < 0 || to < 0 || from >= paths.length || to >= paths.length) return paths;
  const next = [...paths], [path] = next.splice(from, 1);
  if (!path) return paths;
  next.splice(to, 0, path); return next;
}