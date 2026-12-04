import { afterEach, expect, it } from "vitest";
import { useSettingsStore } from "./settingsStore";
import { useWorldStore } from "./worldStore";

afterEach(() => {
  useWorldStore.setState(useWorldStore.getInitialState(), true);
});

it("temporarily selects diorama indoors and restores the active exterior camera", () => {
  const { setCameraMode, setInterior, toggleCameraMode } = useWorldStore.getState();
  const preference = useSettingsStore.getState().preferredCamera;
  setCameraMode("explore");
  setInterior(true);
  setInterior(true);
  toggleCameraMode();
  expect(useWorldStore.getState().cameraMode).toBe("diorama");
  expect(useSettingsStore.getState().preferredCamera).toBe(preference);
  setInterior(false);
  expect(useWorldStore.getState().cameraMode).toBe("explore");
});

it("keeps the exterior diorama view and zoom through a doorway crossing", () => {
  useWorldStore.setState({ view: 3, zoom: -1, zoomAvailable: true });
  const { setInterior, setZoom } = useWorldStore.getState();
  setInterior(true);
  setZoom(0);
  setInterior(false);
  expect(useWorldStore.getState()).toMatchObject({ cameraMode: "diorama", view: 3, zoom: -1 });
});
