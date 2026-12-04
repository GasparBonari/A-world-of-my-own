import { afterEach, expect, it } from "vitest";
import { useSettingsStore } from "./settingsStore";
import { useWorldStore } from "./worldStore";

afterEach(() => {
  useWorldStore.setState(useWorldStore.getInitialState(), true);
  useSettingsStore.setState(useSettingsStore.getInitialState(), true);
});

it("keeps Explore and the current orbit controls through the doorway", () => {
  const { setCameraMode, setInterior } = useWorldStore.getState();
  const preference = useSettingsStore.getState().preferredCamera;
  setCameraMode("explore");
  useWorldStore.setState({ exploreFar: true, orbitButton: 1 });
  setInterior(true);
  expect(useWorldStore.getState()).toMatchObject({ interior: true, cameraMode: "explore", exploreFar: true, orbitButton: 1 });
  expect(useSettingsStore.getState().preferredCamera).toBe(preference);
  setInterior(false);
  expect(useWorldStore.getState()).toMatchObject({ interior: false, cameraMode: "explore", exploreFar: true });
});

it("remembers a camera mode chosen inside the cabin", () => {
  const { setInterior, toggleCameraMode } = useWorldStore.getState();
  setInterior(true);
  toggleCameraMode();
  expect(useWorldStore.getState().cameraMode).toBe("explore");
  setInterior(false);
  expect(useWorldStore.getState().cameraMode).toBe("explore");
  expect(useSettingsStore.getState().preferredCamera).toBe("explore");
});

it("keeps the exterior diorama view and zoom through a doorway crossing", () => {
  useWorldStore.setState({ view: 3, zoom: -1, zoomAvailable: true });
  const { setInterior, setZoom } = useWorldStore.getState();
  setInterior(true);
  setZoom(0);
  setInterior(false);
  expect(useWorldStore.getState()).toMatchObject({ cameraMode: "diorama", view: 3, zoom: -1 });
});

it("accepts menu travel requests only once the world renders", () => {
  const { travelTo } = useWorldStore.getState();
  useWorldStore.setState({ status: "loading" });
  travelTo("skills");
  expect(useWorldStore.getState().travelTarget).toBeNull();
  useWorldStore.setState({ status: "ready" });
  travelTo("contact");
  expect(useWorldStore.getState().travelTarget).toBe("contact");
});
