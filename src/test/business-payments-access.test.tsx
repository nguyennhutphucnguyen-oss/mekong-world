import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
const access = vi.hoisted(() => ({ canManage: false }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (f: unknown) => f, createServerFn: () => ({}) }));
vi.mock("@/lib/mekong/feedback.functions", () => ({ getPaymentAccess: () => Promise.resolve({ founder: false, canManage: access.canManage, corrections: [] }), savePaymentMethods: vi.fn() }));
vi.mock("@/lib/mekong/pricing.functions", () => ({ getExchangeRates: vi.fn(), configureRateRefresh: vi.fn() }));
vi.mock("@/components/mekong/context", () => ({ useMekong: () => ({ user: { id: "u1" }, language: "vi" }) }));
import { BusinessPayments } from "@/components/mekong/business-payments";
const mount = (methods: string[]) => render(<QueryClientProvider client={new QueryClient()}><BusinessPayments place={{ id: "p1", payment_methods: methods, payment_methods_verified: false, payment_methods_note: "" }} /></QueryClientProvider>);
describe("payment methods on place pages", () => {
  it("customers see a read-only summary with no edit, suggest or rate controls", async () => {
    access.canManage = false; mount(["cash"]);
    expect(await screen.findByText("Cash")).toBeTruthy();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
    expect(screen.queryAllByRole("combobox")).toHaveLength(0);
  });
  it("hides the section for customers when nothing is set", () => {
    access.canManage = false; const { container } = mount([]);
    expect(container.textContent).toBe("");
  });
  it("verified owner gets the manage button", async () => {
    access.canManage = true; mount(["cash"]);
    expect(await screen.findByRole("button")).toBeTruthy();
  });
});
