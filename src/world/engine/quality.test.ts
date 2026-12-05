import { describe, expect, it } from "vitest";
import { nextAutoQuality } from "./quality";

describe("nextAutoQuality", () => {
  it("lowers a tier after sustained slow rendering", () => {
    expect(nextAutoQuality("high", 54, "high")).toBe("medium");
    expect(nextAutoQuality("medium", 51, "high")).toBe("low");
    expect(nextAutoQuality("low", 29, "high")).toBe("low");
  });

  it("reserves upgrades for frame rates with headroom", () => {
    expect(nextAutoQuality("low", 56, "high")).toBe("low");
    expect(nextAutoQuality("low", 57, "high")).toBe("medium");
    expect(nextAutoQuality("medium", 60, "high")).toBe("medium");
    expect(nextAutoQuality("medium", 75, "high")).toBe("high");
  });

  it("honours the session's ceiling after a downgrade", () => {
    expect(nextAutoQuality("low", 60, "low")).toBe("low");
    expect(nextAutoQuality("medium", 90, "medium")).toBe("medium");
  });
});
