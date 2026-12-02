import { Color, Data3DTexture, LinearFilter } from "three";
import palette from "../../../art/palette/palette.json";
import type { TimeOfDayPreset } from "../environment/timeOfDay";

export function createColorLut(grade: TimeOfDayPreset["lut"]) {
  // The byte endpoints are exact multiples of 1/15, so trilinear sampling preserves identity.
  const size = 16;
  const data = new Uint8Array(size ** 3 * 4);
  const warmth = new Color(palette.emissive[3]);
  const color = new Color();
  let index = 0;
  for (let b = 0; b < size; b++) {
    for (let g = 0; g < size; g++) {
      for (let r = 0; r < size; r++) {
        color.setRGB(r / (size - 1), g / (size - 1), b / (size - 1));
        if (grade === "goldenHour") {
          const light = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
          color.r += warmth.r * color.r * (1 - color.r) * 0.10;
          color.g *= 1 - (1 - warmth.g) * light * 0.10;
          color.b *= 1 - (1 - warmth.b) * light * 0.16;
        }
        data[index++] = Math.round(color.r * 255);
        data[index++] = Math.round(color.g * 255);
        data[index++] = Math.round(color.b * 255);
        data[index++] = 255;
      }
    }
  }
  const texture = new Data3DTexture(data, size, size, size);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
