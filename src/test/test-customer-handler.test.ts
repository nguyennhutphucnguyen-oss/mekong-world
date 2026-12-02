import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  reserve: vi.fn(), update: vi.fn(async (_data: unknown) => ({ error: null })),
  registry: vi.fn(), verified: vi.fn(), signIn: vi.fn(), bind: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  const builder = { inputValidator: (_input: unknown) => builder, middleware: (_input: unknown) => builder, handler: (handler: unknown) => handler };
  return builder;
} }));
vi.mock("@tanstack/react-start/server", () => ({ setResponseHeader: vi.fn() }));
vi.mock("@/lib/mekong/account-middleware", () => ({ requireActiveAccount: {}, requireFounder: {} }));
vi.mock("@/lib/mekong/test-customer-access", () => ({ testCustomerLoginAllowed: () => true }));
vi.mock("@/lib/mekong/test-customer-request.server", () => ({ testCustomerRequest: () => ({ origin: "https://mekong-mosaic-guide.lovable.app", host: "mekong-mosaic-guide.lovable.app", requestUrl: "https://mekong-mosaic-guide.lovable.app/welcome" }) }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  rpc: mocks.reserve, from: (table: string) => {
    const builder = { select: () => builder, eq: () => builder, maybeSingle: mocks.registry,
      update: (data: unknown) => { mocks.update(data); return builder; }, then: (resolve: (v: unknown) => unknown) => Promise.resolve({ error: null }).then(resolve) };
    return builder;
  },
} }));
vi.mock("@/lib/mekong/test-password.server", () => ({ verifiedTestCustomer: mocks.verified, bindTestSession: mocks.bind }));
vi.mock("@/lib/mekong/public-db.server", () => ({ publicDatabase: () => ({ auth: { signInWithPassword: mocks.signIn } }) }));
import { loginTestCustomer } from "@/lib/mekong/test-customer.functions";
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("SUPABASE_URL", "https://fixture.invalid"); vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "fixture-public");
  mocks.reserve.mockResolvedValue({ data: [{ attempt_id: "fixture-attempt", admitted: true }], error: null });
  mocks.registry.mockResolvedValue({ data: { slot: 1 }, error: null });
  mocks.verified.mockResolvedValue({ email: "fixture@test.invalid", enabled: true });
});
const input = { data: { username: "khachthu1", password: "fixture-only" } };
afterEach(() => vi.unstubAllEnvs());
describe("existing customer login handler error boundaries", () => {
  it("reports disabled status without authenticating or enabling the slot", async () => {
    mocks.verified.mockResolvedValueOnce({ enabled: false });
    await expect(loginTestCustomer(input)).rejects.toThrow("TEST_ACCOUNT_DISABLED");
    expect(mocks.signIn).not.toHaveBeenCalled(); expect(mocks.bind).not.toHaveBeenCalled();
    expect(mocks.update).toHaveBeenCalledWith({ outcome: "refused", admitted: false });
  });
  it("keeps Auth outages out of password failure evidence", async () => {
    mocks.signIn.mockResolvedValueOnce({ error: { status: 504, code: "request_timeout" }, data: { session: null } });
    await expect(loginTestCustomer(input)).rejects.toThrow("TEST_LOGIN_UNAVAILABLE");
    expect(mocks.update).toHaveBeenCalledWith({ outcome: "refused", admitted: false }); expect(mocks.bind).not.toHaveBeenCalled();
  });
  it("retains wrong-password evidence and the existing limiter", async () => {
    mocks.signIn.mockResolvedValueOnce({ error: { code: "invalid_credentials" }, data: { session: null } });
    await expect(loginTestCustomer(input)).rejects.toThrow("TEST_LOGIN_CREDENTIALS");
    expect(mocks.update).toHaveBeenCalledWith({ outcome: "failed" }); expect(mocks.bind).not.toHaveBeenCalled();
  });
  it("does not disguise registry failures as wrong credentials", async () => {
    mocks.registry.mockResolvedValueOnce({ error: { code: "connection_failure" }, data: null });
    await expect(loginTestCustomer(input)).rejects.toThrow("TEST_LOGIN_UNAVAILABLE");
    expect(mocks.signIn).not.toHaveBeenCalled();
  });
});