# A World of My Own — Model Brief

How every 3D model is made. It applies to agents (Codex, Claude Code) and to
humans. Models are **TypeScript generator modules** in `art/models/` that use
the shared helper library `art/lib/mw`. The build turns them into GLB files.
Nobody hand-edits a GLB, and no modelling software is required.

Read [ART_DIRECTION.md](ART_DIRECTION.md) first (palette, shape language,
scale). Technical background: [ARCHITECTURE.md → Asset pipeline](ARCHITECTURE.md#asset-pipeline-art-scripts).

## 1. The request

A model request (from the owner or a roadmap step) gives:

| Field | Example |
|---|---|
| name | `lighthouse` (snake_case, unique) |
| description | "Round stone lighthouse, red and white bands, balcony and lamp room on top" |
| size | ~3 × 3 footprint, 10 tall |
| category | `building` (sets the budget, see §6) |
| reference | `docs/art-references/lighthouse.png` (optional) |
| special nodes | `ix_lighthouse_door`, `fx_lamp`, `col_circle` |

If something essential is missing (size, purpose), make a sensible choice
within ART_DIRECTION and state it in your summary.

## 2. Process

1. Write `art/models/<module>.ts` exporting `build(p): ModelNode` (template in
   §8). Read params with defaults (`p.length ?? 1.8`).
2. Register it in `art/models/manifest.ts`:
   `{ name: "lighthouse", module: "lighthouse", category: "building", params: {} }`.
   Variants reuse a module with different params (`tree_pine_a`, `tree_pine_b`).
3. Run `npm run assets -- lighthouse`. It runs the generator, validates the
   result, optimises it and writes `public/assets/gen/models/lighthouse.glb`.
4. **Look at it in-game:** run `npm run dev`, open `/lab?model=lighthouse`
   (`&spin=1` rotates the model in 90° steps to see every side), and capture it with
   `npm run shot -- "/lab?model=lighthouse"`. Compare with the request, the
   reference and ART_DIRECTION (silhouette, proportions, palette use,
   minimum feature size). Iterate until it's right. This is the real test:
   details vanish at 16 px per unit. Before the lab exists in 1.1, review the
   generated GLB directly in a browser preview at 16 px per unit.
5. In your summary: the screenshot path, triangle count vs budget, and any
   choices you made.

Validation failing means the model doesn't ship. Fix the generator, not the
validator (unless the rule is wrong, in which case change it in the docs first).

## 3. Conventions

| Rule | Value |
|---|---|
| Units | 1 unit = 1 m = 16 px |
| Axes | three.js / glTF: **Y up**, **front faces +Z** (toward the camera). No conversion anywhere. |
| Visible sides | **All four, plus undersides.** The default view sees the front (+Z) and right (+X), but visitors rotate the camera in 90° steps and can walk around in the third-person explore camera. Finish every side; the front can be the richest, and backs still get detail (a window, a woodpile, a back door). Overhangs, porch ceilings and canopies are closed and coloured underneath. |
| Origin | Ground-level centre of the footprint (`min y = 0`), except decals. |
| `at` | Box, cylinder, cone and prism are placed by their **base centre** `[x, y_bottom, z]`. Extruded polygons and custom meshes use the supplied local coordinates. `size` is `[width x, height y, depth z]`. |
| Shading | Flat by default (the lib writes per-face normals). Organic shapes (leaf clumps, bushes, boulders, fronds) call `smooth()` so they read round (ART_DIRECTION → Shape language). |
| Geometry | Closed where visible, normals outward, no zero-area faces, ≥ 0.01 gap between coplanar surfaces (no z-fighting). |
| Detail | Minimum feature 0.125, prefer ≥ 0.25. Cylinders 6–8 sides (12 for big round features). |
| Colour | **Only** through `color:` / `paint()` / `tile()` with palette names, which TypeScript checks against the palette. No materials, vertex colours or images. |
| Randomness | Only from `rng(p.seed ?? 1)`. Same params, byte-identical GLB. |
| Names | Visual meshes: descriptive (`walls`, `roof_left`). Special nodes: prefixes in §5. Names are unique within a model. |

## 4. Helper library (`art/lib/mw`)

Generators use `art/lib/mw` and plain math. The beach gear shares its
shortboard generator with the carried model. `world_map` reads the country
outlines in `art/maps/world.svg` (ARCHITECTURE D88). The library owns
geometry, UVs, the single `world` material, naming and the GLB document. It
uses three.js geometry classes in Node and writes with `@gltf-transform/core`.
The API (built in roadmap step 0.6; keep this section in sync):

```ts
import {
  model, group, box, cylinder, cone, strut, sphere, prism, extrude, mesh,
  paint, tile, smooth, array, jitter, merge, rng,
  interact, pickup, colliderBox, colliderCircle, cutaway, zone, fx, spawn, joint,
  type Params, type ModelNode,
} from "../lib/mw";

// Hierarchy: the first argument is always the parent
const root = model("cabin");                                  // root node at the origin
const g = group(root, "porch", { at: [0, 0, 3], rotY: 0 });   // empty node for grouping

// Primitives → return a mesh node
box(parent, "walls", { size: [6, 2.8, 4], at: [0, 0, 0], rotY: 0, color: "log_2" });
cylinder(parent, "post", { radius: 0.12, height: 2.4, sides: 6, at, color });   // radiusTop: tapers it
cone(parent, "pine_top", { radius: 1.4, height: 3, sides: 7, at, color });
strut(parent, "log", { from: [x, y, z], to: [x, y, z], radius: 0.2, sides: 6, roll: 0, color });   // bar between two points
sphere(parent, "clump", { radius: 1.1, squash: 0.86, at, color });   // 32-triangle ball, base at `at`
prism(parent, "roof", { size: [7, 1.6, 5], at, color });      // gable wedge, ridge along X
extrude(parent, "chimney", { polygon: [[x, z], …], height, at, color });
mesh(parent, "custom", { positions: [[x, y, z], …], faces: [[0, 1, 2], …], color });

// Colour & texture: every face ends up with exactly one swatch or tile
paint(node, "roof_3", (f) => f.normal[1] > 0.5);   // swatch on selected faces (all faces without a filter)
tile(node, "shingles", (f) => f.normal[1] > 0.3, { rotate: 0 });   // world-projected, 1 unit = 1 tile
smooth(node, (f) => f.normal[1] > -0.5);           // averaged normals on export (80° crease); survives merge

// Modelling helpers
array(node, { count: 8, offset: [0, 0.3, 0] });    // original plus seven copies
jitter(node, r, 0.03);                             // seeded vertex wobble for a handmade look
merge(parent, "logs", nodes);                      // merge sibling meshes into one
const r = rng(p.seed ?? 1);                        // deterministic: r.next(), r.range(a, b), r.pick(arr)

// Special nodes (see §5)
interact(parent, "computer", { at, radius: 1.2 });          // → ix_computer
pickup(parent, "surfboard", { at, rotY });                 // → pick_surfboard, parent of the carried parts
colliderBox(parent, { at, size: [sx, sz], rotY });          // → col_box (XZ footprint)
colliderCircle(parent, { at, radius });                     // → col_circle
cutaway(node, "roof");                                      // → cut_roof
zone(parent, "interior", { at, size: [sx, sy, sz] });       // → zone_interior
fx(parent, "chimney", { at });                              // → fx_chimney
spawn(parent, "door_outside", { at, facingDeg: 180 });      // → spawn_door_outside
joint(parent, "head", { at });                              // → j_head (characters only)
```

Writing, validation and optimisation happen in `scripts/build-assets.ts`,
never in generators.

Angles are in degrees. Face filters see local-space triangle normals.
`smooth` marks faces. On export, each marked vertex averages the normals of
coincident marked faces within 80°, counting each face plane once. Opposing
faces (both sides of a thin frond) stay sharp. `array` and `merge` keep the
mark. Tile
coordinates project onto the face in model space, including parent transforms.
`array` and `merge` operate on leaf meshes. Merging replaces the sources and
bakes their transforms. Jitter moves coincident vertices together and keeps
vertices on the local base plane at `y = 0`. After editing the palette, run
`npm run palette` to refresh the checked-in swatch type.

## 5. Special nodes

| Node | When | Notes |
|---|---|---|
| `ix_<id>` | Anything the player can interact with | Place at the object's front, at hand height. The location config maps `<id>` to a section or action. |
| `pick_<id>` | Outdoor parts that can be carried | Group the object's geometry and colliders together. Place the matching `ix_<id>` outside this group. |
| `col_box` / `col_circle` | Everything the player shouldn't walk through | Footprints only (2D on XZ). Pass full width and depth as box `size`. The library writes half-extents to node scale. Leave doorways open. |
| `cut_<group>` | Parts hiding an interior | `cut_roof` (always fades) and one group per wall by its outward side: `cut_wall_px`, `cut_wall_nx`, `cut_wall_pz`, `cut_wall_nz`. The runtime fades the two walls facing the camera, whatever the view. Keep each wall's furniture-free inner face clean, since it's the backdrop in other views. Leave the bottom course in an uncut sibling group (`wall_base_<side>`) so a faded wall still outlines the room and its doorway. |
| `zone_<id>` | Trigger volumes | `zone_interior` covers the walkable interior. |
| `fx_<id>` | VFX, light or UI anchors | `fx_chimney`, `fx_window_*`, `fx_campfire`, `fx_lamp`, and the cabin's `fx_door` for the first-visit marker. |
| `spawn_<id>` | Where the player appears | `spawn_door_inside`, `spawn_door_outside`, facing in degrees (0 = +Z). |
| `j_<joint>` | Character joints | Characters only, see §7. |

## 6. Budgets by category

| Category | Max triangles | Max bounding box (x × y × z) | Examples |
|---|---|---|---|
| `small` | 300 | 2 × 2 × 2 | mug, book stack, lamp, bucket |
| `furniture` | 800 | 3 × 3 × 3 | desk, chair, bookshelf, bed |
| `vegetation` | 400 | 6 × 12 × 6 | trees, palms, bushes, rocks (instanced, so keep them lean) |
| `prop` | 1500 | 8 × 8 × 8 | surfboard rack, campfire, bench, boat |
| `building` | 4000 | 16 × 16 × 16 | cabin (with interior), lighthouse |
| `vehicle` | 3000 | 8 × 4 × 4 | campervan |
| `character` | 1200 | 1.2 × 2.2 × 1.2 | the player |
| `decal` | 100 | 8 × 0.2 × 8 | path pieces, rugs, light pools |

Big interiors can be split into the shell (`building`) plus separate furniture
models placed by the location's layout.

## 7. The character

**Segmented rigid parts, no skinning in the source.** Each joint sits exactly
at the pivot and carries its visible part as a mesh child. Other joints are
siblings of that mesh, so each joint inherits the parent pivot's transform.
The runtime merges the parts into one skinned mesh and animates the joints
from TypeScript poses.

```
j_root (ground, between feet)
└─ j_hips
   ├─ hips (mesh)
   ├─ j_spine
   │  ├─ torso (mesh)
   │  ├─ j_head
   │  │  ├─ head (mesh, including hair)
   │  │  └─ face_neutral, face_grin, face_focused (one mesh per expression)
   │  ├─ j_arm_upper_l
   │  │  ├─ arm_upper_l (mesh)
   │  │  └─ j_arm_lower_l
   │  │     ├─ arm_lower_l (mesh)
   │  │     └─ j_hand_l
   │  │        └─ hand_l (mesh)
   │  └─ j_arm_upper_r (mirror)
   ├─ j_leg_upper_l
   │  ├─ leg_upper_l (mesh)
   │  └─ j_leg_lower_l
   │     ├─ leg_lower_l (mesh)
   │     └─ j_foot_l
   │        └─ foot_l (mesh)
   └─ j_leg_upper_r (mirror)
```

- **Rest pose:** standing straight, arms down and slightly out (~10°), facing
  +Z. All joint rotations are zero in the rest pose. `_l` = the character's
  left (−X when facing +Z).
- **Proportions:** total ≈ 1.8. Head (incl. hair) ≈ 0.7. Torso ≈ 0.5.
  Legs ≈ 0.6. Hands and feet slightly oversized.
- The adjacent visible parts overlap around each pivot so no gaps open when
  rotating ±60°. Use the joint sliders in `/lab?model=character` to check the
  extrema, and the low tier for the 16 px/unit framing.
- Colours from `skin`, `hair`, `cloth`, `mustard`, `outline`… per the
  owner's description in ART_DIRECTION → Character. Expression meshes contain
  the painted marks above the cheek plane (eyes = `outline` swatch,
  0.06–0.08 units). The runtime draws one expression at a time under `j_head`.
  The asset triangle budget counts every expression.
- Accessories (`board_surf`, `board_snow`, `laptop`) are separate small models.
  Handheld accessories attach to `j_hand_*`. The snowboard shares the
  rider's outer transform so the boots stay in the bindings when the hips lower.
- Joint names are a contract with `src/world/player/poses`. Don't rename them.

### Fauna pose frames

Use the same generator for all poses of a species. Register each pose as
its own model in the manifest, with a matching origin, scale and +Z front.
In `layout/world.ts`, list the resting pose first, then the moving poses in
cycle order. Repeat a pose name to hold it for several 10 fps frames. `Fauna` loads these as separate geometries and applies the
animal's travel, yaw and lift at the instance level.

## 8. Generator template

```ts
// art/models/bench.ts: wooden bench. Params: length (m), seed.
import { model, box, paint, jitter, colliderBox, interact, rng, type Params } from "../lib/mw";

export function build(p: Params) {
  const r = rng(p.seed ?? 1);
  const length = p.length ?? 1.8;

  const root = model("bench");

  const seat = box(root, "seat", { size: [length, 0.15, 0.45], at: [0, 0.45, 0], color: "wood_2" });
  paint(seat, "wood_3", (f) => f.normal[1] > 0.5);   // lighter top plank
  jitter(seat, r, 0.02);

  for (const side of [-1, 1]) {
    const x = side * (length / 2 - 0.15);
    box(root, side < 0 ? "leg_l" : "leg_r", { size: [0.15, 0.46, 0.4], at: [x, 0, 0], color: "wood_1" });
  }

  colliderBox(root, { at: [0, 0, 0], size: [length, 0.45] });
  interact(root, "bench", { at: [0, 0.6, 0.5], radius: 1 });
  return root;
}
```

## 9. Imported models (third-party or hand-made)

Hand-modelling is optional, and static triangle glTF/GLB models can come in through the same
door, whether it's from Kenney, Quaternius or Poly Pizza, or made by hand in
Blender or Blockbench (both free).

- Third-party: only CC0 or licences that allow use in a public website,
  recorded in `art/LICENSES.md` first. Raw files go in `art/vendor/<pack>/`
  (`raw/` is git-ignored if the licence forbids redistribution).
- Use `const node = await importGltf(parent, "art/vendor/…/file.glb")` in an
  async generator and then call `remapToPalette(node)`. It maps each material's
  base-colour factor to the nearest swatch in sRGB. Source images, vertex
  colours and other material properties are discarded. The importer supports
  ordinary, quantised and meshopt-compressed triangle geometry from the
  default scene (or the first scene). It prefixes source names with `import_`
  so the generator can explicitly add runtime anchors.
- Adjust the imported group's transform to match our units and origin, add
  special nodes, then return the root for normal processing and validation.

## 10. Done checklist

- [ ] `npm run assets -- <name>` passes (validation + budget)
- [ ] Browser screenshot reads well at 16 px per unit from all four sides (`&spin=1`)
- [ ] Silhouette and proportions match the request and reference
- [ ] Only palette swatches and tiles. Warm, calm, with saturation on focal parts.
- [ ] Special nodes present and correctly placed (try them in-game if a location uses the model)
- [ ] Deterministic: two builds give identical bytes
