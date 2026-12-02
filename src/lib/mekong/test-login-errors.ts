import { TEST_PASSWORD_WINDOW_MINUTES } from "./test-customer";

const CODES = new Set(["TEST_LOGIN_CREDENTIALS", "TEST_ACCOUNT_DISABLED", "TEST_LOGIN_UNAVAILABLE", "TEST_LOGIN_REFUSED", "TEST_PASSWORD_LOCKED", "TEST_SESSION_EXPIRED"]);
export function testLoginCode(error: unknown): string {
  const message = error && typeof error === "object" && "message" in error && typeof error.message === "string" ? error.message : "";
  if (/^TEST_PASSWORD_LOCKED:([1-9]|10)$/.test(message)) return message;
  return CODES.has(message) ? message : "TEST_LOGIN_UNAVAILABLE";
}
export function testAuthFailure(error: unknown): string {
  return error && typeof error === "object" && "code" in error && error.code === "invalid_credentials"
    ? "TEST_LOGIN_CREDENTIALS" : "TEST_LOGIN_UNAVAILABLE";
}
export function passwordRetryMinutes(oldest: string, now = Date.now()): number {
  const expires = Date.parse(oldest) + TEST_PASSWORD_WINDOW_MINUTES * 60000;
  return Number.isFinite(expires) ? Math.min(TEST_PASSWORD_WINDOW_MINUTES, Math.max(1, Math.ceil((expires - now) / 60000))) : TEST_PASSWORD_WINDOW_MINUTES;
}
export function preserveTestPassword(error: unknown): boolean {
  return testLoginCode(error) === "TEST_LOGIN_UNAVAILABLE";
}