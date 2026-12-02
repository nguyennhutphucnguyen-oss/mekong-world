import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

const gallery = vi.hoisted(() => ({ posts: [] as unknown[] }));
vi.mock("@/lib/mekong/gallery.functions", () => ({ getGallery: () => Promise.resolve({ posts: gallery.posts, total: gallery.posts.length, avatars: {} }) }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, ...p }: { children: React.ReactNode }) => <a {...(p as object)}>{children}</a> }));
vi.mock("@/components/mekong/context", () => ({ useMekong: () => ({ language: "vi" }) }));
vi.mock("@/components/mekong/media", () => ({ MomentMedia: ({ alt }: { alt: string }) => <img alt={alt} /> }));

import { RecentMoments } from "@/components/mekong/recent-moments";

const mount = () => render(<QueryClientProvider client={new QueryClient()}><RecentMoments country="VN" /></QueryClientProvider>);

describe("Home recent moments strip", () => {
  it("shows an empty state instead of disappearing when there are no public moments", async () => {
    gallery.posts = [];
    mount();
    expect(await screen.findByRole("status")).toBeTruthy();
  });
});
