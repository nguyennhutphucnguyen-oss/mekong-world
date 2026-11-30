import { describe, it, expect, vi, beforeEach } from "vitest";
import { NetworkError, InvalidResponseError } from "@lovable.dev/ai-gateway";

vi.mock("@lovable.dev/ai-gateway", async (original) => ({
  ...await original<typeof import("@lovable.dev/ai-gateway")>(), generateResponse: vi.fn(),
}));
import { generateResponse } from "@lovable.dev/ai-gateway";
import { checkCommunityContent } from "@/lib/mekong/moderation.server";

describe("Fail-closed real AI integration recovery", () => {
  beforeEach(() => vi.clearAllMocks());
  it("keeps unavailable AI unpublished and never replays an unknown outcome", async () => {
    vi.mocked(generateResponse).mockRejectedValue(new NetworkError("Connection lost", { outcome: "unknown" }));
    expect((await checkCommunityContent({ text: "My local story", context: "" })).decision).toBe("review");
    expect(generateResponse).toHaveBeenCalledTimes(1);
  });
  it("keeps invalid AI responses unpublished rather than substituting an approval", async () => {
    vi.mocked(generateResponse).mockRejectedValue(new InvalidResponseError("Invalid moderation response"));
    expect((await checkCommunityContent({ text: "My local story", context: "" })).decision).toBe("review");
    expect(generateResponse).toHaveBeenCalledTimes(1);
  });
});