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

// The room spans x ±5.25 and z ±3.75 inside the walls; the door opens at x 0.9–2.4 on +z.
// Workstation on the left wall, lounge in the middle, stove under the chimney at the back right.
// The right side and the front left stay open for later pieces.
export const cabinInterior: readonly CabinFurnishing[] = [
  { model: "desk", at: [-4.66, floor, 0.48], yaw: quarterTurn },
  { model: "computer", at: [-4.72, desktop, 0.78], yaw: quarterTurn },
  { model: "documents", at: [-4.68, desktop, -0.45], yaw: quarterTurn },
  { model: "lamp", at: [-4.87, desktop, 1.56], yaw: quarterTurn },
  { model: "chair", at: [-4.1, floor, 0.85], yaw: -quarterTurn - 0.15 },
  { model: "bookshelf", at: [-4.86, floor, -2.55], yaw: quarterTurn },
  { model: "photo_frames", at: [-5.18, 1.48, 2.7], yaw: quarterTurn, wall: "nx" },
  { model: "rug", at: [0.2, floor + 0.003, -0.6] },
  { model: "coffee_table", at: [0.1, coffeeTableBase, -0.75] },
  { model: "notebook", at: [-0.25, coffeeTabletop, -0.6], yaw: 0.17 },
  { model: "armchair", at: [1.1, floor, -1.94], yaw: -0.17 },
  { model: "side_table", at: [2.6, floor, -1.7] },
  { model: "phone", at: [2.6, sideTabletop, -1.68], yaw: -0.18 },
  { model: "wall_surfboards", at: [0.2, 0.91, -3.68], wall: "nz" },
  { model: "wall_frame", at: [2.6, 2.06, -3.69], wall: "nz" },
  { model: "wood_stove", at: [4.72, floor, -3.27], yaw: -0.12 },
  { model: "suitcase", at: [4.81, floor, 2.84], yaw: -quarterTurn + 0.16 },
  { model: "porch_planter", at: [-4.2, floor, 3.15], yaw: 0.55 },
  { model: "porch_planter", at: [-2.3, floor, -3.1], yaw: -0.65 },
];
