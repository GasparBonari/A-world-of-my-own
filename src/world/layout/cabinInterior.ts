export type CabinWall = "nx" | "px" | "nz" | "pz";

type CabinFurnishing = {
  model: string;
  at: readonly [number, number, number];
  yaw?: number;
  wall?: CabinWall;
};

const floor = 0.5;
const desktop = floor + 0.95;
const coffeeTableBase = floor + 0.06;
const coffeeTabletop = coffeeTableBase + 0.64;
const sideTabletop = floor + 0.78;
const quarterTurn = Math.PI / 2;

export const cabinInterior: readonly CabinFurnishing[] = [
  { model: "desk", at: [-2.96, floor, 0.48], yaw: quarterTurn },
  { model: "computer", at: [-3.02, desktop, 0.78], yaw: quarterTurn },
  { model: "documents", at: [-2.98, desktop, -0.45], yaw: quarterTurn },
  { model: "lamp", at: [-3.17, desktop, 1.56], yaw: quarterTurn },
  { model: "chair", at: [-2.4, floor, 0.85], yaw: -quarterTurn - 0.15 },
  { model: "bookshelf", at: [-3.16, floor, -1.69], yaw: quarterTurn },
  { model: "rug", at: [0.07, floor + 0.003, 0.1] },
  { model: "coffee_table", at: [-0.02, coffeeTableBase, -0.05] },
  { model: "notebook", at: [-0.37, coffeeTabletop, 0.1], yaw: 0.17 },
  { model: "side_table", at: [2.78, floor, -0.11] },
  { model: "phone", at: [2.78, sideTabletop, -0.09], yaw: -0.18 },
  { model: "wall_surfboards", at: [0.57, 0.91, -2.48], wall: "nz" },
  { model: "world_map", at: [2.12, 1.96, -2.49], wall: "nz" },
  { model: "photo_frames", at: [-3.48, 1.48, 2.03], yaw: quarterTurn, wall: "nx" },
  { model: "armchair", at: [0.98, floor, -1.24], yaw: -0.17 },
  { model: "wood_stove", at: [3.02, floor, -2.07], yaw: -0.12 },
  { model: "suitcase", at: [3.11, floor, 1.64], yaw: -quarterTurn + 0.16 },
  { model: "porch_planter", at: [-0.36, floor, 1.94], yaw: 0.55 },
  { model: "porch_planter", at: [-1.35, floor, -1.84], yaw: -0.65 },
];
