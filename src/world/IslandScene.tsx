"use client";

import { useThree } from "@react-three/fiber";
import { lazy, Suspense, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Vector3 } from "three";
import { usePlayerStore } from "../state/playerStore";
import { useWorldStore } from "../state/worldStore";
import { useWorldModels } from "./assets/useWorldModels";
import { createColliderIndex } from "./collision/colliders";
import { resolveMovement } from "./collision/resolve";
import { CameraRig } from "./engine/CameraRig";
import { bindArrivalSkip, bindInput, type WorldInput } from "./engine/input";
import type { InputIntent } from "./engine/inputIntent";
import { qualityTiers, type QualityTier } from "./engine/quality";
import { useSceneFrame } from "./engine/stage";
import { Ambience } from "./environment/Ambience";
import { footholdAt, type Footing } from "./environment/footsteps";
import { Soundscape } from "./environment/Soundscape";
import { Sky } from "./environment/Sky";
import { Sun } from "./environment/Sun";
import { clusterLamps, emissivePositions, registerLamps } from "./environment/nightLights";
import { goldenHour, islandExploreFar, type TimeOfDayPreset } from "./environment/timeOfDay";
import { registerWeather, weatherAt, weatherStates, type Weather, type WeatherName } from "./environment/weather";
import { Fauna } from "./fauna/Fauna";
import { gameKit } from "./gameKit";
import { castleReach, eggs } from "./interaction/eggs";
import { useIslandPins } from "./interaction/useIslandPins";
import { useLocationInteractions } from "./interaction/useLocationInteractions";
import { useMenuTravel } from "./interaction/useMenuTravel";
import {
  beach, bridge, cabin, cabinPropModels, campsite as campsiteLayout, campsiteModels, easterEggModels, easterEggs,
  headlandModels, islandGround,
  ambientPlaces, islandRivers, islandSpawn, landmarkSpawn, placeLandmarkPlants, scatterFootprints,
} from "./layout/world";
import { prepareBeach, type SurfSite } from "./locations/beach";
import { OutdoorProps, prepareBridge, prepareOutdoorProps } from "./locations/Bridge";
import { Cabin, prepareCabin } from "./locations/Cabin";
import { prepareHeadland } from "./locations/headland";
import { prepareSite } from "./locations/site";
import { animateLiftChairs, prepareSkiLift, skiLiftModels } from "./locations/skiLiftSite";
import { prepareTrails, trailModels } from "./locations/trails";
import { useAtlas } from "./materials/atlas";
import { createWorldMaterial, setWorldLighting } from "./materials/worldMaterial";
import { Player } from "./player/Player";
import { playerRadius } from "./player/controller";
import { InstancedProps } from "./props/InstancedProps";
import { bakeHeightField } from "./terrain/heightField";
import { islandDef, type TerrainPoint } from "./terrain/islandDef";
import { plantPathEdges } from "./terrain/pathEdges";
import { plantRiverBanks } from "./terrain/riverBanks";
import { buildScatter } from "./terrain/scatter";
import { placeSeaStackRocks } from "./terrain/seaStacks";
import { Terrain } from "./terrain/Terrain";
import { Ocean } from "./water/Ocean";
import { River } from "./water/River";
import { createSeaClock } from "./water/seaClock";
import { createSurfBreak, emptySurfPoint } from "./water/surfBreak";

const fixedModels = [cabin.model, beach.model, bridge.model, "character"];
// The cabin takes the trailing files in `cabinPropModels` order.
const siteModels = [...new Set([
  ...campsiteModels, ...headlandModels, ...skiLiftModels, ...trailModels, ...easterEggModels,
])];
const modelNames = [...fixedModels, ...siteModels, ...cabinPropModels];
const campsiteSolid = new Set(["campervan", "tent"]);
const noSolid = new Set<string>();
const urls = modelNames.map((name) => `/assets/gen/models/${name}.glb`);
const GameScene = lazy(() => import("../games/GameScene").then((module) => ({ default: module.GameScene })));

type Pickups = ReturnType<typeof prepareOutdoorProps>["pickups"];

/** Knocks the sandcastle over when the player walks into it, and shows the stage of its rebuilding. */
function showSandcastle(pickups: Pickups, at: Vector3) {
  const now = performance.now() / 1000;
  const { arrival, game, interior } = useWorldStore.getState();
  const { position } = usePlayerStore.getState();
  eggs.walk(now, arrival === "landed" && !game && !interior && Math.hypot(position.x - at.x, position.z - at.z) < castleReach);
  const stage = eggs.castle(now);
  pickups.set("castle", stage !== "standing");
  pickups.set("castle_half", stage !== "half");
  pickups.set("castle_ruin", stage !== "ruin");
}

// Each visit runs its own weather cycle.
const visitSeed = () => Math.floor(Math.random() * 0x7fffffff);

