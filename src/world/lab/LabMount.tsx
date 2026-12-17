"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { useSettingsStore } from "../../state/settingsStore";
import { useWorldStore } from "../../state/worldStore";
import { isQualityTier, type QualityTier } from "../engine/quality";
import { isCharacterExpression, isCharacterPoseName, type CharacterExpression, type CharacterPoseName } from "../player/poses";
import { isSnowboardPoseName, snowboardPoses, type SnowboardPoseName } from "../../games/snowboard/poses";
import { isSurfPoseName, surfPoses, type SurfPoseName } from "../../games/surf/poses";
import { forestCrossing } from "../terrain/islandDef";
import { isTimeOfDayName, timeOfDayPresets, type TimeOfDayName } from "../environment/timeOfDay";
import { isWeatherName } from "../environment/weather";
import { WorldMount } from "../WorldMount";
import { CharacterJointControls } from "./CharacterJointControls";
import characterStyles from "./CharacterJointControls.module.css";
import { readCharacterJointPose } from "./characterJointPreview";
import { HeightMapPreview } from "./HeightMapPreview";
import styles from "./DebugOverlay.module.css";

type LabControls = { cameraControls: ReactNode; touchControls: ReactNode; prompt: ReactNode };
const radians = Math.PI / 180;
const islandStarts = {
  "peak-trail": [-61, 40.3],
  peak: [-50, -22],
  "lift-trail": [-76.4, 5],
  "lift-base": [-80, -12],
  "lift-top": [-60, -39.5],
  // Beside the top station on its flat, outside the roof.
  "top-station": [-54.5, -38.8],
  waterfall: [-15.5, 4],
  bridge: [-15.5, 56.4],
  "bridge-west": [-29.5, 55.25],
  "bridge-top": forestCrossing.center,
  "bridge-bank": [-27, 52],
  "bridge-under": [-22.5, 63],
  campsite: [-86.2, 21.6],
  // Where the beach, porch, forest and headland trails meet, beside the signpost.
  trailhead: [21, 63.5],
  headland: [96, 16],
  lighthouse: [113, 6],
  // On the sea cliff north of the headland, above a cluster of sea stacks.
  "east-cliff": [122, 30],
} as const;
/** A named start, or `x,z` in metres. */
function islandStart(at: string | null): readonly [number, number] | undefined {
  if (!at) return undefined;
  if (at in islandStarts) return islandStarts[at as keyof typeof islandStarts];
  const [x, z] = at.split(",").map(Number);
  return Number.isFinite(x) && Number.isFinite(z) ? [x, z] : undefined;
}
const islandOutlooks = {
  sea: { initialYaw: 168 * radians, initialPitch: 6 * radians },
  peak: { initialYaw: -9 * radians, initialPitch: 5 * radians },
  summit: { initialYaw: 20 * radians, initialPitch: 5 * radians },
  lift: { initialYaw: -29 * radians, initialPitch: 5 * radians },
  // From the top station: down the lift line, and up toward the horn and the shoulder.
  downhill: { initialYaw: 137 * radians, initialPitch: 24 * radians },
  uphill: { initialYaw: -40 * radians, initialPitch: 3 * radians },
  across: { initialYaw: -21 * radians, initialPitch: 9 * radians },
  waterfall: { initialYaw: 33 * radians, initialPitch: 10 * radians },
  bridge: { initialYaw: 90 * radians, initialPitch: 12 * radians },
  "bridge-west": { initialYaw: -90 * radians, initialPitch: 12 * radians },
  "bridge-side": { initialYaw: 216 * radians, initialPitch: 5 * radians },
  "bridge-under": { initialYaw: 180 * radians, initialPitch: 5 * radians },
};

export function LabMount(controls: LabControls) {
  const searchParams = useSearchParams();
  if (searchParams.get("scene") === "heightmap") return <HeightMapPreview />;
  return <WorldLab {...controls} searchParams={searchParams} />;
}

