const pixelsPerUnit = 16;
const bufferMargin = 1;
const minimumScale = 2;

export function selectPixelBuffer(deviceWidth: number, deviceHeight: number, targetArea: number, scaleOverride?: number) {
  const fittedScale = Math.round(Math.sqrt(deviceWidth * deviceHeight / targetArea));
  const scale = scaleOverride !== undefined && Number.isSafeInteger(scaleOverride)
    ? Math.max(minimumScale, Math.min(scaleOverride, Math.max(deviceWidth, deviceHeight)))
    : Math.max(minimumScale, fittedScale);

  return {
    scale,
    width: Math.ceil(deviceWidth / scale) + 2 * bufferMargin,
    height: Math.ceil(deviceHeight / scale) + 2 * bufferMargin,
  };
}

export function worldToBuffer(units: number) {
  return units * pixelsPerUnit;
}

export function bufferToWorld(pixels: number) {
  return pixels / pixelsPerUnit;
}

// Coordinates are world-space distances along the camera's right and up axes.
export function snapCamera(right: number, up: number) {
  const x = worldToBuffer(right);
  const y = worldToBuffer(up);
  return { x: x - Math.round(x), y: y - Math.round(y) };
}

export function blitOrigin(deviceSize: number, bufferSize: number, scale: number, remainder: number) {
  // Keep the blocks on device-pixel boundaries even when the crop is uneven.
  return Math.round((deviceSize - bufferSize * scale) / 2 - remainder * scale);
}
