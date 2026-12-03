import { describe, expect, it } from "vitest";
import { measureTouchPair, readCameraGesture, readExplorePinch } from "./cameraGesture";

const start = measureTouchPair({ x: 10, y: 20 }, { x: 110, y: 20 });

describe("diorama gestures", () => {
  it("ignores translation, small moves and coincident contacts", () => {
    const translated = measureTouchPair({ x: 43, y: 64 }, { x: 143, y: 64 });
    expect(readCameraGesture(start, translated)).toBeNull();
    expect(readCameraGesture(start, { angle: 0.1, span: 111 })).toBeNull();
    expect(readCameraGesture(start, { angle: 0, span: 0 })).toBeNull();
  });

  it("picks one zoom direction for a pinch or spread", () => {
    expect(readCameraGesture(start, { angle: 0.1, span: 70 })).toEqual({ zoom: -1 });
    expect(readCameraGesture(start, { angle: -0.1, span: 130 })).toEqual({ zoom: 0 });
  });

  it("picks the stronger gesture and handles the angle wrap", () => {
    expect(readCameraGesture(start, { angle: -0.8, span: 128 })).toEqual({ rotate: -1 });
    expect(readCameraGesture({ angle: 3, span: 100 }, { angle: -2.7, span: 102 })).toEqual({ rotate: 1 });
  });
});

describe("explore pinch", () => {
  it("uses only the span and ignores coincident contacts", () => {
    expect(readExplorePinch(start, { angle: 2, span: 111 })).toBeNull();
    expect(readExplorePinch(start, { angle: 2, span: 70 })).toBe(-1);
    expect(readExplorePinch(start, { angle: -2, span: 130 })).toBe(0);
    expect(readExplorePinch(start, { angle: 0, span: 0 })).toBeNull();
  });
});
