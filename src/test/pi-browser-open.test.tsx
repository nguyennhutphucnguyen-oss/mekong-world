import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { OpenInPiBrowser } from "@/components/mekong/pi-browser-open";
const notice = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast: { info: notice } }));
vi.mock("@/components/mekong/context", () => ({ useMekong: () => ({ language: "vi" }) }));
afterEach(() => { cleanup(); vi.unstubAllEnvs(); vi.clearAllMocks(); });
describe("unconfigured Pi Browser target", () => {
  it("only reports unavailable publication after an explicit tap", async () => {
    vi.stubEnv("VITE_PUBLIC_SITE_URL", "");
    vi.stubEnv("VITE_PINET_URL", "");
    render(<OpenInPiBrowser label="Bắt đầu hành trình cùng Pi"/>);
    expect(notice).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(notice).toHaveBeenCalledWith("Ứng dụng chưa được phát hành – chưa thể mở bằng Pi Browser"));
  });
});