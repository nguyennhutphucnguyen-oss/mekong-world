import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { needsLegacyPiLink, SIGN_IN_PROVIDERS } from "@/lib/mekong/pi-auth-policy";

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(path) : /\.[jt]sx?$/.test(path) ? [path] : [];
  });
}
describe("Pi is the only reachable sign-in method", () => {
  it("allows only Pi authentication", () => expect(SIGN_IN_PROVIDERS).toEqual(["pi"]));
  it("requires legacy Google-only accounts to link Pi", () => expect(needsLegacyPiLink(true, false)).toBe(true));
  it("keeps existing Pi-linked businesses accessible", () => expect(needsLegacyPiLink(true, true)).toBe(false));
  it("does not treat normal Pi accounts as legacy Google accounts", () => expect(needsLegacyPiLink(false, true)).toBe(false));
  it("contains no reachable OAuth or email sign-in call in app screens or functions", () => {
    const files = ["src/routes", "src/components", "src/lib"].flatMap(sourceFiles);
    const reachable = files.filter(path => /(?:signInWithOAuth|signInWithOtp|signInWithPassword|completeBusinessGoogleSignIn|BusinessGoogleSignIn)\s*(?:\(|\/?>)/.test(readFileSync(path, "utf8")));
    // Owner-approved preview exceptions; both must be removed before submission.
    const previewExceptions=["src/components/mekong/temp-owner-google.tsx","src/lib/mekong/test-customer.functions.ts"];
    expect(reachable.filter(p => !previewExceptions.includes(p))).toEqual([]);
  });
});