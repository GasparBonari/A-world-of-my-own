import type { Params } from "../lib/mw";
import type { ModelCategory } from "../../scripts/validateGlb";
import { kickerSizes } from "../../src/games/snowboard/kickerProfile";
import { bridgeDimensions } from "../../src/world/locations/bridgeGround";
import { signpostLayout } from "../../src/world/locations/signposts";
import { fenceFrame, trailFences } from "../../src/world/locations/trailFences";
import { stepProfile, trailFlights } from "../../src/world/locations/trailSteps";
import { skiLift, skiLiftLayout } from "../../src/world/locations/skiLift";
import { bakeHeightField } from "../../src/world/terrain/heightField";
import { islandDef } from "../../src/world/terrain/islandDef";

type ModelEntry = {
  name: string;
  module: string;
  category: ModelCategory;
  params: Params;
};

const { deckHeights, ...bridgeParams } = bridgeDimensions;
// The steps follow the baked terrain, so the runtime derives the same profile from the same field.
const field = bakeHeightField(islandDef);
const flights = trailFlights(islandDef.paths).map((flight): ModelEntry => {
  const { treads } = stepProfile(flight, (x, z) => field.surfaceHeightAt(x, z));
  return { name: flight.name, module: "trail_steps", category: "building", params: {
    width: flight.width, treads: treads.length,
    ...Object.fromEntries(treads.flatMap(({ start, end, height, bottom }, index) => [
      [`start${index}`, start], [`end${index}`, end], [`height${index}`, height], [`bottom${index}`, bottom],
    ])),
  } };
});
const fences = trailFences(islandDef, (x, z) => field.surfaceHeightAt(x, z)).map((fence): ModelEntry => ({
  name: fence.name, module: "trail_fence", category: "building", params: fenceFrame(fence).params,
}));
const signposts = signpostLayout(islandDef).map(({ name }, post): ModelEntry => ({
  name, module: "signpost", category: "prop", params: { post },
}));

// Each pylon is generated at the height the lift layout computes from the same terrain.
const liftPylons = skiLiftLayout((x, z) => field.surfaceHeightAt(x, z)).pylons;
const { gauge, stationCable, chairDrop } = skiLift;

const faunaModels = [
  ["crab", "small", "scuttle_left", "scuttle_right"],
  ["rabbit", "small", "bound", "tuck"],
  ["deer", "prop", "gallop_extend", "gallop_gather"],
  ["mountain_goat", "prop", "leap", "land"],
  ["dolphin", "prop", "stroke_up", "stroke_down"],
  // More sea life (10.6): pose −1 and 1 are the flipper strokes and the wing beats.
  ["sea_turtle", "small", "stroke_forward", "stroke_back"],
  ["ray", "small", "beat_down", "beat_up"],
] as const;

