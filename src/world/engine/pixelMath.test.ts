import { describe, expect, it } from "vitest";
import { blitOrigin, bufferToWorld, canZoomOut, selectWorldBuffer, selectPixelBuffer, snapCamera, worldToBuffer } from "./pixelMath";
import { qualityTiers } from "./quality";

describe("selectPixelBuffer", () => {
  it.each([
    [1280, 720, 2, 642, 362],
    [1920, 1080, 3, 642, 362],
    [390, 844, 2, 197, 424],
    [1281, 721, 2, 643, 363],
    [1600, 900, 3, 536, 302],
  ])("fits %i×%i with an integer scale and a margin", (deviceW, deviceH, scale, width, height) => {
    expect(selectPixelBuffer(deviceW, deviceH, qualityTiers.medium.targetArea)).toEqual({ scale, width, height });
  });

  it("uses the low tier's smaller target", () => {
    expect(selectPixelBuffer(1920, 1080, qualityTiers.low.targetArea)).toEqual({ scale: 4, width: 482, height: 272 });
  });

  it("honours an integer lab override", () => {
    expect(selectPixelBuffer(1280, 720, qualityTiers.medium.targetArea, 5)).toEqual({ scale: 5, width: 258, height: 146 });
  });

  it("adds the diorama's close-up step only when using the fitted scale", () => {
    expect(selectPixelBuffer(1280, 720, qualityTiers.medium.targetArea, undefined, 1)).toEqual({
      scale: 3, width: 429, height: 242,
    });
    expect(selectPixelBuffer(1280, 720, qualityTiers.medium.targetArea, 2, 1).scale).toBe(2);
  });

  it.each([NaN, Infinity, 4.5])("falls back to the fitted scale for an invalid override (%s)", (override) => {
    expect(selectPixelBuffer(1920, 1080, qualityTiers.medium.targetArea, override).scale).toBe(3);
  });

  it("clamps the override between two and the longer device dimension", () => {
    expect(selectPixelBuffer(1280, 720, qualityTiers.medium.targetArea, 1).scale).toBe(2);
    expect(selectPixelBuffer(1280, 720, qualityTiers.medium.targetArea, 1_000_000).scale).toBe(1280);
  });

  it("clamps a negative zoom offset at the minimum full-size scale", () => {
    expect(selectPixelBuffer(390, 844, qualityTiers.medium.targetArea, undefined, -1).scale).toBe(2);
  });

  it("fits a room at an integer scale on a narrow screen and keeps the boost where it fits", () => {
    const { targetArea } = qualityTiers.medium;
    expect(selectPixelBuffer(390, 844, targetArea, undefined, 2, 11.5).scale).toBe(2);
    expect(selectPixelBuffer(1280, 720, targetArea, undefined, 2, 11.5).scale).toBe(4);
    expect(selectPixelBuffer(390, 844, targetArea, 3, 2, 11.5).scale).toBe(3);
  });
});

describe("diorama zoom", () => {
  it("keeps a distinct integer scale step on a small portrait screen", () => {
    const { targetArea, pixelSize } = qualityTiers.medium;
    expect(canZoomOut(390, 844, targetArea, pixelSize)).toBe(true);
    expect(selectWorldBuffer(390, 844, targetArea, pixelSize, undefined, 1).pixelsPerUnit).toBe(24);
    expect(selectWorldBuffer(390, 844, targetArea, pixelSize).pixelsPerUnit).toBe(32);
  });

  it("honours fixed scales and disallows low-tier zoom-out above its target area", () => {
    const { targetArea, pixelSize } = qualityTiers.low;
    expect(canZoomOut(1280, 720, targetArea, pixelSize, 3)).toBe(false);
    expect(canZoomOut(1280, 720, targetArea, pixelSize)).toBe(true);
    expect(canZoomOut(1920, 1080, targetArea, pixelSize)).toBe(true);
    expect(canZoomOut(1600, 900, targetArea, pixelSize)).toBe(false);
  });
});

describe("selectWorldBuffer", () => {
  it("matches selectPixelBuffer for full-size pixels", () => {
    expect(selectWorldBuffer(1280, 720, qualityTiers.medium.targetArea, "full")).toEqual({
      ...selectPixelBuffer(1280, 720, qualityTiers.medium.targetArea), pixelsPerUnit: 16,
    });
  });

  it.each([
    // device, close-up offset → half-pixel scale and PPU, framing kept
    [1280, 720, 0, "half", 1, 32],
    [1280, 720, 1, "half", 2, 24],
    [1920, 1080, 0, "half", 2, 24],
    [3840, 2160, 0, "half", 3, 32],
  ] as const)("keeps the framing at %i×%i (offset %i, %s)", (deviceW, deviceH, offset, pixelSize, scale, ppu) => {
    const half = selectWorldBuffer(deviceW, deviceH, qualityTiers.medium.targetArea, pixelSize, undefined, offset);
    const pixel = selectPixelBuffer(deviceW, deviceH, qualityTiers.medium.targetArea, undefined, offset);
    expect(half.scale).toBe(scale);
    expect(half.pixelsPerUnit).toBe(ppu);
    expect(half.scale * half.pixelsPerUnit).toBe(pixel.scale * 16);
    expect(half.width).toBe(Math.ceil(deviceW / scale) + 2);
  });

  it.each(["low", "medium", "high"] as const)("keeps %s resolution through the cabin zoom", (quality) => {
    const { targetArea, pixelSize } = qualityTiers[quality];
    for (const offset of [0, 1]) {
      const outside = selectWorldBuffer(1920, 1080, targetArea, pixelSize, undefined, offset);
      const inside = selectWorldBuffer(1920, 1080, targetArea, pixelSize, undefined, offset, {
        scaleBoost: 1, fitWidth: 11.5,
      });
      expect(inside).toEqual({ ...outside, pixelsPerUnit: outside.pixelsPerUnit + 16 / outside.scale });
    }
  });

  it("uses an integer scale to fit the cabin on a narrow screen", () => {
    const { targetArea, pixelSize } = qualityTiers.high;
    const framing = { scaleBoost: 1, fitWidth: 11.5 };
    const inside = selectWorldBuffer(390, 844, targetArea, pixelSize, undefined, 1, framing);
    expect(inside.scale).toBe(1);
    expect(inside.pixelsPerUnit).toBe(32);
    expect(selectWorldBuffer(390, 844, targetArea, pixelSize, 3, 1, framing).pixelsPerUnit).toBe(24);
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
