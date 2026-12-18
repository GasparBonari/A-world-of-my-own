import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import palette from "../../../art/palette/palette.json";
import type { Swatch } from "../../../art/lib/mw/swatches";
import { night } from "./timeOfDay";

const luma = [0.2126, 0.7152, 0.0722];
const toLinear = (value: number) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const toSrgb = (value: number) => value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;

function linear(swatch: Swatch) {
  const [ramp, step] = swatch.split("_");
  const hex = (palette as unknown as Record<string, string[]>)[ramp][Number(step)];
  return [1, 3, 5].map((start) => toLinear(parseInt(hex.slice(start, start + 2), 16) / 255));
}

describe("the night sea", () => {
  // The home page around the overview must match its sea, so this replays the post pass's night filter
  // (post.glsl.ts, DARKEN) on the deep water the overview shows beyond the ocean (PixelPipeline, deepWaterUv).
  it("matches --mw-ocean-night", () => {
    const darken = night.darken;
    if (!darken) throw new Error("Night needs its darken filter.");
    const color = linear("water_0");
    const grey = color.reduce((sum, channel, index) => sum + channel * luma[index], 0);
    const hue = linear(darken.swatch);
    const peak = Math.max(...hue);
    const sea = color.map((channel, index) => {
      const desaturated = grey + (channel - grey) * darken.saturation;
      const tinted = desaturated * (1 + (hue[index] / peak - 1) * darken.hue);
      return Math.round(toSrgb(tinted * darken.exposure) * 255);
    });
    const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
    const token = /--mw-ocean-night:\s*#([0-9a-f]{6})/i.exec(css)?.[1];
    expect(token, "--mw-ocean-night in globals.css").toBeDefined();
    expect(sea.map((channel) => channel.toString(16).padStart(2, "0")).join("")).toBe(token?.toLowerCase());
  });
});