export const manifest: readonly ModelEntry[] = [
  { name: "bench", module: "bench", category: "prop", params: {} },
  { name: "beach_gear", module: "beach_gear", category: "prop", params: {} },
  ...faunaModels.flatMap(([module, category, first, second]): ModelEntry[] => [
    { name: module, module, category, params: {} },
    { name: `${module}_${first}`, module, category, params: { pose: -1 } },
    { name: `${module}_${second}`, module, category, params: { pose: 1 } },
  ]),
  // Sea traffic (7d.4): one boat, and a whale whose poses follow a surfacing.
  { name: "sailboat", module: "sailboat", category: "prop", params: {} },
  ...["", "_rise", "_spout", "_dive"].map((suffix, pose): ModelEntry => ({
    name: `whale${suffix}`, module: "whale", category: "prop", params: { pose },
  })),
  { name: "bridge", module: "bridge", category: "building", params: {
    ...bridgeParams, deckPoints: deckHeights.length,
    ...Object.fromEntries(deckHeights.map((height, index) => [`height${index}`, height])),
  } },
  { name: "cabin", module: "cabin", category: "building", params: {} },
  { name: "rain_barrel", module: "rain_barrel", category: "small", params: {} },
  // Easter eggs (10.8).
  { name: "bottle", module: "bottle", category: "small", params: {} },
  { name: "troll_sign", module: "troll_sign", category: "small", params: {} },
  { name: "sandcastle", module: "sandcastle", category: "small", params: {} },
  { name: "lighthouse", module: "lighthouse", category: "building", params: {} },
  { name: "keeper_house", module: "keeper_house", category: "building", params: {} },
  { name: "rail_fence", module: "keeper_house", category: "prop", params: { kind: 1 } },
  ...flights,
  ...fences,
  ...signposts,
  { name: "ski_lift_station", module: "ski_lift_station", category: "building", params: { gauge, cable: stationCable } },
  { name: "ski_lift_station_top", module: "ski_lift_station", category: "building", params: {
    gauge, cable: stationCable, top: 1,
  } },
  ...liftPylons.map(({ height }, index): ModelEntry => ({
    name: `ski_lift_pylon_${index}`, module: "ski_lift_pylon", category: "building", params: { height, gauge },
  })),
  { name: "ski_lift_chair", module: "ski_lift_chair", category: "furniture", params: { drop: chairDrop } },
  { name: "ski_lift_cable", module: "ski_lift_cable", category: "small", params: {} },
  // Snowboard run props (8.4b). The run reuses the island's pines and rocks.
  { name: "slalom_gate_red", module: "slalom_gate", category: "small", params: {} },
  { name: "slalom_gate_blue", module: "slalom_gate", category: "small", params: { tint: 1 } },
  { name: "course_flag", module: "course_flag", category: "small", params: {} },
  { name: "course_pickup", module: "course_pickup", category: "small", params: {} },
  { name: "kicker", module: "kicker", category: "prop", params: {} },
  { name: "kicker_big", module: "kicker", category: "prop", params: kickerSizes.kicker_big },
  { name: "finish_arch", module: "finish_arch", category: "building", params: { span: 12 } },
  { name: "campervan", module: "campervan", category: "vehicle", params: {} },
  { name: "tent", module: "tent", category: "prop", params: {} },
  { name: "campfire", module: "campfire", category: "prop", params: {} },
  { name: "log_seat", module: "camp_gear", category: "prop", params: {} },
  { name: "camp_crates", module: "camp_gear", category: "prop", params: { kind: 1 } },
  { name: "desk", module: "desk", category: "furniture", params: {} },
  { name: "chair", module: "chair", category: "furniture", params: {} },
  { name: "computer", module: "computer", category: "small", params: {} },
  { name: "bookshelf", module: "bookshelf", category: "furniture", params: {} },
  { name: "notebook", module: "desk_items", category: "small", params: {} },
  { name: "documents", module: "desk_items", category: "small", params: { kind: 1 } },
  { name: "phone", module: "desk_items", category: "small", params: { kind: 2 } },
  { name: "wall_surfboards", module: "wall_surfboards", category: "prop", params: {} },
  { name: "world_map", module: "cabin_wall_art", category: "small", params: {} },
  { name: "photo_frames", module: "cabin_wall_art", category: "small", params: { photos: 1 } },
  { name: "rug", module: "rug", category: "decal", params: {} },
  { name: "lamp", module: "lamp", category: "small", params: {} },
  { name: "coffee_table", module: "cabin_tables", category: "furniture", params: {} },
  { name: "side_table", module: "cabin_tables", category: "furniture", params: { side: 1 } },
  { name: "armchair", module: "cabin_lounge", category: "furniture", params: {} },
  { name: "wood_stove", module: "cabin_lounge", category: "furniture", params: { kind: 1 } },
  { name: "suitcase", module: "cabin_lounge", category: "small", params: { kind: 2 } },
  { name: "tree_pine", module: "tree_pine", category: "vegetation", params: {} },
  { name: "tree_pine_spire", module: "tree_pine", category: "vegetation", params: { spire: 1, height: 7.8, seed: 26 } },
  { name: "tree_broadleaf", module: "tree_broadleaf", category: "vegetation", params: {} },
  { name: "tree_broadleaf_tall", module: "tree_broadleaf", category: "vegetation", params: { tall: 1, seed: 31 } },
  { name: "palm", module: "palm", category: "vegetation", params: {} },
  { name: "rock", module: "rock", category: "vegetation", params: {} },
  { name: "rock_round", module: "rock", category: "vegetation", params: { form: 1, seed: 12 } },
  { name: "rock_slab", module: "rock", category: "vegetation", params: { form: 2, seed: 19 } },
  { name: "grass_tuft", module: "grass_tuft", category: "vegetation", params: {} },
  { name: "reed_clump", module: "reed_clump", category: "vegetation", params: {} },
  { name: "rope_fence", module: "rope_fence", category: "prop", params: {} },
  { name: "porch_planter", module: "porch_planter", category: "small", params: {} },
  { name: "meadow_flowers", module: "meadow_flowers", category: "small", params: {} },
  { name: "bush", module: "bush", category: "vegetation", params: {} },
  { name: "bush_flowers_red", module: "bush", category: "vegetation", params: { flowers: 1, seed: 2 } },
  { name: "bush_flowers_gold", module: "bush", category: "vegetation", params: { flowers: 2, seed: 3 } },
  { name: "character", module: "character", category: "character", params: {} },
  { name: "character_snow", module: "character", category: "character", params: { snow: 1 } },
  { name: "character_surf", module: "character", category: "character", params: { surf: 1 } },
  { name: "board_snow", module: "board_snow", category: "small", params: {} },
  { name: "board_surf", module: "board_surf", category: "small", params: {} },
  { name: "cloud_bank", module: "cloud_bank", category: "prop", params: {} },
];
