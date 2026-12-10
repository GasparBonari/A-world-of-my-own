import { describe, expect, it } from "vitest";
import { initialAutoQuality, nextAutoQuality } from "./quality";

describe("initialAutoQuality", () => {
  it("starts touch devices at Low and desktops at High", () => {
    expect(initialAutoQuality(true)).toBe("low");
    expect(initialAutoQuality(false)).toBe("high");
  });

  it("drops a desktop that can't hold High to Medium for the rest of the session", () => {
    const start = initialAutoQuality(false);
    const after = nextAutoQuality(start, 50, "high");
    expect(after).toBe("medium");
    // The downshift sets the ceiling, so even a fast later sample keeps Medium.
    expect(nextAutoQuality(after, 90, after)).toBe("medium");
  });
});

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
