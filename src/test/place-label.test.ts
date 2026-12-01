import { describe, expect, it } from "vitest";
import { shortPlaceName } from "@/lib/mekong/place-label";
describe("short place label", () => {
  it("drops administrative prefixes and extra parts", () => expect(shortPlaceName("Phường Ninh Kiều, Thành phố Cần Thơ, Việt Nam")).toBe("Ninh Kiều, Cần Thơ"));
  it("capitalizes lowercase names", () => expect(shortPlaceName("dong thap")).toBe("Dong Thap"));
  it("merges locality and province without duplicates", () => expect(shortPlaceName("Sa Đéc", "Tỉnh Đồng Tháp")).toBe("Sa Đéc, Đồng Tháp"));
});
