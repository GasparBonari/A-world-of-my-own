import { describe, expect, it } from "vitest";
import { pixelArt } from "./pixelArt";

describe("pixelArt", () => {
  it("draws each run of one ink as a single rectangle", () => {
    expect(pixelArt([" ##o", "#"]).paths).toEqual({
      "#": "M1 0h2v1h-2zM0 1h1v1h-1z",
      o: "M3 0h1v1h-1z",
    });
  });

  it("sizes the art to its widest row", () => {
    const art = pixelArt(["#", "  ##", ""]);
    expect([art.width, art.height]).toEqual([4, 3]);
  });
});
