import { render, fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  available: vi.fn(async () => true),
  login: vi.fn(async () => { throw new Error("Developer login unavailable or temporarily locked"); }),
  setSession: vi.fn(),
  toastError: vi.fn(),
  host: true,
}));

vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/mekong/developer-login.functions", () => ({
  developerLoginAvailable: mocks.available,
  developerQuickLogin: mocks.login,
}));
vi.mock("@/lib/mekong/developer-login", () => ({ developerHostAllowed: () => mocks.host }));
vi.mock("@/lib/mekong/pi-sdk", () => ({ isPiEnvironment: () => false }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { setSession: mocks.setSession } } }));
vi.mock("@/components/mekong/context", () => ({ useMekong: () => ({ language: "vi" }) }));
vi.mock("sonner", () => ({ toast: { error: mocks.toastError, success: vi.fn() } }));

import { DeveloperQuickLogin } from "@/components/mekong/developer-quick-login";

function renderPill() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><DeveloperQuickLogin /></QueryClientProvider>);
}

beforeEach(() => {
  mocks.host = true;
  mocks.available.mockClear();
  mocks.available.mockImplementation(async () => true);
  mocks.login.mockClear();
  mocks.login.mockImplementation(async () => { throw new Error("Developer login unavailable or temporarily locked"); });
  mocks.setSession.mockClear();
  mocks.toastError.mockClear();
});

describe("founder access pill on the sign-in screen", () => {
  it("shows a top-left manage pill when the server allows preview access", async () => {
    renderPill();
    const pill = await screen.findByRole("button", { name: "Đăng nhập nhanh (nhà phát triển)" });
    expect(pill.textContent).toContain("Quản lý");
    expect(pill.className).toContain("pi-admin-pill");
  });

  it("stays hidden when the server says access is unavailable", async () => {
    mocks.available.mockImplementation(async () => false);
    const { container } = renderPill();
    await waitFor(() => expect(mocks.available).toHaveBeenCalled());
    expect(container.textContent).toBe("");
  });

  it("stays hidden and never asks the server when the host is not an approved preview origin", async () => {
    mocks.host = false;
    const { container } = renderPill();
    await new Promise(r => setTimeout(r, 50));
    expect(mocks.available).not.toHaveBeenCalled();
    expect(container.textContent).toBe("");
  });

  it("opens the passcode sheet and refuses a wrong passcode without signing in", async () => {
    renderPill();
    const pill = await screen.findByRole("button", { name: "Đăng nhập nhanh (nhà phát triển)" });
    fireEvent.click(pill);
    const input = await screen.findByLabelText("Mã truy cập nhà phát triển");
    fireEvent.change(input, { target: { value: "definitely-wrong-code" } });
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
    await waitFor(() => expect(mocks.login).toHaveBeenCalled());
    await waitFor(() => expect(mocks.toastError).toHaveBeenCalled());
    expect(mocks.setSession).not.toHaveBeenCalled();
  });
});
