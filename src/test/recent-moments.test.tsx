import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

const gallery = vi.hoisted(() => ({ posts: [] as unknown[] }));
vi.mock("@/lib/mekong/gallery.functions", () => ({ getGallery: () => Promise.resolve({ posts: gallery.posts, total: gallery.posts.length, avatars: {} }) }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, ...p }: { children: React.ReactNode }) => <a {...(p as object)}>{children}</a> }));
vi.mock("@/components/mekong/context", () => ({ useMekong: () => ({ language: "vi" }) }));
vi.mock("@/components/mekong/media", () => ({ MomentMedia: ({ alt }: { alt: string }) => <img alt={alt} /> }));
vi.mock("@/components/mekong/country-flag", () => ({ CountryFlag: () => <span /> }));

import { RecentMoments } from "@/components/mekong/recent-moments";

const post = (id: string, body: string) => ({ id, body, media_type: "image", media_path: `u/${id}.jpg`, created_at: `2026-12-01T0${id}:00:00Z`, gallery_country: "VN", forum_country: null, photo_provenance: { locality: "Ninh Kiều", province: "Cần Thơ" } });
const mount = () => render(<QueryClientProvider client={new QueryClient()}><RecentMoments country="VN" /></QueryClientProvider>);

describe("Home recent moments strip", () => {
  it("renders public approved moments with short place labels", async () => {
    gallery.posts = [post("1", "Chợ nổi"), post("2", "Hoàng hôn")];
    mount();
    expect(await screen.findAllByRole("img", { name: "Chợ nổi" })).not.toHaveLength(0);
    expect(document.querySelectorAll(".recent-moment-place").length).toBeGreaterThan(0);
  });
  it("shows an empty state instead of disappearing when there are no public moments", async () => {
    gallery.posts = [];
    mount();
    expect(await screen.findByRole("status")).toBeTruthy();
  });
});
