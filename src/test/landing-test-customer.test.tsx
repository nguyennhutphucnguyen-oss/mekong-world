import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  available: vi.fn(async () => false),
  login: vi.fn(async (_input: unknown) => { throw new Error("TEST_PASSWORD_LOCKED"); }),
  ownerLogin: vi.fn(),
  setSession: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/mekong/developer-login.functions", () => ({ developerLoginAvailable: mocks.available, developerQuickLogin: mocks.ownerLogin }));
vi.mock("@/lib/mekong/test-customer.functions", () => ({ loginTestCustomer: mocks.login, getTestCustomerState: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { setSession: mocks.setSession } } }));
vi.mock("@/components/mekong/context", () => ({ useMekong: () => ({ user: null, language: "vi", setLanguage: vi.fn() }) }));
vi.mock("@/components/mekong/pi-signin", () => ({ PiSignInButton: () => null }));
vi.mock("@/components/mekong/pi-browser-open", () => ({ PiSafetyLine: () => null }));
vi.mock("@/components/mekong/developer-quick-login", () => ({ DeveloperQuickLogin: () => null }));
vi.mock("@/components/mekong/temp-owner-google", () => ({ TempOwnerGoogleLink: () => null }));

import { LoginPoster } from "@/components/mekong/login-poster";

beforeEach(() => { vi.clearAllMocks(); });
describe("landing customer password entry", () => {
  it("keeps the entered password when the server is unavailable and never installs a session", async () => {
    mocks.login.mockRejectedValueOnce(new Error("TEST_LOGIN_UNAVAILABLE"));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><LoginPoster /></QueryClientProvider>);
    fireEvent.click(await screen.findByRole("button", { name: "Đăng nhập tài khoản thử nghiệm" }));
    fireEvent.change(await screen.findByLabelText("Tên đăng nhập"), { target: { value: "khachthu1" } });
    fireEvent.change(screen.getByLabelText("Mật khẩu", { exact: true }), { target: { value: "fixture-password" } });
    fireEvent.click(screen.getByRole("button", { name: /^Đăng nhập$/ }));
    await screen.findByRole("alert");
    expect(screen.getByLabelText("Mật khẩu", { exact: true })).toHaveValue("fixture-password");
    expect(screen.getByLabelText("Mật khẩu", { exact: true })).toHaveAttribute("type", "password");
    expect(mocks.setSession).not.toHaveBeenCalled();
  });
  it("opens the existing customer form even with owner developer access unavailable and preserves lockout", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><LoginPoster /></QueryClientProvider>);
    fireEvent.click(await screen.findByRole("button", { name: "Đăng nhập tài khoản thử nghiệm" }));
    fireEvent.change(await screen.findByLabelText("Tên đăng nhập"), { target: { value: "khachthu1" } });
    fireEvent.change(screen.getByLabelText("Mật khẩu", { exact: true }), { target: { value: "fixture-password" } });
    fireEvent.click(screen.getByRole("button", { name: /^Đăng nhập$/ }));
    await waitFor(() => expect(mocks.login).toHaveBeenCalledWith({ data: { username: "khachthu1", password: "fixture-password" } }));
    await screen.findByRole("alert");
    expect(mocks.available).not.toHaveBeenCalled();
    expect(mocks.setSession).not.toHaveBeenCalled();
    expect(mocks.ownerLogin).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Mật khẩu", { exact: true })).toHaveValue("");
  });
});