export function IslandScene({ quality, reducedMotion, preset = goldenHour, overview, flightPreview, scaleOverride, atCabin, door, start, initialYaw, initialPitch, weather: heldWeather, onInput }: {
  quality: QualityTier;
  reducedMotion: () => boolean;
  preset?: TimeOfDayPreset;
  overview?: boolean;
  flightPreview?: number;
  scaleOverride?: number;
  atCabin?: boolean;
  door?: "inside" | "outside";
  start?: TerrainPoint;
  initialYaw?: number;
  initialPitch?: number;
  /** Holds one weather in place of the cycle (the lab's `?weather=`). */
  weather?: WeatherName;
  onInput?: (intent: InputIntent) => void;
}) {
  const canvas = useThree((state) => state.gl.domElement);
  const landed = useWorldStore((state) => state.arrival === "landed");
  const mapping = useWorldStore((state) => Boolean(state.map));
  const startAt = useWorldStore((state) => state.startAt);
  const game = useWorldStore((state) => state.game);
  const [boardTaken, setBoardTaken] = useState(false);
  const [seaClock] = useState(createSeaClock);
  const seaHeight = useRef<((x: number, z: number) => number) | null>(null);
  const bindSeaHeight = useCallback((sample: typeof seaHeight.current) => { seaHeight.current = sample; }, []);
  const input = useRef<WorldInput>(null);
  const development = process.env.NODE_ENV === "development";
  const [weatherSeed] = useState(visitSeed);
  // One weather object read each frame by the sun, sky, sea, rain and post pass (10.4).
  const weather = useMemo<Weather>(() => ({ overcast: 0, rain: 0 }), []);
  const weatherClock = useRef(0);
  useLayoutEffect(() => registerWeather(weather), [weather]);
  useSceneFrame((_, delta) => {
    // The home overview's sea must match the page's `--mw-ocean` around it, so the weather starts on landing.
    if (useWorldStore.getState().arrival === "landed") weatherClock.current += Math.min(delta, 0.1);
    Object.assign(weather, development && heldWeather ? weatherStates[heldWeather] : weatherAt(weatherClock.current, weatherSeed));
  }, -5);

  const atlas = useAtlas();
  const files = useWorldModels(urls);
  const [cabinFile, beachFile, bridgeFile, characterFile] = files;
  const field = useMemo(() => bakeHeightField(islandDef), []);
  // The locations are built around these materials, so a new time of day retints them in place.
  const material = useMemo(() => createWorldMaterial(atlas), [atlas]);
  const cabinMaterial = useMemo(() => createWorldMaterial(atlas, { cutaway: true }), [atlas]);
  // The outdoor props get their own program so roofs above the snow line carry snow. The player keeps `material`.
  const outdoorMaterial = useMemo(() => createWorldMaterial(atlas, { dustLine: islandDef.peak.snowLine }), [atlas]);
  useLayoutEffect(() => {
    const lighting = { swatch: preset.sky.bands[0], shadowTint: preset.shadowTint, glint: preset.glint };
    for (const shared of [material, cabinMaterial, outdoorMaterial]) setWorldLighting(shared, atlas, lighting);
  }, [atlas, material, cabinMaterial, outdoorMaterial, preset]);
  const locations = useMemo(() => {
    const beach = prepareBeach(beachFile.scene, field);
    const bridge = prepareBridge(bridgeFile.scene);
    const scenes = new Map(modelNames.map((name, index) => [name, files[index].scene]));
    const campsite = prepareSite(campsiteLayout.props, scenes, field, campsiteSolid);
    const headland = prepareHeadland(scenes, field);
    const skiLift = prepareSkiLift(scenes, field);
    const trails = prepareTrails(scenes, field);
    const eggSite = prepareSite(easterEggs.props, scenes, field, noSolid);
    const cabinProps = files.slice(fixedModels.length + siteModels.length).map(({ scene }) => scene);
    const outdoor = prepareOutdoorProps(
      [
        beach.model, bridge.model, ...campsite.models, ...headland.models, ...skiLift.models, ...trails.models,
        ...eggSite.models,
      ],
      outdoorMaterial, skiLift.chairs,
    );
    return {
      cabin: prepareCabin(cabinFile.scene, cabinProps, cabinMaterial),
      outdoor,
      moveLift: animateLiftChairs(outdoor.mesh.geometry, outdoor.movingStart, skiLift.loop),
      beach,
      outdoorColliders: [
        ...bridge.colliders, ...campsite.colliders, ...headland.colliders, ...skiLift.colliders,
        ...trails.colliders, ...eggSite.colliders,
      ],
      outdoorCameraBounds: [
        ...bridge.cameraBounds, ...campsite.cameraBounds, ...headland.cameraBounds, ...skiLift.cameraBounds,
      ],
      scatterFootprints: [...trails.scatterFootprints, ...skiLift.scatterFootprints],
      campfire: campsite.anchor("campfire", "fx_campfire"),
      lamp: headland.lamp,
      cottageChimney: headland.chimney,
      sandcastle: eggSite.anchor("sandcastle", "ix_sandcastle"),
    };
  }, [cabinFile, beachFile, bridgeFile, files, cabinMaterial, outdoorMaterial, field]);
  useSceneFrame((_, delta) => {
    locations.moveLift(delta, reducedMotion());
    locations.outdoor.pickups.set("surfboard", boardTaken && game === "surf");
    showSandcastle(locations.outdoor.pickups, locations.sandcastle);
    locations.outdoor.pickups.flush();
  });
  const cameraBounds = useMemo(() => [...locations.cabin.buildings, ...locations.outdoorCameraBounds], [locations]);
  useLayoutEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => () => cabinMaterial.dispose(), [cabinMaterial]);
  useLayoutEffect(() => () => outdoorMaterial.dispose(), [outdoorMaterial]);
  useLayoutEffect(() => () => {
    locations.cabin.dispose();
    locations.outdoor.mesh.geometry.dispose();
  }, [locations]);

  const placements = useMemo(() => {
    const landmarkPlants = placeLandmarkPlants(field);
    const bankPlants = plantRiverBanks(islandDef, field);
    const stackRocks = placeSeaStackRocks(islandDef, field);
    const vergePlants = plantPathEdges(islandDef, field, [
      ...locations.cabin.colliders, ...locations.beach.colliders, ...locations.outdoorColliders, ...locations.scatterFootprints,
    ]);
    // Each batch draws a prefix by rank on the lower tiers, so keep one sorted order.
    return [
      ...landmarkPlants,
      ...bankPlants,
      ...stackRocks,
      ...vergePlants,
      ...buildScatter(islandDef, field, [
        ...locations.cabin.colliders,
        ...locations.beach.colliders,
        ...locations.outdoorColliders,
        ...locations.scatterFootprints,
        ...scatterFootprints(landmarkPlants, 1),
        ...scatterFootprints(bankPlants, 1),
        ...scatterFootprints(stackRocks, 1),
        ...scatterFootprints(vergePlants, 1),
      ]),
    ].sort((a, b) => a.rank - b.rank);
  }, [field, locations]);
  const life = useMemo(() => ambientPlaces(field, placements), [field, placements]);
  const footing = useMemo<Footing>(() => (x, z, feet) =>
    footholdAt(field, islandDef.beach.southness, (wetX, wetZ) => islandRivers.surfaceAt(wetX, wetZ), x, z, feet), [field]);
  const spawn = useMemo(() => {
    if (startAt) return landmarkSpawn(field, startAt.id, startAt.at);
    if (!development) return islandSpawn(field);
    return door ? locations.cabin.doorSpawns[door] : islandSpawn(field, atCabin, start);
  }, [startAt, development, door, locations, field, atCabin, start]);
  useIslandPins(field);
  const density = qualityTiers[quality].scatterDensity;
  const fixedColliders = useMemo(() => [
    ...locations.cabin.colliders, ...locations.cabin.furnitureColliders, ...locations.outdoorColliders,
    ...scatterFootprints(placements, density),
  ], [locations, placements, density]);
  const world = useMemo(() => ({
    sampleGround: islandGround(field), nearby: createColliderIndex([...fixedColliders, ...locations.beach.colliders]),
  }), [field, fixedColliders, locations]);
  const surfSite = useMemo<SurfSite | undefined>(() => {
    if (game !== "surf") return;
    const anchor = locations.outdoor.interactables.find(({ id }) => id === "surfboard");
    if (!anchor) throw new Error("The beach gear is missing its surfboard anchor");
    const { x, z } = anchor.position;
    const waves = createSurfBreak(islandDef.surf, field.surfaceHeightAt);
    const point = emptySurfPoint();
    const nearby = createColliderIndex([...fixedColliders, ...locations.beach.withoutSurfboard]);
    return {
      rack: { x, z, facing: Math.PI }, material, setBoardTaken,
      water: {
        bounds: waves.def.area,
        lineup: waves.def.lineup,
        peakX: waves.def.peak[0],
        ground: field.surfaceHeightAt,
        setCrests: (x, z) => waves.setCrests(seaClock.read(), x, z),
        waveSpeed: () => waves.def.speed * seaClock.rate(),
        waveRate: seaClock.rate,
        sea: (x, z) => {
          waves.sample(seaClock.read(), x, z, point);
          point.lift = seaHeight.current?.(x, z) ?? point.lift;
          return point;
        },
        walk: (from, movement, allows) => resolveMovement(from, movement, playerRadius, nearby, allows),
      },
    };
  }, [game, locations, field, fixedColliders, material, seaClock]);
  const interactions = useLocationInteractions(locations.cabin, locations.outdoor, world);
  useLayoutEffect(() => {
    if (startAt) interactions.resetForTravel();
  }, [interactions, startAt]);
  useLayoutEffect(() => {
    if (process.env.NODE_ENV === "development" && flightPreview !== undefined) return;
    return bindArrivalSkip(canvas);
  }, [canvas, flightPreview]);
  useLayoutEffect(() => {
    if (!landed || mapping) return;
    const binding = bindInput(canvas, interactions);
    input.current = binding;
    return () => {
      input.current = null;
      binding.dispose();
    };
  }, [canvas, interactions, landed, mapping]);
  const travel = useMenuTravel(locations.cabin.interactables, world, reducedMotion, interactions.resetForTravel);

  const focus = useMemo(() => new Vector3(), []);
  // Every glowing window, lantern and fire becomes a light source for the night (10.3).
  const lamps = useMemo(() => clusterLamps(emissivePositions(
    [locations.cabin.mesh, locations.outdoor.mesh].map(({ geometry }) => ({
      position: geometry.getAttribute("position"), cell: geometry.getAttribute("uv1"),
    })), atlas.emissiveRow,
  )), [atlas.emissiveRow, locations]);
  useLayoutEffect(() => registerLamps(lamps, focus), [focus, lamps]);
  const panOffset = useMemo(() => new Vector3(), []);
  const framing = useMemo(() => development && atCabin && !door ? new Vector3(-1, 2.8, -5.8) : new Vector3(-1.5, 1.8, -1.5),
    [development, atCabin, door]);
  return (
    <>
      <Sky atlas={atlas} preset={preset} weather={weather} quality={quality} reducedMotion={reducedMotion} />
      <Sun preset={preset} weather={weather} focus={focus} updateShadowBatch={locations.outdoor.updateShadow} />
      <Terrain atlas={atlas} field={field} definition={islandDef} preset={preset} />
      <Ocean atlas={atlas} field={field} surf={islandDef.surf} preset={preset} quality={quality} reducedMotion={reducedMotion}
        clock={seaClock} bindHeight={bindSeaHeight} weather={weather} />
      <River atlas={atlas} field={field} rivers={islandRivers} preset={preset} quality={quality}
        reducedMotion={reducedMotion} />
      <InstancedProps atlas={atlas} placements={placements} preset={preset} quality={quality}
        reducedMotion={reducedMotion} fadeNearPlayer interiorFocus={locations.cabin.interiorFocus}
        snowLine={islandDef.peak.snowLine} />
      <Cabin location={locations.cabin} reducedMotion={reducedMotion} />
      <Ambience atlas={atlas} clouds={preset.sky.clouds} fireflies={preset.fireflies} chimney={locations.cabin.chimney} origin={cabin.position} falls={islandRivers.falls}
        campfire={locations.campfire} lamp={locations.lamp} life={life}
        cottageChimney={locations.cottageChimney} footing={footing} reducedMotion={reducedMotion}
        roofFade={locations.cabin.roofFade} weather={weather} rainDrops={qualityTiers[quality].rainDrops}
        snowLine={islandDef.peak.snowLine} />
      <Soundscape campfire={locations.campfire} />
      <OutdoorProps mesh={locations.outdoor.mesh} />
      <Player scene={characterFile.scene} material={material} spawn={spawn} world={world} takenOver={boardTaken && game === "surf"}
        reducedMotion={reducedMotion} input={input} onInput={onInput} resolveIntent={interactions.resolveIntent}
        perform={(player, delta, reduce) => travel.perform(player, delta, reduce) ?? interactions.perform(player, delta, reduce)} />
      <Fauna material={material} heightAt={field.surfaceHeightAt} quality={quality} reducedMotion={reducedMotion} />
      {game && <Suspense>
        <GameScene kit={gameKit} game={game} quality={quality} reducedMotion={reducedMotion} surfSite={surfSite} />
      </Suspense>}
      <CameraRig focus={focus} framingOffset={framing} panOffset={panOffset} reducedMotion={reducedMotion}
        interiorFocus={locations.cabin.interiorFocus}
        interiorFitWidth={cabin.interiorFitWidth}
        travelFocus={travel.focus}
        overview={{
          quality,
          preview: development && overview,
          flightPreview: development ? flightPreview : undefined,
          scaleOverride: development ? scaleOverride : undefined,
        }}
        explore={{
          far: islandExploreFar,
          initialYaw,
          initialPitch,
          buildings: cameraBounds,
          interior: { buildings: locations.cabin.interiorBuildings, distances: cabin.interiorExploreDistances },
          heightAt: (x, z) => Math.max(0, field.surfaceHeightAt(x, z), islandRivers.surfaceAt(x, z) ?? 0),
          input,
        }} />
    </>
  );
}
