import { describe, expect, it } from "vitest";
import { blitOrigin, bufferToWorld, selectPixelBuffer, snapCamera, worldToBuffer } from "./pixelMath";
import { bufferTargetAreas } from "./quality";

describe("selectPixelBuffer", () => {
  it.each([
    [1280, 720, 2, 642, 362],
    [1920, 1080, 3, 642, 362],
    [390, 844, 2, 197, 424],
    [1281, 721, 2, 643, 363],
    [1600, 900, 3, 536, 302],
  ])("fits %i×%i with an integer scale and a margin", (deviceW, deviceH, scale, width, height) => {
    expect(selectPixelBuffer(deviceW, deviceH, bufferTargetAreas.medium)).toEqual({ scale, width, height });
  });

  it("uses the low tier's smaller target", () => {
    expect(selectPixelBuffer(1920, 1080, bufferTargetAreas.low)).toEqual({ scale: 4, width: 482, height: 272 });
  });

  it("honours an integer lab override", () => {
    expect(selectPixelBuffer(1280, 720, bufferTargetAreas.medium, 5)).toEqual({ scale: 5, width: 258, height: 146 });
  });

  it.each([NaN, Infinity, 4.5])("falls back to the fitted scale for an invalid override (%s)", (override) => {
    expect(selectPixelBuffer(1920, 1080, bufferTargetAreas.medium, override).scale).toBe(3);
  });

  it("clamps the override between two and the longer device dimension", () => {
    expect(selectPixelBuffer(1280, 720, bufferTargetAreas.medium, 1).scale).toBe(2);
    expect(selectPixelBuffer(1280, 720, bufferTargetAreas.medium, 1_000_000).scale).toBe(1280);
  });
});

describe("diorama camera snapping", () => {
  it("recovers both snapped axes and their signed remainders", () => {
    const right = 0.1;
    const up = -0.02;
    const remainder = snapCamera(right, up);
    expect(remainder.x).toBeCloseTo(-0.4);
    expect(remainder.y).toBeCloseTo(-0.32);
    expect(right - bufferToWorld(remainder.x)).toBeCloseTo(0.125);
    expect(up - bufferToWorld(remainder.y)).toBeCloseTo(0);
  });

  it("preserves grid-aligned positions and rounds half-pixel ties consistently", () => {
    expect(snapCamera(3 / 16, -2 / 16)).toEqual({ x: 0, y: 0 });
    expect(snapCamera(0.5 / 16, -0.5 / 16)).toEqual({ x: -0.5, y: -0.5 });
  });

  it.each([[640, 2], [641, 3], [642, 4]])(
    "keeps the blit margin filled as a %i-device-pixel axis pans at scale %i",
    (deviceSize, scale) => {
      const bufferSize = Math.ceil(deviceSize / scale) + 2;
      for (const remainder of [-0.5, 0, 0.4999]) {
        const origin = blitOrigin(deviceSize, bufferSize, scale, remainder);
        expect(Number.isInteger(origin)).toBe(true);
        expect(origin).toBeLessThanOrEqual(0);
        expect(origin + bufferSize * scale).toBeGreaterThanOrEqual(deviceSize);
      }

      const devicePosition = (desiredBufferOffset: number) => {
        const { x } = snapCamera(bufferToWorld(desiredBufferOffset), 0);
        const snappedOffset = desiredBufferOffset - x;
        return blitOrigin(deviceSize, bufferSize, scale, x) - snappedOffset * scale;
      };
      expect(devicePosition(0.4999)).toBe(devicePosition(0.5001));
      expect(devicePosition(-0.4999)).toBe(devicePosition(-0.5001));
    },
  );
});

it("converts world distances to buffer pixels at 16 PPU and back", () => {
  expect(worldToBuffer(1.25)).toBe(20);
  expect(bufferToWorld(-2)).toBe(-0.125);
  expect(bufferToWorld(worldToBuffer(3.14))).toBeCloseTo(3.14);
});
