import { render, fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ invalidate: vi.fn(async () => {}), report: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ useRouter: () => ({ invalidate: mocks.invalidate }) }));
vi.mock("@/lib/lovable-error-reporting", () => ({ reportLovableError: mocks.report }));
import { RouteError } from "@/components/route-error";

describe("customer route error handling", () => {
  it("logs technical details without disclosing them and reloads before reset", async () => {
    const error = new Error("PGRST201 internal-private-database-relationship-details");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const reset = vi.fn();
    const { container, unmount } = render(<RouteError error={error} reset={reset} />);
    expect(container.textContent).not.toContain(error.message);
    expect(mocks.report).toHaveBeenCalledWith(error, expect.any(Object));
    const retry = screen.getAllByRole("button")[0];
    if (!retry) throw new Error("Missing retry action");
    fireEvent.click(retry);
    await waitFor(() => expect(reset).toHaveBeenCalledOnce());
    expect(mocks.invalidate.mock.invocationCallOrder[0]).toBeLessThan(reset.mock.invocationCallOrder[0] ?? 0);
    unmount(); log.mockRestore();
  });
});