function WorldLab({
  cameraControls,
  touchControls,
  prompt,
  searchParams,
}: LabControls & { searchParams: ReturnType<typeof useSearchParams> }) {
  const [selectedQuality, setSelectedQuality] = useState<QualityTier>();
  const [selectedTime, setSelectedTime] = useState<TimeOfDayName>();
  const model = searchParams.get("model") ?? "bench";
  const scene = searchParams.get("scene");
  const diorama = scene === "diorama";
  const island = scene === "island";
  const arrivalOverview = island && searchParams.get("arrival") === "overview";
  const requestedFlight = searchParams.get("flight")?.trim();
  const progress = requestedFlight ? Number(requestedFlight) : NaN;
  const flightPreview = island && progress >= 0 && progress <= 1 ? progress : undefined;
  const arrivalPreview = arrivalOverview || flightPreview !== undefined;
  const [leftInset, bottomInset] = (searchParams.get("inset") ?? "").split(",").map(Number);
  const cabinInterior = scene === "cabin-interior";
  const at = searchParams.get("at");
  const outlook = searchParams.get("look");
  const islandOutlook = outlook && outlook in islandOutlooks ? islandOutlooks[outlook as keyof typeof islandOutlooks] : undefined;
  const playable = diorama || island;
  const terrain = scene === "terrain";
  const inputPreview = playable && searchParams.get("input") === "1";
  const ready = useWorldStore((state) => state.status === "ready");
  const modelPreview = !playable && !terrain && !cabinInterior;
  const characterPreview = modelPreview && model === "character";
  const snowboardPreview = modelPreview && model === "character_snow";
  const surfPreview = modelPreview && model === "character_surf";
  const rotatePreview = characterPreview || snowboardPreview || surfPreview || cabinInterior;
  const [jointPose, setJointPose] = useState(() => readCharacterJointPose(searchParams));
  const [selectedPose, setSelectedPose] = useState<CharacterPoseName | "joint">();
  const requestedPose = searchParams.get("pose");
  const poseMode = selectedPose ?? (isCharacterPoseName(requestedPose) ? requestedPose : "joint");
  const pose = characterPreview && poseMode !== "joint" ? poseMode : undefined;
  const [selectedSnowboardPose, setSelectedSnowboardPose] = useState<SnowboardPoseName>();
  const snowboardPose = selectedSnowboardPose ?? (isSnowboardPoseName(requestedPose) ? requestedPose : "ride");
  const [selectedSurfPose, setSelectedSurfPose] = useState<SurfPoseName>();
  const surfPose = selectedSurfPose ?? (isSurfPoseName(requestedPose) ? requestedPose : "paddle");
  const [selectedExpression, setSelectedExpression] = useState<CharacterExpression | "auto">();
  const requestedExpression = searchParams.get("expression");
  const expression = selectedExpression ?? (isCharacterExpression(requestedExpression) ? requestedExpression : "auto");
  const requestedFrame = searchParams.get("frame");
  const frame = requestedFrame !== null && /^\d+$/.test(requestedFrame) ? Number(requestedFrame) : NaN;
  const poseFrame = pose && selectedPose === undefined && Number.isSafeInteger(frame) ? frame : undefined;
  const camera = searchParams.get("cam");
  const perspective = camera === "persp";
  const viewFromUrl = ([0, 1, 2, 3] as const)[Number(searchParams.get("view"))] ?? 0;
  const [view, setView] = useState<number>();
  const zoomFromUrl = searchParams.get("zoom") === "out";
  const scale = searchParams.get("scale");
  const scaleOverride = scale?.trim() ? Number(scale) : undefined;
  const requestedQuality = searchParams.get("quality");
  const quality = selectedQuality ?? (isQualityTier(requestedQuality) ? requestedQuality : "medium");
  const requestedTime = searchParams.get("time");
  const timeOfDay = selectedTime ?? (isTimeOfDayName(requestedTime) ? requestedTime : "goldenHour");
  const requestedWeather = searchParams.get("weather");

  const rotate = useCallback((step: number) => {
    setView((current) => ((current ?? viewFromUrl) + step + 4) % 4);
  }, [viewFromUrl]);

  useLayoutEffect(() => {
    if (!playable) return;
    const preference = useSettingsStore.getState().preferredCamera;
    useWorldStore.setState({
      arrival: flightPreview !== undefined ? "flight" : arrivalOverview ? "overview" : "landed",
      arrivalSkipped: false,
      overviewInset: {
        left: Number.isFinite(leftInset) ? Math.max(0, leftInset) : 0,
        bottom: Number.isFinite(bottomInset) ? Math.max(0, bottomInset) : 0,
      },
      view: arrivalPreview ? 0 : viewFromUrl,
      zoom: !arrivalPreview && zoomFromUrl ? -1 : 0,
      exploreFar: !arrivalPreview && zoomFromUrl,
    });
    useWorldStore.getState().setCameraMode(arrivalPreview || camera === "ortho" ? "diorama" : perspective ? "explore" : preference);
    return () => {
      useWorldStore.getState().setCameraMode("diorama");
      useWorldStore.setState({ zoomAvailable: false });
    };
  }, [arrivalOverview, arrivalPreview, bottomInset, camera, flightPreview, leftInset, playable, perspective, viewFromUrl, zoomFromUrl]);

  useEffect(() => {
    if (!rotatePreview) return;
    function keyDown(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLSelectElement) return;
      const key = event.key.toLowerCase();
      if (key === "q" || key === "e") {
        event.preventDefault();
        rotate(key === "q" ? -1 : 1);
      }
    }

    window.addEventListener("keydown", keyDown);
    return () => window.removeEventListener("keydown", keyDown);
  }, [rotatePreview, rotate]);

  if (!playable && !terrain && !cabinInterior && !/^[a-z0-9_]+$/.test(model)) return <p>Invalid model name.</p>;

  return (
    <>
      <WorldMount
        key={playable || terrain || cabinInterior ? `scene:${scene}` : model}
        prompt={island ? prompt : undefined}
        lab={{
          model,
          diorama,
          cabinInterior,
          island: island ? {
            overview: searchParams.get("overview") === "1",
            flightPreview,
            atCabin: at === "cabin",
            door: at === "inside" || at === "outside" ? at : undefined,
            start: islandStart(at),
            weather: isWeatherName(requestedWeather) ? requestedWeather : undefined,
            ...islandOutlook,
          } : undefined,
          terrain: terrain ? { overview: zoomFromUrl, shore: searchParams.get("shore") === "1" } : undefined,
          view: view ?? viewFromUrl,
          grid: searchParams.get("grid") === "1",
          spin: searchParams.get("spin") === "1",
          perspective,
          atlasPreview: searchParams.get("atlas") === "1",
          scaleOverride,
          quality,
          inputPreview,
          grade: searchParams.get("lut") === "identity" ? "identity" : undefined,
          timeOfDay,
          jointPose: characterPreview ? jointPose : undefined,
          pose,
          poseFrame,
          expression: characterPreview && expression !== "auto" ? expression : undefined,
          snowboardPose: snowboardPreview ? snowboardPose : undefined,
          surf: surfPreview ? {
            pose: surfPose,
            frame: selectedSurfPose === undefined && Number.isSafeInteger(frame) ? frame : undefined,
            water: searchParams.get("water") !== "0",
          } : undefined,
        }}
      />
      <label className={`${styles.readout} ${styles.quality}`}>
        Quality
        <select value={quality} onChange={(event) => {
          const value = event.currentTarget.value;
          if (isQualityTier(value)) setSelectedQuality(value);
        }}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      <label className={`${styles.readout} ${styles.timeOfDay}`}>
        Time
        <select value={timeOfDay} onChange={(event) => {
          const value = event.currentTarget.value;
          if (isTimeOfDayName(value)) setSelectedTime(value);
        }}>
          {Object.entries(timeOfDayPresets).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      {characterPreview && (
        <CharacterJointControls
          pose={jointPose}
          mode={poseMode}
          expression={expression}
          onChange={setJointPose}
          onModeChange={setSelectedPose}
          onExpressionChange={setSelectedExpression}
        />
      )}
      {snowboardPreview && (
        <fieldset className={`${styles.readout} ${characterStyles.controls}`}>
          <legend>Snowboard rider</legend>
          <select aria-label="Snowboard pose" value={snowboardPose} onChange={(event) => {
            const value = event.currentTarget.value;
            if (isSnowboardPoseName(value)) setSelectedSnowboardPose(value);
          }}>
            {Object.entries(snowboardPoses).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </fieldset>
      )}
      {surfPreview && (
        <fieldset className={`${styles.readout} ${characterStyles.controls}`}>
          <legend>Surfer</legend>
          <select aria-label="Surf pose" value={surfPose} onChange={(event) => {
            const value = event.currentTarget.value;
            if (isSurfPoseName(value)) setSelectedSurfPose(value);
          }}>
            {Object.entries(surfPoses).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </fieldset>
      )}
      {(rotatePreview || (playable && ready && !arrivalPreview)) && (
        <div
          className={playable ? `${styles.camera} ${styles.dioramaCamera}` : styles.camera}
          role="group"
          aria-label="Lab camera"
        >
          {playable ? cameraControls : (
            <>
              <button type="button" onClick={() => rotate(-1)}>Rotate left (Q)</button>
              <button type="button" onClick={() => rotate(1)}>Rotate right (E)</button>
            </>
          )}
        </div>
      )}
      {playable && ready && !arrivalPreview && <div className={styles.inputTouchControls}>{touchControls}</div>}
    </>
  );
}
