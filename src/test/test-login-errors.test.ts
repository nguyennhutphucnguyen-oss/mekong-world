import { describe, expect, it } from "vitest";
import { passwordRetryMinutes, preserveTestPassword, testAuthFailure, testLoginCode } from "@/lib/mekong/test-login-errors";

describe("test login failure classification", () => {
  it("identifies wrong credentials only from the verified Auth code", () => {
    expect(testAuthFailure({ code: "invalid_credentials", status: 400 })).toBe("TEST_LOGIN_CREDENTIALS");
    expect(preserveTestPassword(new Error("TEST_LOGIN_CREDENTIALS"))).toBe(false);
  });
  it.each([{ status: 504 }, { status: 503 }, { code: "request_timeout" }, new TypeError("Failed to fetch")])("never turns an infrastructure failure into wrong-password evidence", error => {
    expect(testAuthFailure(error)).toBe("TEST_LOGIN_UNAVAILABLE");
    expect(preserveTestPassword(error)).toBe(true);
  });
  it("preserves registered disabled and expired failures across serialization", () => {
    expect(testLoginCode({ message: "TEST_ACCOUNT_DISABLED" })).toBe("TEST_ACCOUNT_DISABLED");
    expect(testLoginCode({ message: "TEST_SESSION_EXPIRED" })).toBe("TEST_SESSION_EXPIRED");
  });
  it("returns the actual seven remaining minutes of the existing ten-minute window", () => {
    expect(passwordRetryMinutes("2026-12-02T15:01:00Z", Date.parse("2026-12-02T15:04:00Z"))).toBe(7);
    expect(testLoginCode(new Error("TEST_PASSWORD_LOCKED:7"))).toBe("TEST_PASSWORD_LOCKED:7");
  });
  it("bounds retry minutes and never returns raw provider details", () => {
    expect(passwordRetryMinutes("invalid")).toBe(10);
    expect(passwordRetryMinutes("2026-12-02T15:01:00Z", Date.parse("2026-12-02T15:10:59Z"))).toBe(1);
    expect(testLoginCode({ message: "private upstream details" })).toBe("TEST_LOGIN_UNAVAILABLE");
  });
});