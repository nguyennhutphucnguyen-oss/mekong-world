import { render, fireEvent, screen, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ saveDraft: vi.fn(async () => ({ saved_at: "now" })) }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn, createMiddleware: () => { const c: any = { middleware: () => c, server: () => c }; return c; }, createServerFn: () => { const c: any = { middleware: () => c, inputValidator: () => c, handler: () => vi.fn() }; return c; } }));
vi.mock("@tanstack/react-router", () => ({ ClientOnly: ({ children }: { children: React.ReactNode }) => children, Link: ({ children }: { children: React.ReactNode }) => children, useBlocker: () => ({ status: "idle" }) }));
vi.mock("@/lib/mekong/business-wizard.functions", () => ({
  saveBusinessDraft: m.saveDraft, saveBusinessDetails: vi.fn(), getBusinessPrivate: vi.fn(), discardBusinessUploads: vi.fn(),
}));
vi.mock("@/lib/mekong/global-places.functions", () => ({ listLocalities: vi.fn(), geocodeBusinessAddress: vi.fn(), checkBusinessAddress: vi.fn(), saveConnectPlace: vi.fn(), getMyConnectPlaces: vi.fn(), lookupGlobalLocation: vi.fn() }));
vi.mock("@/lib/mekong/queries", () => ({ discoveryQuery: { queryKey: ["d"], queryFn: async () => ({ categories: [] }) } }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/components/mekong/use-secure-upload", () => ({ useSecureUpload: () => vi.fn() }));
vi.mock("@/components/mekong/context", () => ({ useMekong: () => ({ language: "vi", user: { id: "u1" } }) }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }) }));

import { BusinessWizard } from "@/components/mekong/business-wizard";

describe("business wizard only changes step via Continue/Back", () => {
  it("stays on step 1 after picking a type, pressing Enter, and waiting (no draft autosave)", async () => {
    vi.useFakeTimers();
    const client = new QueryClient();
    render(<QueryClientProvider client={client}><BusinessWizard place={null} onDone={() => {}} /></QueryClientProvider>);
    const step1 = screen.getByText(/Bước 1|Step 1/).textContent;
    fireEvent.click(screen.getAllByRole("button", { pressed: false })[0]!);
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Enter" });
    await act(async () => { vi.advanceTimersByTime(1500); });
    expect(m.saveDraft).not.toHaveBeenCalled();
    expect(screen.getByText(/Bước 1|Step 1/).textContent).toBe(step1);
    vi.useRealTimers();
  });
});
