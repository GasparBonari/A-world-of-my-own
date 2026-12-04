const pixelsPerUnit = 16;
const bufferMargin = 1;
const minimumScale = 2;

export function selectPixelBuffer(
  deviceWidth: number, deviceHeight: number, targetArea: number, scaleOverride?: number, scaleOffset = 0,
  fitWidth?: number,
) {
  const fittedScale = Math.max(minimumScale, Math.round(Math.sqrt(deviceWidth * deviceHeight / targetArea)));
  const maxFitScale = fitWidth ? Math.floor(deviceWidth / worldToBuffer(fitWidth)) : Infinity;
  const scale = scaleOverride !== undefined && Number.isSafeInteger(scaleOverride)
    ? Math.max(minimumScale, Math.min(scaleOverride, Math.max(deviceWidth, deviceHeight)))
    : Math.max(minimumScale, Math.min(fittedScale + scaleOffset, maxFitScale));

  return {
    scale,
    width: Math.ceil(deviceWidth / scale) + 2 * bufferMargin,
    height: Math.ceil(deviceHeight / scale) + 2 * bufferMargin,
  };
}

export type PixelSize = "full" | "half";

export function canZoomOut(
  deviceWidth: number, deviceHeight: number, targetArea: number, pixelSize: PixelSize, scaleOverride?: number,
) {
  if (Number.isSafeInteger(scaleOverride)) return false;
  if (pixelSize === "half") return true;
  const { width, height } = selectPixelBuffer(deviceWidth, deviceHeight, targetArea);
  return (width - 2 * bufferMargin) * (height - 2 * bufferMargin) <= targetArea;
}

// Half-size pixels keep the full-size framing (device pixels per unit) and
// spend those device pixels on finer buffer pixels. PPU becomes 16 × s / s½.
export function selectWorldBuffer(
  deviceWidth: number, deviceHeight: number, targetArea: number, pixelSize: PixelSize,
  scaleOverride?: number, scaleOffset = 0, fitWidth?: number,
) {
  const pixel = selectPixelBuffer(deviceWidth, deviceHeight, targetArea, scaleOverride, scaleOffset, fitWidth);
  if (pixelSize === "full") return { ...pixel, pixelsPerUnit };

  const scale = Math.max(1, Math.round(pixel.scale / 2));
  return {
    scale,
    width: Math.ceil(deviceWidth / scale) + 2 * bufferMargin,
    height: Math.ceil(deviceHeight / scale) + 2 * bufferMargin,
    pixelsPerUnit: pixelsPerUnit * pixel.scale / scale,
  };
}

export function worldToBuffer(units: number, ppu = pixelsPerUnit) {
  return units * ppu;
}

export function bufferToWorld(pixels: number, ppu = pixelsPerUnit) {
  return pixels / ppu;
}

// Coordinates are world-space distances along the camera's right and up axes.
export function snapCamera(right: number, up: number, ppu = pixelsPerUnit) {
  const x = worldToBuffer(right, ppu);
  const y = worldToBuffer(up, ppu);
  return { x: x - Math.round(x), y: y - Math.round(y) };
}

export function blitOrigin(deviceSize: number, bufferSize: number, scale: number, remainder: number) {
  // Keep the blocks on device-pixel boundaries even when the crop is uneven.
  return Math.round((deviceSize - bufferSize * scale) / 2 - remainder * scale);
}
