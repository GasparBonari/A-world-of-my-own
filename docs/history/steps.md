# A World of My Own — Finished steps

Every ticked step from [ROADMAP.md](../ROADMAP.md), word for word, phase by
phase. A phase's goal and rules come with its steps. Phases that still have
open steps keep their intro in the roadmap too. New entries arrive when a
phase finishes (ROADMAP → How to use, rule 8).

---

## Phase 0 — Foundation

- [x] **0.1 Tools (owner)**
  - Node ≥ 20.9 (`node --version`). Nothing else is needed to build.

- [x] **0.2 Scaffold**
  - Files: `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`,
    `eslint.config.mjs`, `vitest.config.mts`, `.gitignore`, `.nvmrc`, `.env.example`,
    `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `README.md`,
    `art/LICENSES.md` (font licences)
  - Do:
    - Next.js 16 (App Router, TS strict, ESLint), React 19, Vitest, `tsx`
      (runs the TS scripts). npm. `tsconfig` includes `art/` and `scripts/`.
    - `next.config.ts`: `output: "export"`, `images: { unoptimized: true }`,
      `reactStrictMode: true`. Dev server on port 3010.
    - Scripts: `dev`, `build`, `lint`, `typecheck`, `test`, `gen`, `check`
      (`lint && typecheck && test && build`), with `predev` and `prebuild`
      running `gen`. Until 0.5, `gen` is a no-op script.
    - `globals.css`: `--mw-*` tokens from ART_DIRECTION → UI. Fonts Pixelify
      Sans + Inter via `next/font/google`. List both licences in `art/LICENSES.md`.
    - `.env.example`: `NEXT_PUBLIC_SITE_URL=http://localhost:3010`.
    - `.gitignore`: `node_modules`, `.next`, `out`, `public/assets/gen`, `art/build`, `art/vendor/*/raw`,
      `.env*.local`, Playwright output.
    - `page.tsx`: placeholder hero (name from a constant marked `TODO(owner)`).
    - `README.md`: what it is, requirements, commands, link to AGENTS.md.
  - Accept: `npm run check` passes. `out/index.html` exists. The page shows the
    placeholder with both fonts.

- [x] **0.5 Palette & atlas**
  - Files: `art/palette/palette.json`, `art/palette/tiles/*`,
    `scripts/build-palette.ts`, `scripts/build-palette.test.ts`, `package.json`
  - Do:
    - `palette.json`: every ramp and shade from ART_DIRECTION → Palette, in
      table order.
    - Tiles may be authored as a PNG (palette colours only) **or** as
      `<name>.tile.txt`: 16 lines of 16 chars plus a legend mapping each char
      to a swatch name. Create starter tiles as `.tile.txt`: `planks`, `logs`,
      `shingles`, `cobbles`, `bark`, `path_dirt`, `path_sand`.
    - `build-palette.ts` (`npm run palette`, part of `gen`) writes
      `public/assets/gen/atlas.png` + `atlas.json`, the 256×256 atlas per
      ARCHITECTURE → Materials & atlas: swatches from row 0, 4 ramps per row,
      the `emissive` ramp alone in row 7, tiles from row 8. `atlas.json` holds
      `{ cellSize, atlasSize, cells: { [name]: [col,row] }, emissiveRow: 7 }`.
      PNG encoding with `pngjs` (dev dependency).
    - Fail on any tile pixel that isn't a palette colour.
  - Accept: the atlas is generated and deterministic (two runs produce
    identical bytes). Tests cover cell assignment, tile parsing and the
    palette-only check.

- [x] **0.6 Model helper library & asset pipeline**
  - Files: `art/lib/mw/*` (+ tests), `art/models/manifest.ts`,
    `art/models/bench.ts`, `scripts/build-assets.ts`, `scripts/validateGlb.ts`,
    `scripts/validateGlb.test.ts`, `art/LICENSES.md`, `package.json`
  - Do:
    - Implement the `mw` API exactly as in MODEL_BRIEF §4 (update the doc if
      the API must change), using three.js geometry classes in Node and
      writing with `@gltf-transform/core`. One material named `world` with
      no embedded texture (the runtime supplies the atlas). Two UV sets per
      the UV scheme. Flat per-face normals. Palette names typed from
      `palette.json` (a generated `art/lib/mw/swatches.ts` or a typed JSON
      import).
    - `build-assets.ts` (`npm run assets -- <name>|--all`, part of `gen`):
      import each module from the manifest, build, validate, optimise
      (dedup, weld, quantize, meshopt; leave textures alone) and write to
      `public/assets/gen/models/`. Exit non-zero on any failure.
    - `validateGlb.ts` implements every rule in ARCHITECTURE → Asset pipeline.
    - `importGltf` + `remapToPalette` per MODEL_BRIEF §9 (with a test using a
      small in-test glTF).
    - `bench.ts` from MODEL_BRIEF §8 as the first model.
  - Accept: `npm run gen` produces the atlas and `bench.glb`. Two runs give
    byte-identical output. Validator tests cover each rule (pass + one
    failure per rule). `mw` tests cover primitives, painting/tiling UVs and
    special-node naming. `npm run check` passes.

- [x] **0.7 Screenshot tool**
  - Files: `scripts/screenshot.ts`, `package.json`, `package-lock.json`, `README.md`
  - Do: Playwright (dev dependency, Chromium only).
    `npm run shot -- <path> [out.png] [--size 1280x720]` opens
    `http://localhost:3010<path>` at 1280×720 by default. After navigation,
    capture when `window.__mwReady === true` or after a 15-second wait.
    Save to `art/build/shots/` by default, using `index.png` for `/` and a
    filename based on the pathname for other routes. Use
    `--use-gl=angle` / SwiftShader flags so WebGL works headless.
  - Accept: a screenshot of `/` is produced. README documents
    `npx playwright install chromium`.

---

## Phase 1 — Look spike

Goal: a small diorama that proves the visual identity. Nothing else gets built
on top until the owner approves it (1.8).

- [x] **1.0 References & character description (owner)**: recommended before 1.6
  - Put concept art in `docs/art-references/` (`island-overview`,
    `cabin-exterior`, `cabin-interior`, `character`), made with ChatGPT or
    any other way.
  - Fill in ART_DIRECTION → Character (look and outfit) and adjust the
    `skin`/`hair` ramps.
  - Optional: put the earlier cabin experiment in `art/vendor/cabin-experiment/`
    as a reference.

- [x] **1.1 World mount & lab**
  - Files: `src/world/WorldMount.tsx`, `src/world/WorldCanvas.tsx`,
    `src/state/worldStore.ts`, `src/state/settingsStore.ts`,
    `src/world/engine/cameraPresets.ts`, `src/app/lab/page.dev.tsx`,
    `src/world/lab/LabScene.tsx`, `src/world/lab/DebugOverlay.tsx`
  - Do: three, @react-three/fiber, @react-three/drei, zustand.
    - `WorldMount` (client): detect WebGL2 (set
      `status: "unsupported"` otherwise), dynamic-import `WorldCanvas`, track
      status and progress.
    - Orthographic camera from the `dimetric` preset.
    - `/lab?model=<name>` loads `public/assets/gen/models/<name>.glb` on a small
      ground plane. `?grid=1` shows a unit grid, and `&spin=1` turns the model
      in 90° steps (every 2 s) to show all sides. Only register the route in
      development so static hosts return 404 for `/lab` (D22).
    - The debug overlay shows fps, draw calls and triangles.
      `window.__mwReady = true` after the first frame with assets loaded.
  - Accept: `/lab?model=bench` shows the bench (plain three.js rendering is
    fine at this stage). The content bundle on `/` doesn't include three
    (check the build output).

- [x] **1.2 Pixel pipeline**
  - Files: `src/world/engine/pixelMath.ts`, `pixelMath.test.ts`,
    `src/world/engine/PixelPipeline.tsx`, `src/world/engine/quality.ts`
  - Do: implement ARCHITECTURE → Rendering pipeline steps 1, 2, 3, 5 (post comes
    in 1.5). Handle resize and DPR changes. Keep the pipeline camera-agnostic:
    snapping applies only to the orthographic camera, and a perspective
    camera renders through the same buffer without snapping. In `/lab`, arrow
    keys pan the camera slowly (debug), `?scale=` overrides the scale, and
    `?cam=persp` swaps in a simple perspective debug camera.
  - Accept: unit tests for scale and buffer selection, snapping and remainder,
    and world↔buffer conversion. Slowly panning over the bench shows **no
    shimmer** and smooth motion. Pixels are square and crisp at 3 window
    sizes (screenshots). `?cam=persp` renders through the same buffer.

- [x] **1.3 WorldMaterial & atlas**
  - Files: `src/world/materials/atlas.ts`, `worldMaterial.ts`,
    `worldMaterial.glsl.ts`, `src/world/assets/loadModel.ts`
  - Do: the atlas texture (nearest, no mipmaps, sRGB), the two-UV sampling,
    3 quantised light bands with a warm shadow tint, the unlit emissive rows,
    and quantised fog. `loadModel` assigns WorldMaterial to every mesh of a
    loaded GLB.
  - Accept: in full light, the bench's lit faces show their palette hex
    (within ±3 per channel). The tile on a test face repeats correctly
    across >1 unit. Use `/lab?model=bench&atlas=1` for the tiled test face.
    No shader warnings or new console warnings. The existing React Three
    Fiber clock deprecation is documented in ARCHITECTURE → Decisions (D24).

- [x] **1.4 Sun, shadows & time-of-day presets**
  - Files: `src/world/environment/timeOfDay.ts`, `Sun.tsx`
  - Do: the preset type and `goldenHour` only. Directional sun with hard
    shadows, the shadow camera following the camera target and snapped to its
    texel grid, and hemisphere ambient.
  - Accept: shadows are crisp and don't swim while panning. Changing the preset
    lighting values in `timeOfDay.ts` updates the open `/lab` via Fast Refresh.

- [x] **1.5 Post pass: outlines, grade, dither**
  - Files: `src/world/materials/post.glsl.ts`, `PixelPipeline.tsx`,
    `quality.ts`, `ARCHITECTURE.md` (D11)
  - Do: outlines per ART_DIRECTION → Outlines. Try MRT for normals first and
    fall back to a normal pre-pass, then record the outcome in D11. A 3D LUT
    grade (identity + golden hour). Bayer 4×4 dither at band borders. Quality
    tiers switch outlines and the buffer target.
  - Accept: the bench shows dark outer and light inner edges, 1 px. Toggling
    tiers in `/lab` works. Draw calls aren't doubled when using MRT.

- [x] **1.6 Cabin model (exterior + interior shell)**
  - Files: `art/models/cabin.ts`, `art/models/manifest.ts`
  - Do: follow MODEL_BRIEF. A log cabin with an enclosed footprint about 8 × 6 m,
    plus eaves and a porch with steps. Include a gable roof (`cut_roof`) that
    also groups the porch canopy, a chimney (`fx_chimney`), a big front door,
    windows with emissive panes (`fx_window_*`), interior floor and walls
    (each wall is `cut_wall_px` / `_nx` / `_pz` / `_nz` by its outward side),
    and a finished back and left side (back window, woodpile or back door).
    Add `zone_interior`,
    `spawn_door_outside`, `spawn_door_inside`, and colliders that leave the
    doorway open. Match `docs/art-references/cabin-exterior` if present.
  - Accept: validation passes within the `building` budget. `/lab?model=cabin`
    screenshots from all four sides (`&spin=1`) pass the ART_DIRECTION checklist.

- [x] **1.7 Diorama**
  - Files: `src/world/lab/Diorama.tsx`, `art/models/{tree_pine,tree_broadleaf,palm,rock,character_placeholder}.ts`,
    `src/world/water/oceanV1.ts` (temporary), docs with tuned values
  - Do: `/lab?scene=diorama`, about 30 × 30 units: a hand-built temporary
    ground mesh (grass plateau sloping to sand and water), the cabin, 6–10
    trees and rocks in total, a stepped-depth water plane with a simple shoreline band,
    and a static placeholder segmented character (MODEL_BRIEF §7 proportions)
    next to the door. Debug camera pan, plus debug Q/E 90° rotation, a
    zoom-out toggle (instant switches are fine here) and a debug
    third-person orbit camera (`?cam=persp`, mouse drag) at character height. Tune buffer size, PPU fit, bands,
    shadow tint, outline strength and palette shades, and update every
    *(tune)* value you settle.
  - Accept: screenshots at 1280×720, 1920×1080 and 390×844 (portrait), plus
    all four views, the zoomed-out view and two ground-level perspective
    shots at 1280×720, pass the checklist (the perspective shots against
    ART_DIRECTION → Two camera looks).
    Backlit views stay readable. They're compared to `island-overview` and
    `cabin-exterior` if present. Within budgets.

- [x] **1.7b Surface detail** (owner feedback: "pure pixels, no definition")
  - Files: `art/palette/tiles/*`, `art/models/{tree_pine,tree_broadleaf,palm,rock}.ts`,
    `src/world/materials/atlasGeometry.ts`, `src/world/lab/dioramaTerrain.ts`,
    `src/world/water/oceanV1.ts`, ART_DIRECTION → Detail tiles
  - Do: keep the pixel pipeline (16 PPU, integer scale). Replace flat
    swatches on natural surfaces with detail tiles: grass, sand, cliffs,
    boulders, leaves, pines, bark and shallow water. Project terrain tiles
    per face so cliffs don't streak.
  - Accept: close-up, zoomed-out, rotated and perspective screenshots show
    texture inside every large natural surface, with no streaking and no
    visible tile grid on the open sea. `npm run check` passes. Within budgets.

- [x] **1.7c Look comparison spike** (owner: "still nothing close to the references"; switch removed in 1.7d)
  - Files: `src/world/engine/looks.ts`, `pipelineUniforms.ts`, `pixelMath.ts`, `PixelPipeline.tsx`,
    `src/world/materials/{worldMaterial,worldMaterial.glsl,post.glsl,bloom.glsl,smoothNormals}.ts`,
    `src/world/lab/{LabMount,LabScene,Diorama}.tsx`, ARCHITECTURE (D29)
  - Do: a lab-only `?look=` switch and a Look picker. `pixel` (current), `hd` (half-size art
    pixels, 4 dithered bands, smooth foliage, glow) and `soft` (native resolution, MSAA,
    continuous toon ramp, smooth foliage, smoothed tiles, glow, warmer grade) and `mix`
    (`hd` resolution and textures with `soft` lighting, glow and grade). Each keeps
    the same framing. No model or ART_DIRECTION changes.
  - Accept: `pixel` is pixel-identical to before. All three looks render in the close-up,
    zoomed-out and `cam=persp` views without console errors. `npm run check` passes.

- [x] **1.7d Adopt the mix look** (owner chose "HD pixel + soft light", D30)
  - Files: `src/world/engine/{PixelPipeline.tsx,pixelMath.ts,quality.ts}`,
    `src/world/materials/{worldMaterial,worldMaterial.glsl,post.glsl,bloom.glsl}.ts`,
    `src/world/environment/timeOfDay.ts`, `art/lib/mw/{geometry,document,smoothNormals}.ts`,
    `art/models/{tree_pine,palm,rock}.ts`, ART_DIRECTION, MODEL_BRIEF, ARCHITECTURE
  - Do: make the mix the only renderer (home page included) and remove the look
    switch. Tiers pick pixel size and glow, and the preset holds glow, saturation and
    warmth. Bake smooth normals into GLBs with `smooth()` instead of runtime smoothing.
    Drop the per-face `_lit` foliage tiles.
  - Accept: medium renders like the 1.7c `mix` look, and low renders full-size pixels
    without glow. Library tests cover `smooth` through `merge`. `npm run check` passes.

- [x] **1.7e Puffy foliage**
  - Files: `art/lib/mw/geometry.ts` (`sphere`), `art/models/{tree_broadleaf,bush}.ts`,
    `art/models/manifest.ts`, `src/world/lab/Diorama.tsx`
  - Do: rebuild the broadleaf as a cloud of smooth round clumps. Add a bush with
    optional red or gold flowers and place nine around the cabin and path.
  - Accept: canopies read as puffy clumps with dark separations in the close-up,
    zoomed-out and orbit views. Every model stays within the `vegetation` budget.

- [x] **1.7f Diorama density & shoreline**
  - Do: per `cabin-exterior`: a rope-and-post fence along the path, boulder
    clusters along the shore and in the shallows, porch plants and small
    flowers. Pines with drooping tiers instead of cones.
  - Accept: no large empty areas near the cabin. Compared with `cabin-exterior`.

- [x] **1.7g Bolder outlines**
  - Do: tune outline darkness and coverage toward the references, which outline
    every shape boldly, including clump separations and props on grass.
  - Accept: before and after screenshots at medium and low, reviewed against all references.

- [x] **1.7h Character likeness** (owner feedback)
  - Do: replace the blocky diorama placeholder with the segmented character
    from `character.webp`, prioritising the silhouette, hair, face and outfit.
  - Accept: the model validates and reads at game scale in the lab and diorama.
    Compare all four sides and the ground-level view with the reference.

- [x] **1.8 Look approval (owner)**
  - Review the diorama in the browser. (The look itself was chosen in 1.7d.) Feedback becomes changes to
    ART_DIRECTION and 1.7 is repeated (as `1.7b`, …) until approved. Record
    the approval date in the Changelog.

---

## Phase 2 — Character & movement

- [x] **2.1 Character model**
  - Files: `art/models/character.ts`, `src/world/lab/CharacterJointControls.tsx`,
    `src/world/lab/LabScene.tsx`
  - Do: verify the 1.7h model's joints against MODEL_BRIEF §7 and refine
    the geometry where needed.
  - Accept: validation passes. Lab screenshots show a recognisable
    chibi at 29 px, with no gaps when joints rotate ±60° (lab joint debug
    sliders).

- [x] **2.2 Character runtime & poses**
  - Files: `src/world/player/character.ts`, `poseSampler.ts`,
    `poseSampler.test.ts`, `poses/{idle,walk,run}.ts`, `src/world/assets/nodeNames.ts`,
    `nodeNames.test.ts`
  - Do: parse node names (all prefixes). Merge the rigid parts into one
    `SkinnedMesh` (weight 1.0 per part) and sample poses at 12 fps with
    stepped interpolation. Playback in `/lab?model=character&pose=walk`.
  - Accept: tests for parsing and sampling. The character is one draw call.
    Idle, walk and run read clearly in screenshots and a short screen capture
    (or a frame strip).

- [x] **2.3 Input**
  - Files: `src/world/engine/input.ts`, `inputIntent.ts` (+ tests), `src/state/inputStore.ts`,
    `src/ui/TouchControls.tsx`
  - Do: WASD/arrows, Shift to run, E/Enter/Space to interact, Esc. The touch
    joystick and interact button show only on coarse pointers. Movement is
    camera-relative.
  - Accept: unit tests for intent merging. Works with keyboard and touch
    emulation.

- [x] **2.4 Controller & collision**
  - Files: `src/world/player/controller.ts`, `src/world/collision/{colliders,resolve}.ts`
    (+ tests), `src/world/player/Player.tsx`, `src/state/playerStore.ts`
  - Do: per ARCHITECTURE → Player. Use the diorama ground and the cabin's
    `col_*` colliders. The animation state follows speed.
  - Accept: tests cover sliding along boxes and circles, corners, no
    tunnelling at run speed, and the slope and water limits. The player walks
    around the diorama without getting stuck.

- [x] **2.5 Camera follow**
  - Files: `src/world/engine/CameraRig.tsx`, `cameraFollow.ts` (+ tests),
    `src/world/lab/DioramaCamera.tsx`
  - Do: damped follow with look-ahead, snapping after damping, and no
    look-ahead with reduced motion.
  - Accept: walking and running feel smooth with no shimmer. Stopping
    doesn't overshoot visibly.

- [x] **2.6 Camera rotation & zoom**
  - Files: `src/world/engine/CameraRig.tsx`, `src/state/worldStore.ts`,
    `src/world/engine/input.ts`, `src/ui/CameraControls.tsx`, `pixelMath.ts` (+ tests)
  - Do: per ARCHITECTURE → Camera: four views (Q/E, on-screen buttons,
    two-finger twist), a ~350 ms eased spin around the player, an outdoor
    zoom-out step (wheel, − / +, pinch, button) with a dither dissolve,
    camera-relative movement in every view, and instant cuts with reduced
    motion. The buttons are keyboard-focusable with labels.
  - Accept: unit tests for yaw per view, camera-relative input mapping and
    scale clamping. No shimmer once a spin ends. Movement keys feel correct
    in all four views. Zoom-out stays within budgets on medium.

- [x] **2.7 Explore camera (third-person)**
  - Files: `src/world/engine/CameraRig.tsx`, `src/world/engine/exploreCamera.ts`
    (+ tests), `src/state/{worldStore,settingsStore}.ts`, `src/world/engine/input.ts`,
    `src/ui/CameraControls.tsx`, `worldMaterial.glsl.ts`, `scripts/build-palette.ts`
  - Do: per ARCHITECTURE → Camera → Explore mode. Mode switch (V, button,
    remembered in settings) with a dissolve. Mouse, touch and Q/E orbit, a
    pitch clamp, two distances, auto-recentre, terrain clamp, push-in against
    building bounds, dither-fade of small occluders. Distance fade of detail
    tiles (adds `averages` to `atlas.json`). Fog per quality tier. A plain sky
    gradient placeholder until 3.6.
  - Accept: unit tests for orbit, pitch clamp, recentre timing, terrain clamp
    and push-in. Walking the diorama in explore mode feels like a game on
    keyboard + mouse and on touch, with the camera never inside geometry. No
    camera bob or shake. Switching modes is seamless both ways.

---

## Phase 3 — The island

- [x] **3.1 Island definition & height field**
  - Files: `src/world/terrain/islandDef.ts`, `heightField.ts`, `heightField.test.ts`
  - Do: per ARCHITECTURE → Terrain, following the SPEC §4 layout: peak NW,
    cabin plateau centre-south, beach south, an east headland reserved for
    the lighthouse, a west forest flat reserved for the campsite. Include
    paths.
  - Accept: tests for determinism, flatten zones, bilinear sampling, and the
    coastline being closed. A debug top-down heightmap image in `/lab?scene=heightmap`.

- [x] **3.2 Terrain mesh, biomes & paths**
  - Files: `src/world/terrain/Terrain.tsx`, terrain shader in `worldMaterial.glsl.ts`, `paths.ts`
  - Accept: stepped biome bands by height and slope as in ART_DIRECTION. Paths
    are draped without z-fighting. Within budget.

- [x] **3.3 Ocean**
  - Files: `src/world/water/Ocean.tsx`, `src/world/materials/water.glsl.ts`
  - Do: the baked height texture, depth colour bands, shoreline foam, scrolling
    pixel noise and quantised highlights. Swell only on high quality.
  - Accept: the shoreline reads clearly all around the island. The animation is
    calm and pixel-stable. Reduced motion slows it.

- [x] **3.4 Vegetation, scatter & wind**
  - Files: vegetation model scripts (palm, broadleaf ×2, pine ×2, bush, rock ×3,
    grass tuft), `src/world/terrain/scatter.ts` (+ test), `src/world/props/InstancedProps.tsx`
  - Accept: biome-correct density with paths and flatten zones clear.
    Instanced, with draw calls within budget. Wind sway is subtle. Scatter
    density follows the quality tier.

- [x] **3.5 World layout & walkable island**
  - Files: `src/world/layout/world.ts`, `src/world/locations/Cabin.tsx` (exterior only),
    `src/world/locations/Beach.tsx`, the island scene on `/` (behind the placeholder hero)
  - Do: the island scene replaces the diorama. Cabin on its plateau, spawn on
    the beach path, a few beach props (surfboards stuck in the sand, a towel
    or chair), and the peak as a backdrop. Water and slope blocking apply.
  - Accept: the player can walk the whole island in ~30 s at run speed, all
    budgets hold in both camera modes (record the measured numbers in
    ARCHITECTURE), and screenshots pass the checklist against `island-overview`.

- [x] **3.6 Sky, horizon & distance**
  - Files: `src/world/environment/Sky.tsx`, `timeOfDay.ts`, `src/world/water/Ocean.tsx`,
    `src/world/terrain/scatter.ts`
  - Do: a sky dome with a pink-violet gradient in dithered palette bands and
    chunky low-poly clouds (drifting, slower with reduced motion), the ocean
    extending to the horizon, fog colour matched to the sky at the horizon,
    and distance culling of scatter beyond the fog. Sky colours live in the
    time-of-day preset.
  - Accept: explore-mode screenshots looking out to sea, up at the peak and
    across the island read cleanly with no visible far-plane edge, are within
    budgets, and match the references' sky.

---

## Phase 4 — Site shell & content

- [x] **4.1 Content (owner)**: can happen any time and replaces placeholders.
  - Provide: profile (name, role, pitch, about), projects (text + screenshots),
    experience, skills, education, contact links, `public/cv.pdf`.

- [x] **4.2 Content model & section registry**
  - Files: `src/content/*` per ARCHITECTURE → Content model, `content.test.ts`
  - Accept: tests pass. Every placeholder is marked `TODO(owner)`.

- [x] **4.3 Section components & pages**
  - Files: `src/ui/sections/*`, `src/app/{about,experience,skills,contact,cv,projects}/…`,
    `src/ui/Menu.tsx`, `src/app/layout.tsx`, `sitemap.ts`, `robots.ts`
  - Do: polished, readable pages per ART_DIRECTION → UI, with metadata and
    Open Graph from `NEXT_PUBLIC_SITE_URL`. The menu is visible on every page.
  - Accept: all routes export statically and work without JS. Keyboard
    navigation works. Lighthouse accessibility ≥ 95 and content JS within
    budget.

- [x] **4.4 Panels on the island**
  - Files: `src/state/uiStore.ts`, `src/ui/{Panel,PanelHost}.tsx`
  - Do: `open(id)` / `close()`, `?s=` sync, focus trap and return, Esc. The
    menu opens panels on `/` and navigates elsewhere.
  - Accept: `/?s=projects/<slug>` opens directly. Panels and pages render
    the same components.

- [x] **4.5 Hero, loading, lite mode & settings**
  - Files: `src/ui/{Hero,Loader,Settings}.tsx`, `src/app/page.tsx`, `WorldMount.tsx`
  - Do: the hero renders instantly and the world imports at idle with
    progress. "Explore the island" dismisses the hero, and "View portfolio"
    opens the projects panel. The settings panel has quality, reduced motion
    and lite mode. Unsupported or failed WebGL hides "Explore" with a note.
  - Accept: the hero paints before any world JS runs. Lite mode never
    downloads the world chunk. Simulated context loss falls back cleanly.

---

## Phase 5 — Cabin & interactions

- [x] **5.1 Interior furniture**
  - Files: furniture model scripts, `layout/cabinInterior.ts`,
    `lab/CabinInteriorPreview.tsx` (`/lab?scene=cabin-interior`)
  - Accept: each passes validation and has an `ix_*` anchor where relevant.
    The interior matches `cabin-interior` if present.

- [x] **5.2 Cabin location**
  - Files: `src/world/locations/Cabin.tsx`, `layout/world.ts`
  - Do: place the furniture, then add the cutaway (dither-fade `cut_roof` and
    the `cut_wall_*` walls that face the current view while inside
    `zone_interior`, updating when the view rotates), the interior
    `scaleBoost: +1` with a dissolve, and the door spawns. Explore mode keeps
    its perspective inside with two shorter orbit distances. Both camera
    modes can be selected indoors.
  - Accept: walking in and out feels seamless. The interior is readable at
    the interior scale from all four views, and rotating inside swaps which
    walls are cut. The interior zoom preserves the selected render resolution.
    Reduced motion cuts instantly.

- [x] **5.2b Bigger cabin** (owner feedback: more room for objects and for
  the explore camera)
  - Files: `art/models/cabin.ts`, `layout/cabinInterior.ts`, `layout/world.ts`,
    `locations/cabinGround.ts`, `lab/dioramaLayout.ts`
  - Do: grow the cabin to 11 × 8 m with nine log courses, keeping the door,
    porch depth and steps where the trail meets them. Spread the furniture
    into workstation, lounge and stove zones and leave open floor for later
    pieces.
  - Accept: the building stays within its triangle budget. The explore camera
    reaches full arm length across the room. The interior reads from all four
    diorama views, and the player stays in frame on a phone.

- [x] **5.2c Explore doorway clearance** (owner feedback)
  - Accept: holding forward in Explore crosses the cabin doorway at either
    orbit distance without a camera reversal.

- [x] **5.3 Interaction system**
  - Files: `src/world/interaction/*`, `src/state/interactionStore.ts`, `src/ui/Prompt.tsx`
  - Do: per ARCHITECTURE → Interaction, mapping computer→projects,
    bookshelf→skills, notebook→experience, documents→cv, phone→contact,
    decorations→about.
  - Accept: every section opens in-world by keyboard, mouse and touch. Tab
    cycles nearby items. Input is suspended while a panel is open.

- [x] **5.4 Interaction poses**
  - Files: `src/world/player/poses/{interact,sit,type}.ts`
  - Do: opening the computer walks to the chair, sits and types. Other objects
    play `interact`.
  - Accept: transitions have no pops and read clearly at 29 px.

- [x] **5.5 Menu travel**
  - Files: `CameraRig.tsx`, `src/state/worldStore.ts`, `layout/world.ts`
  - Do: the menu opens the panel immediately while the camera travels to the
    matching object behind it, switching to diorama mode first if needed
    (the explore mode is restored when the panel closes). The player
    teleports or auto-walks per ARCHITECTURE → Camera.
  - Accept: works from anywhere on the island. Instant with reduced motion.

- [x] **5.6 Occlusion silhouette**
  - Accept: the player is always visible as a dithered silhouette behind
    trees and buildings, with no artefacts.

---

## Phase 6 — Checks

- [x] **6.1 Ambient life (MVP set)**: chimney smoke sprite, window glow,
  wind, water motion, a few birds or butterflies near the cabin. All respect
  reduced motion.
- [x] **6.2 Performance pass**: measure every budget on desktop and phone in
  both camera modes,
  tune auto quality, `frameloop="demand"` when covered or hidden, context-loss
  recovery. Record the measurements in ARCHITECTURE.
- [x] **6.3 Accessibility & SEO pass**: axe and Lighthouse on all routes, an
  OG image (island screenshot), sitemap, structured data (Person).

_Open steps of this phase are in [ROADMAP.md](../ROADMAP.md)._

---

## Phase 7 — World expansion

Goal: the rest of the SPEC §4 layout and `island-overview`. A river with a
waterfall and bridge, the campsite with Gaspar's life outside code, the
lighthouse on the east headland, and a detailed peak with a ski lift. Each
location is data in `layout/world.ts` and `islandDef.ts` (Hard rule 6).

- [x] **7.1 River course & water**
  - Files: `src/world/terrain/{islandDef,river,heightField,scatter}.ts` (+ tests),
    `src/world/water/{River.tsx,riverMesh.ts}`, `src/world/materials/river.glsl.ts`,
    `player/controller.ts`, `layout/world.ts`, `lab/HeightMapPreview.tsx`
  - Do: a river defined as a polyline with a water surface, width and depth
    per point. It rises below the snow on the peak's south-east flank, drops
    over a cliff as a waterfall, crosses the forest trail between the cabin
    and the campsite, and reaches the sea at the west end of the beach. The
    height field carves its bed and banks. Water is a grid mesh at the river
    surface, so the terrain hides its edges. Its shader shares the ocean's
    depth bands, scrolls ripples along the flow, streaks the waterfall and
    foams at the plunge pool. The player wades the shallow edges and is
    blocked by deep water. Scatter stays out of the channel. Until 7.3 the
    trail crosses at a shallow ford.
  - Accept: tests for carving, surface queries, flow direction and the
    walking rule. The heightmap lab shows the river. The waterfall reads from
    all four diorama views and in Explore. Reduced motion slows the water.
    Budgets hold.

- [x] **7.2 Waterfall & river detail**
  - Files: `src/world/environment/{Ambience.tsx,ambientMotion.ts}`, `src/world/terrain/riverBanks.ts`,
    `art/models/reed_clump.ts`, `src/world/water/riverMesh.ts`
  - Do: spray and mist sprites at the plunge pool in the shared ambient
    batch, white water at the river mouth, and reeds, ferns and boulders
    planted along the banks from each river's data (D62).
  - Accept: the river reads as `island-overview`'s waterfall from the default
    view. Sprites respect reduced motion and share one draw.

- [x] **7.3 Wooden bridge**
  - Files: `art/models/bridge.ts`, `src/world/locations/{Bridge.tsx,bridgeGround.ts}`,
    `islandDef.ts`, `layout/world.ts`
  - Do: an arched plank bridge with railings where the forest trail crosses
    the river. The deck is walkable ground, the railings collide, and the
    ford deepens to the river's normal depth. The island is at its 60-draw
    budget after 7.2, so the bridge must join an existing draw (for example
    a merged mesh with other static river props) or free one.
  - Accept: walking and running across works in both cameras and from both
    sides, and Explore keeps clearance under and over the deck.

- [x] **7.4 Countries visited (owner)** *(dropped: the owner keeps the
  countries private, D80; the wall map later returned with painted regions
  and no list, D88)*

- [x] **7.5 Life & travel section** *(removed in favour of the cabin world map, D66)*
  - Files: `src/content/{life,travel}.ts`, `sections.ts`, `src/ui/sections/*`,
    `src/app/(content)/…`, `Menu.tsx`, `art/LICENSES.md`
  - Do: add the content models, static pages, menu entries and panels for Life
    and Travel. The travel map is an SVG based on public-domain map data with
    pins for the authored destinations. This step can ship with
    `TODO(owner)` placeholders before 7.4.
  - Accept: works without JS and without the world. Content tests pass, and
    Lighthouse accessibility stays ≥ 95.

- [x] **7.6 Campsite**
  - Files: `art/models/{campervan,tent,campfire,camp_gear}.ts`, `art/lib/mw` (`strut`),
    `src/world/locations/campsite.ts` (now `site.ts`, 7.8), `layout/world.ts`, `islandDef.ts`,
    `environment/{Ambience.tsx,ambientMotion.ts}`, `materials/ambientSprite.glsl.ts`
  - Do: a campervan, a tent, a stone-ringed campfire, log seats and crates
    on the campsite flat at the end of the forest trail. The campfire has a
    flame sprite, glow and smoke.
  - Accept: each model passes validation and is finished on all sides. The
    campsite reads from all four views and matches `island-overview`.
    Reduced motion holds the flames. Budgets hold.

- [x] **7.7 Campsite interactions & travel** *(dropped: the campsite opens
  no panel and the world map lives in the cabin, D66. Generalising `ix_*`
  anchors to any location moves to Phase 8, for the ski lift base.)*

- [x] **7.8 Lighthouse**
  - Files: `art/models/{lighthouse,keeper_house,headland_steps}.ts`,
    `art/lib/mw` (tapered `cylinder`),
    `src/world/locations/{headland,headlandSteps,site}.ts`, `layout/world.ts`,
    `islandDef.ts`, `environment/{Ambience.tsx,ambientMotion.ts}`,
    `materials/ambientSprite.glsl.ts`
  - Do: a red and white banded lighthouse with a balcony and lamp room and a
    keeper's house with a fence on the east headland, with steps up from the
    headland trail. The lamp turns with a stepped beam and glow.
  - Accept: models pass validation. The beam is pixel-stable and holds
    still with reduced motion. Budgets hold.

- [x] **7.9 Peak detail**
  - Files: `islandDef.ts`, `heightField.ts`, `scatter.ts` (+ tests), `materials/worldMaterial{,.glsl}.ts`,
    `props/InstancedProps.tsx`, `art/palette/tiles/pine_snow.tile.txt` (crags and dusting reuse the
    rock and pine models, D68)
  - Do: crags and cliff bands on the peak, a ragged snow line, snow-dusted
    pines near it, and a trail from the campsite toward the ski lift base.
  - Accept: the peak matches `island-overview` from the default view and
    reads in Explore from the beach and the west trail.

- [x] **7.10 Ski lift**
  - Files: `art/models/{ski_lift_station,ski_lift_pylon,ski_lift_chair,ski_lift_cable}.ts`, `manifest.ts`,
    `src/world/locations/{skiLift,skiLiftSite}.ts` (+ test), `islandDef.ts` (`liftTop` shelf),
    `IslandScene.tsx`. The lift joins the outdoor merged draw, so it needs no component (D69)
  - Do: base and top stations, pylons, cable and chairs from the trail end
    to below the summit, starting on the reserved `liftBase` flat at the end
    of the `lift` trail. Static until Phase 10. The base station has an
    `ix_*` anchor reserved for the Phase 8 game.
  - Accept: models pass validation. The cable sags evenly between pylons
    and reads from all four views. Budgets hold.

- [x] **7.11 World script headroom & budget guard**
  - Files: `src/world/assets/{glb,useWorldModels}.ts` (+ test), `scripts/{check-budgets,preview}.ts`
    (+ tests), `scripts/build-assets.ts`, `src/world/engine/{PerfReadout.tsx,frameStats.ts}`,
    `WorldCanvas.tsx`, `package.json`
  - Do: measure what fills the world scripts and free room for Phase 8 without
    raising the budget (D71). Check the byte budgets after every export. Make
    on-device checks of the production build possible: a LAN preview server
    and a `/?stats` frame readout.
  - Accept: the world scripts have at least 10 KB of headroom. `npm run build`
    fails when a byte budget is exceeded. The island renders as before, with
    the same draws and triangles in the Medium overviews.

_Open steps of this phase are in [ROADMAP.md](../ROADMAP.md)._

---

## Phase 7b — Island polish & life

Goal: close the gap to `island-overview` and make the island feel alive
before the games (D73). Measured against the reference, the peak is small
and mostly bare rock and the snow is a thin flat cone. A wide brown rim runs
along the coast, the trails are uniform ribbons, trees stand evenly spaced
and alone, and nothing lives away from the cabin.

Rules for every step in this phase:
- Changes stay data: shape in `islandDef.ts`, ground in the terrain shader,
  density in scatter layers, places in `layout/world.ts` (Hard rule 6).
- Sprite life joins the shared ambient draw. Static props join the outdoor
  merged draw. 3D animals share the one fauna batch from 7b.11.
- Budgets per tier (D72): Medium and High ≤ 120 draws and ≤ 500k triangles,
  Low ≤ 60 draws and ≤ 200k. Each step records its Medium overview, Low
  overview and Medium Explore numbers in ARCHITECTURE.
- Keep the world scripts under their 260 KB budget and record how much of
  the 15 KB of headroom from 7.11 remains for Phase 8. A lazy `import()`
  inside world code cost 3.8 KB before (7.11), so measure before adding one.

- [x] **7b.0 Snow, animals & references** *(the owner delegated these choices
  to the agent, D74)*
  - Snow: a mantle over the top third, as in `island-overview`, with the
    snow line near 30 m.
  - Animals: five species, each in its own zone with a silhouette that reads
    at game scale. Crabs on the beach, rabbits in the meadows, deer at the
    river banks and forest clearings, mountain goats on the crag ledges, and
    dolphins offshore. No pets at the cabin: a cat or dog there would claim
    a fact about the owner (Hard rule 4).
  - References: none. `island-overview` stays the target.

- [x] **7b.1 Smooth biome edges**
  - Files: `src/world/terrain/{heightField,Terrain}.ts(x)` (+ test), `materials/worldMaterial{,.glsl}.ts`
  - Do: give the terrain and path meshes a smooth per-vertex up value
    (central differences of the height samples) and use it only to choose
    the ground type in `terrainCell`. Lighting keeps the flat-shaded face
    normal.
  - Accept: grass, forest floor, rock, cliff and snow edges no longer follow
    the 2 m triangles in the four overviews or in Explore on the peak. Draws
    and triangles are unchanged.

- [x] **7b.2 Coastline**
  - Files: `materials/worldMaterial.glsl.ts`, `terrain/{islandDef,heightField,seaStacks}.ts` (+ tests),
    `art/palette/tiles/cliff.tile.txt`, `IslandScene.tsx`, `lab/LabMount.tsx` (`east-cliff` start)
  - Do: paint the cliff tile only on steep faces and right at the
    waterline, so grass reaches the cliff tops around the island. Today any
    non-beach ground below about 6.3 m is cliff. Make the sea cliffs a steep
    face whose height wanders along the coast, and shade the cliff tile one
    step darker so faces read as rock. Add sea stacks off the
    rocky coast: small seeded shoals in the height field, so the ocean's
    foam rings them, crowned with stretched rocks from the existing models.
  - Accept: the coast matches `island-overview` from the default view, with
    grass-topped cliffs and rocks standing in the surf. The beach is
    unchanged. No new draws.

- [x] **7b.3 Peak shape**
  - Files: `islandDef.ts`, `heightField.ts` (+ tests), `skiLift.test.ts`, `river.test.ts`
  - Do: a steeper, concave upper cone, a lower shoulder or second summit
    so the mountain isn't symmetric, and sharper spurs between the gullies.
    Keep the peak's footprint, the `liftBase`, `liftTop` and campsite flats
    and the river's surface heights valid. The lift line recomputes from the
    terrain (D69).
  - Accept: the peak reads as the reference's mountain from the default view
    and from the beach in Explore. The chairs clear the ground, the waterfall
    keeps its drop, and the carving and lift tests pass.

- [x] **7b.4 Mountain ground & detail**
  - Files: `art/palette/palette.json`, `art/palette/tiles/{alpine_grass,scree}.tile.txt`,
    `docs/ART_DIRECTION.md`, `materials/worldMaterial{,.glsl}.ts`, `terrain/scatter.ts` (+ test)
  - Do: an alpine grass band between the forest and the rock, scree below
    the cliff risers, and much less flat bare rock. A scatter layer adds
    alpine boulders, scree, dwarf pines and snow drifts against rocks
    between about 18 m and the snow line.
  - Accept: no large bare plane in Explore up the lift trail or from the
    top station. The ground bands stay pixel-stable in all four views.

- [x] **7b.5 Snow cover**
  - Files: `islandDef.ts`, `heightField.ts` (+ test: `terrainRidges`), `Terrain.tsx`,
    `materials/worldMaterial{,.glsl}.ts`, `art/palette/{palette.json,tiles/snow_ground.tile.txt}`,
    `docs/ART_DIRECTION.md`, `IslandScene.tsx` (outdoor merged material, D75), `scatter.ts` (+ test)
  - Do: a snow mantle over the top third (7b.0): lower the snow line to
    about 29–30 m. Snow lies in the gullies and on ledges, and the
    ridge crests and steep faces stay rock. Snow shades lilac and lights
    pink, as in the reference, instead of warm cream. A dithered 2 × 2 band
    replaces the hard snow edge, and patches of snow lie on flat shelves
    below the line. The snow dusting extends to the outdoor merged props
    above the line, so the top station's roof is snowy.
  - Accept: the peak matches `island-overview` from the default view. The
    snow edge is pixel-stable in all four views and in Explore. No new
    draws.

- [x] **7b.6 Snow effects**
  - Files: `environment/{Ambience.tsx,ambientMotion.ts}` (+ test), `materials/ambientSprite.glsl.ts`,
    `IslandScene.tsx`, `locations/skiLiftSite.ts` (`topStation`)
  - Do: snow blowing off the summit and light flurries around the top
    station, as sprite kinds in the shared ambient batch.
  - Accept: reads from the default view and in Explore at the top station.
    Reduced motion holds the sprites. The ambient batch stays one draw.

- [x] **7b.7 Path surface**
  - Files: `terrain/{paths,Terrain}.ts(x)` (+ test), `materials/worldMaterial{,.glsl}.ts`,
    `art/palette/tiles/{path_dirt_rim,path_sand_rim}.tile.txt`, `terrain/scatter.ts` (+ test),
    `terrain/pathEdges.ts` (+ test, seeded like `riverBanks.ts`), `IslandScene.tsx`
  - Do: ragged trail edges from world-space noise on the clip distance, a
    worn centre with a darker rim, and grass tufts, pebbles and flowers
    seeded along each trail's sides from its data.
  - Accept: trails no longer read as flat ribbons in either camera. No
    z-fighting. The walkable width and colliders are unchanged.

- [x] **7b.8 Trail structure**
  - Files: `islandDef.ts` (lift trail, `steps`, `fenceDrop`, `signposts`), `locations/trailSteps.ts`
    (was `headlandSteps.ts`, generalised to any trail), `locations/{trailFences,signposts,trails,headland}.ts`
    (+ tests), `art/models/{trail_steps,trail_fence,rope_fence,signpost}.ts`, `manifest.ts`, `layout/world.ts`
    (+ test), `IslandScene.tsx`, `lab/LabMount.tsx` (`trailhead` start)
  - Do: switchbacks on the lift trail, and steps derived from the terrain
    wherever a trail gets steep, reusing the headland steps logic. Rope
    fences along drops, and signposts at the cabin trailhead, the campsite
    and the lift base. Each is set per trail in the data.
  - Accept: the lift trail climbs at walking speed without slope blocking.
    The signpost passes validation and is finished on all sides. Everything
    joins the outdoor merged draw.

- [x] **7b.9 Groves, clearings & flowers**
  - Files: `terrain/scatter.ts` (+ test), `materials/worldMaterial.glsl.ts`, `Terrain.tsx`, `engine/quality.ts`,
    `art/models/meadow_flowers.ts` (lighter stems)
  - Do: a low-frequency grove mask makes dense groves of trees with bushes
    and ferns underneath, and open meadows and clearings with flower
    patches (`meadow_flowers`) between them. Forest floor shows under the
    groves. Palms thicken along the back of the beach, with flowering
    bushes near the shore. Medium draws the full scatter, the same as High
    (`quality.ts` scatter density 0.7 → 1, D72).
  - Accept: the default and zoomed-out views match the reference's density.
    Trails, flats and colliders stay clear. Both tiers stay within their
    budgets, and Low thins the groves by rank.

- [x] **7b.10 Sky, sea & small life**
  - Files: `environment/{Ambience.tsx,ambientMotion.ts}` (+ test), `materials/ambientSprite.glsl.ts`,
    `layout/world.ts` (+ test), `locations/headland.ts`, `IslandScene.tsx`, `lab/LabMount.tsx`,
    `art/models/keeper_house.ts` (an `fx_chimney` anchor)
  - Do: gulls gliding over the beach and the headland, a bird of prey
    circling the summit, a flock that sometimes crosses the island, fish
    jumping offshore and below the waterfall, fireflies at the campsite and
    the forest edge, and butterflies over the meadow flowers. Dragonflies
    over the river, leaves drifting through the groves, spray where waves
    break on the sea stacks, sparks rising from the campfire, and smoke from
    the keeper's cottage chimney. Each is a
    sprite kind with a pure sample function, and its places are data in the
    layout.
  - Accept: everything reads in both cameras and shares the one ambient
    draw. Reduced motion holds every sprite.

- [x] **7b.11 Fauna system**
  - Files: `src/world/fauna/{behaviour.ts (+ test),Fauna.tsx}`, `layout/world.ts`, `IslandScene.tsx`
  - Do: one batch for all animal models on WorldMaterial (`BatchedMesh`,
    or instanced meshes per species if that is simpler and stays within
    budget). Behaviour is pure logic: wander inside a zone, idle, flee from
    the player within a radius, then return. Animals move by per-instance
    transforms (hop, arc, turn) and step through a few pose frames, each a
    separate geometry in the batch swapped at the sprite rate (10 fps), so
    they animate like the pixel-art sprites with no skinning. The layout lists
    `{ species, zone, count }`. Reduced motion holds poses, and Low shows
    fewer animals.
  - Accept: tests cover wandering, fleeing and zone bounds. A placeholder
    species works in both cameras. Budgets hold, including the world
    scripts' size.

- [x] **7b.12 Animals** (needs 7b.11)
  - Files: `art/models/{crab,rabbit,deer,mountain_goat,dolphin}.ts`, `manifest.ts`, `layout/world.ts`,
    `docs/ART_DIRECTION.md`
  - Do: model the 7b.0 roster with its pose frames, following MODEL_BRIEF,
    and place it as layout data. Crabs (`roof` reds) scuttle sideways on
    the beach and into the surf. Rabbits (cream and brown) graze in the
    meadows and hop off. Deer (warm brown) graze at the river banks and
    clearings and bolt into the trees. Goats (cream on dark rock) stand on
    the crag ledges and jump between them. Dolphins (grey-blue) arc out of
    the water off the south and east coasts and ignore the player.
  - Accept: models pass validation and are finished on all sides. Each
    species reads from the default view and in Explore, and its reaction to
    the player is clear. Budgets hold.

- [x] **7b.13 Phase review & Low tier**
  - Files: `docs/ARCHITECTURE.md`, `props/InstancedProps.tsx` and tree generators if needed
  - Do: measure the four overviews, Explore and the Low tier, and compare
    the island with `island-overview`. If Low exceeds 60 draws or 200k
    triangles, add simpler tree models for the zoomed-out and far views or
    thin Low further. Fold in the phone numbers from 7.12 if they exist.
  - Accept: every tier is within its budget, the numbers are recorded, and
    the remaining differences from the reference are listed.
  - Results in [ARCHITECTURE → Performance budgets](../ARCHITECTURE.md#performance-budgets).

- [x] **7b.14 Wildlife ranges**
  - Give each animal its own habitat range. Spread crabs along the beach,
    rabbits among clearings, deer along separate river stretches and goats
    across the mountain. Spread dolphins across separate offshore circuits
    on the south and east coasts.
  - Accept: animals stay separated while resting, wandering and fleeing.
    Dolphin circuits keep clear of the shore and seabed. The existing
    population sizes and rendering budgets hold.

- [x] **7b.15 Mountain snowfall & goat range**
  - Move the lift-side goat to a separate mountain ledge. Spread falling
    snow over the mantle, tapering the flurries toward the patchy snow line.
  - Accept: the goat's whole range clears the ski lift. Snow falls across
    the cap and shoulder in both cameras and thins toward the lower edge.
    Reduced motion holds the flakes. The shared batch and tier budgets hold.

- [x] **7b.16 Porch rain barrel**
  - Replace the two leaning surfboards on the cabin's front porch with a
    wooden rain barrel. Build it as a small prop and merge it with the
    cabin's existing decorations at runtime.
  - Accept: the barrel reads from both cameras, the porch and doorway stay
    walkable, and the model and render budgets hold.

- [x] **7b.17 Board silhouettes**
  - Shape a shortboard with a pointed nose and squash tail, a longer
    surfboard with fuller rounded ends, and a snowboard with raised round
    tips and a narrower waist. Use the surfboard shapes on the cabin rack
    and at the beach.
  - Accept: the shapes read at game scale in both cameras. The boards have
    closed decks and rails, and the model and render budgets hold.

- [x] **7b.18 Workstation details**
  - Give the mug its own space at the end of the desk. Model a compact
    keyboard with individual key tops and a rounded mouse with separate
    buttons and a scroll wheel.
  - Accept: the props sit on the desktop with clear gaps and read at game
    scale. The models fit their existing budgets and the computer still
    opens Projects.

- [x] **7b.19 Board artwork** (owner request)
  - Give the beach shortboard two straight pinlines from tail to nose, and
    keep the longer beach board as it is. Give the cabin's boards drawn
    designs that differ from the beach boards.
  - Accept: the designs use palette colours, read at game scale in the
    cabin and at the beach, and the model and render budgets hold.

---

## Phase 7c — First impression

Goal: the first screen shows the whole island, and Explore carries the
visitor into it with one camera move (D81–D84).
Specs: [SPEC §7](../SPEC.md#7-navigation--the-30-second-path),
[ARCHITECTURE → Camera → Arrival](../ARCHITECTURE.md#arrival-home-d81d84) and
[ART_DIRECTION → UI → First visit](../ART_DIRECTION.md#first-visit-phase-7c).
References: `island-overview` and `landing-concept`.

Rules for every step in this phase:
- Recruiters first. View portfolio, the menu and every route keep working
  at every stage, including mid-flight. Nothing new stands between a
  visitor and the content.
- World code stays small. Each step records the world scripts' size and
  the headroom left from 7c.0. UI pieces live in `src/ui` and `src/state`,
  outside the world chunk.
- The home overview is the D72 wide diorama: Low ≤ 60 draws and ≤ 200k
  triangles, Medium and High ≤ 120 draws and ≤ 500k. Steps that change it
  record Low and Medium at 1280 × 720 and 390 × 844.
- Visual steps check 1920 × 1080, 1280 × 720 and 390 × 844, with reduced
  motion off and on.

- [x] **7c.0 World script room**
  - Files: world code as found, `scripts/check-budgets.ts` only if the cap
    changes, `docs/ARCHITECTURE.md` (Performance budgets, D83)
  - Do: per D83, free at least 4,000 bytes of world-script headroom
    without changing what renders. Start from source maps as in 7.11: dead
    branches, duplicated maths, lab-only code that reaches production, long
    error strings, shader text the compactor misses. If trimming can't
    reach 4,000 bytes, raise the cap to 265,000 bytes and record the
    measured shortfall in D83 and D61.
  - Accept: `npm run budgets` shows at least 4,000 bytes of headroom, or
    the raised cap with the shortfall recorded. The four Medium overviews
    and Explore from the beach measure the same draws and triangles as
    before, and before/after screenshots match.

- [x] **7c.1 Overview camera**
  - Files: `src/world/engine/{arrival.ts,arrival.test.ts,cameraPresets.ts,CameraRig.tsx,PixelPipeline.tsx}`,
    `src/state/worldStore.ts`, `src/world/{IslandScene,WorldCanvas,WorldMount}.tsx`,
    `src/world/lab/LabMount.tsx`, `src/ui/Menu.tsx`
  - Do: per ARCHITECTURE → Camera → Arrival: `worldStore.arrival` and
    `overviewInset`, the pure overview fit with its inset offset, and the
    `camera.userData` override for pixels per unit and snapping. The
    override replaces the dev-only `orthographicFit` prop, and the lab
    island and terrain overviews move onto it. `/` starts in `overview`
    (view 0, diorama). Until 7c.3, Explore cuts straight to the landed
    frame in the saved camera. Add the lab parameters `arrival=overview`
    and `inset=<left>,<bottom>`. Behind the hero, the menu, View portfolio
    and `?s=` open panels without travel (D84).
  - Accept: unit tests cover the fit (landscape and portrait, with and
    without an inset) and the stage transitions. `/` shows the whole
    island, crisp and snapped, at the three sizes, centred in the area a
    lab `inset` leaves free. Explore lands on the beach as before. A
    `?s=projects` load shows the panel over the overview, and closing it
    shows the hero. Low and Medium overview budgets are recorded.

- [x] **7c.2 Hero on the map**
  - Files: `src/ui/{Hero.tsx,Hero.module.css}`, `src/world/{WorldCanvas,WorldMount}.tsx`,
    `src/world/WorldMount.module.css`
  - Do: the card and bottom sheet per ART_DIRECTION → UI → First visit.
    A `ResizeObserver` publishes the hero's rect into `overviewInset` (0
    once it's gone). The card's exit on Explore, and the canvas's 250 ms
    fade-in on its first ready frame. Backdrop rendering per D82: 30 fps on
    Medium and High, one still frame on Low and with reduced motion, zero
    draws under panels and dialogs and in hidden tabs, and no Auto samples.
  - Accept: the hero never covers the island at the three sizes, and
    resizing a window or rotating a phone re-frames it. The hero still
    paints before any world JS runs. `/?stats` reads about 30 fps behind
    the hero on Medium, and no steady-state draws behind a panel or on Low
    after the first frame. Axe passes on `/` and the keyboard focus order
    is unchanged.

- [x] **7c.3 Arrival flight**
  - Files: `src/world/engine/{arrival.ts,arrival.test.ts,CameraRig.tsx,input.ts}`,
    `src/world/IslandScene.tsx`, `src/world/lab/LabMount.tsx`
  - Do: per ARCHITECTURE → Camera → Arrival: the 2.0 s flight with a
    geometric zoom, a pan that leads it and the distance change, unsnapped
    until it lands. Any key, pointer down, wheel or touch skips to the end
    with the dither dissolve, and a menu click completes it first. Landing
    binds input and switches to Explore when that's the saved camera.
    Reduced motion cuts. Add the lab parameter `flight=<0…1>`.
  - Accept: unit tests cover `ppu(t)` (endpoints, monotonic, the same ratio
    per equal step of eased progress), the pan weight, skip and completion. The flight
    reads as one continuous move at 60 fps on Medium on the D72 laptop,
    with its worst frame recorded. The last flight frame and the first
    landed frame match. Skipping never moves the player. Screenshots at
    `flight=0.25`, `0.5` and `0.75`. Works with Explore saved and with
    reduced motion.

- [x] **7c.4 Controls hint & compass**
  - Files: `src/ui/{ControlsHint,Compass}.tsx` (+ CSS modules), `src/ui/Settings.tsx`,
    `src/state/{settingsStore,worldStore}.ts`, `src/world/engine/ExploreRig.tsx`,
    `src/app/page.tsx`
  - Do: per ARCHITECTURE → Camera → Arrival and ART_DIRECTION → UI → First
    visit. The hint picks keyboard or touch from `(pointer: coarse)` and
    follows the current camera. It hides after 4 s of movement, its close
    button or 15 s, then sets `controlsSeen`. Settings gains a Controls
    list. The compass follows `view` and the throttled Explore `heading`.
  - Accept: neither overlaps the menu, camera controls, touch controls or
    the Prompt at the three sizes. A returning visitor doesn't see the hint.
    The compass points north (−Z) in all four views and while orbiting,
    with no per-frame React renders. Axe passes.

- [x] **7c.5 Cabin marker**
  - Files: `src/ui/CabinMarker.tsx` (+ CSS module), `src/state/{interactionStore,settingsStore}.ts`,
    `src/world/interaction/` (projection), `src/app/page.tsx`
  - Do: per ARCHITECTURE → Camera → Arrival. Project the cabin's door
    anchor from the cabin model (Hard rule 6, no hard-coded position) and
    publish it when it moves by at least 0.5 % of the viewport. Hide it off
    screen (the edge chip was removed afterwards, D86), indoors and under
    panels. Set `cabinFound` when the player enters the cabin or opens any
    panel.
  - Accept: the marker sits over the door in all four views and in
    Explore, hides when the cabin is off screen, never covers the Prompt,
    and is gone for good after the first cabin visit.

- [x] **7c.6 Still island without the world**
  - Files: `src/ui/{Hero.tsx,Hero.module.css}`, `public/content/island-share.png`
    (refresh it if the island has changed)
  - Do: when the world won't run (Lite, no WebGL2, failed or lost), show
    the island share image behind the hero with `object-fit: cover` and
    `image-rendering: pixelated`, rendered only in those states.
  - Accept: the normal path never requests the image. Lite and a forced
    failure show the island behind the hero at the three sizes. Lighthouse
    accessibility on `/` stays at 100.

- [x] **7c.6b Summit clouds and snowfall** *(owner request, D89, D90)*
  - Files: `src/world/environment/{Ambience.tsx,ambientMotion.ts}`,
    `src/world/materials/ambientSprite.glsl.ts`, `src/world/layout/world.ts`
  - Do: replace the removed spindrift plume with something that reads as
    weather on a high peak, not smoke: clouds at the top of the horn, with
    snow falling only from them onto the slopes below (owner). Use palette
    snow and cloud colours, stay in the ambient batch (no new draws) and
    hold with reduced motion.
  - Accept: the owner agrees it reads as cloud and snow in the default
    overview, the four diorama views and Explore from the lift's top
    station. Draw and world script budgets hold.

- [x] **7c.6c Character straps and expressions** *(owner request)*
  - Do: wrap the backpack straps around the shoulders and connect them to
    the pack. Refine the eye, brow and mouth shapes at play scale. Use a
    relaxed face by default, including while running, and a grin during
    interactions. Preview each expression in the character lab.
  - Accept: the pack and face read from the relevant turntable views and
    close Explore camera. Expression changes follow the pose, including
    with reduced motion. The GLB stays within 1,200 triangles, and the
    character stays one draw per pass.

- [x] **7c.6d Character mullet** *(owner request)*
  - Do: review alternate mullet silhouettes and restore the original
    hairstyle with the strap and expression updates from 7c.6c.
  - Accept: the original crown, fringe and mullet geometry is visible in
    the character lab. The character asset and draw budgets hold.

- [x] **7c.6e Backpack colour** *(owner request)*
  - Do: match the backpack body and straps, and give the pocket a lighter
    teal using the existing palette.
  - Accept: the pack and straps read clearly from behind and in front
    at play scale. The asset and draw budgets hold.

- [x] **7c.6f Compass removal** *(owner request)*
  - Do: remove the compass from the island HUD and remove the heading
    updates it consumed.
  - Accept: the compass is absent on desktop and phone layouts in both
    camera modes. The camera buttons still work.

- [x] **7c.6g Beach surfboard colours** *(owner request)*
  - Do: give the midlength board diagonal teal and cream colour blocks
    on both faces.
  - Accept: the colour blocks read at play scale. The model and world stay
    within budget.

- [x] **7c.6h Campervan surfboard** *(owner request)*
  - Do: use the shared shortboard profile on the campervan rack and give
    the deck its own artwork.
  - Accept: the board sits on the rack and reads from above and in Explore.
    The model and world stay within budget.

- [x] **7c.6i Cabin world map colours** *(owner request)*
  - Do: paint Europe in the cabin's existing map accent, except Russia.
  - Accept: the cabin map shows Europe in `roof_2` and Russia in `sand_2`.
    The model stays within budget.

- [x] **7c.7a Landing and exploration UI** *(owner request)*
  - Do: use the landing and beach mockups to refine the home page and the
    in-world controls. Give the live island its own space alongside the
    hero and make Explore and View portfolio distinct. Use a compact
    section menu and a quieter controls hint after landing.
  - Accept: the first screen and landed HUD work at desktop and phone
    sizes. Keyboard, mouse and touch can reach the same sections and
    controls. Portfolio routes work without JavaScript and in Lite mode.
    Compare captures with both references and record the byte budgets.

_Open steps of this phase are in [ROADMAP.md](../ROADMAP.md)._

---

## Phase 7d — Feel & delight

Goal: the landing, the dialogs and walking around feel alive and
responsive, without slowing anyone down (owner request, 2026-12-10).
Specs: [ART_DIRECTION → UI](../ART_DIRECTION.md#ui), [ART_DIRECTION → VFX
sprites](../ART_DIRECTION.md#vfx-sprites) and the Phase 7c rules above, which
apply to every step here. References: `landing-concept`.

Rules for every step in this phase:
- Every animation is off with reduced motion (system or in-app) and in
  Lite mode. Pixel-art motion is stepped. UI motion is a 150–250 ms ease.
- Colours come from the `--mw-*` tokens and the palette only.
- Steps that add world code record the world scripts' size and headroom.
  If a step would leave less than 1,000 bytes, split it and free room
  first, as 7c.0 did.
- Copy about Gaspar comes from Gaspar. Until he provides it, the step ships
  with hidden `TODO(owner)` placeholders.

- [x] **7d.1 Island pins**
  - Files: `src/ui/{IslandPins.tsx,IslandPins.module.css,Hero.tsx}`,
    `src/state/{worldStore.ts,worldStore.test.ts,interactionStore.ts}`,
    `src/world/layout/{world.ts,world.test.ts}`, `src/world/interaction/useIslandPins.ts`,
    `src/world/IslandScene.tsx`
  - Do: per D103, show pixel pins over the landmarks in the overview: the
    cabin, the beach, the campsite, the ski lift and the lighthouse. The
    world publishes each pin's screen point, as it does for the cabin
    marker. Hover or focus shows a card with the place's name and a short
    line. Choosing a pin starts Explore from that place: the player starts
    there and the arrival flight lands on it. On touch, the first tap
    shows the card and a second tap explores. Pins fade in one after
    another once the island is ready.
  - Accept: the pins sit on their landmarks at the three sizes and stay
    there after a resize. Mouse, keyboard and touch each reach every pin
    and start Explore from it. Reduced motion cuts straight to the place.
    Explore and View portfolio behave as before. World scripts stay within
    budget.

- [x] **7d.2 Landing entrance**
  - Files: `src/ui/{Hero.tsx,Hero.module.css,IslandPins.module.css}`, `src/world/WorldMount.module.css`
  - Do: on load, the name appears in pixel steps, then the role, pitch,
    actions and links fade up one after another. The island appears with
    a 4×4 dither dissolve instead of the opacity fade. Buttons get a 2 px
    press-down state.
  - Accept: the whole entrance finishes within 1.2 s. It is CSS that
    starts at the first paint, the hero is clickable throughout, and it
    runs without JavaScript. Reduced motion shows everything at once.

- [x] **7d.4 Life at sea**
  - Files: `src/world/fauna/{behaviour.ts,behaviour.test.ts,Fauna.tsx}`,
    `src/world/layout/{world.ts,world.test.ts}`, `art/models/{sailboat.ts,whale.ts,manifest.ts}`
  - Do: a small sailboat crosses the sea in the overview and a whale
    spouts now and then. Gulls already glide over the beach and the
    headland (7b.10). Motion is stepped at
    8–12 fps.
  - Accept: at least one of them is in view within 10 s of the overview.
    The overview stays within its draw and triangle budgets on Low and
    Medium. Reduced motion holds them still.

- [x] **7d.5a About details (owner)**: give the facts for the About side
  column (location, years, main stack, spoken languages) and approve using
  the in-game character as the portrait.

- [x] **7d.5b About layout**
  - Files: `src/ui/sections/{AboutSection.tsx,sections.module.css}`, `src/content/{profile.ts,types.ts}`,
    `public/content/about-portrait.png` (rendered as in D104)
  - Do: a pixel portrait rendered from the character model, a side column
    of facts, the text without the repeated name heading, and Download CV
    and Get in touch actions at the end.
  - Accept: the layout works in the dialog and on `/about` at the three
    sizes, and the columns stack on phones. The page works without
    JavaScript.

- [x] **7d.6 Pixel dialogs**
  - Files: `src/ui/{Panel.module.css,Settings.module.css}`, `src/ui/sections/sections.module.css`
  - Do: dialogs open with a short stepped reveal. The backdrop becomes a
    dithered tint that lets the island show through. Buttons share the
    2 px press-down state from 7d.2.
  - Accept: opening and closing feels instant (≤ 200 ms). Focus handling
    and Escape work as before. Reduced motion opens with no animation.

- [x] **7d.7 Project cards**
  - Files: `src/ui/sections/{ProjectsSection.tsx,sections.module.css}`
  - Do: on hover and focus, a card lifts 2 px and its cover zooms one
    whole-pixel step. No tech tags: the owner kept them off the cards, as
    with Built with in 7c.7a (2026-12-10).
  - Accept: the hover works with mouse and keyboard, the cover stays
    crisp, and touch shows the static card. `/projects` works without
    JavaScript.

- [x] **7d.8 Footsteps**
  - Files: `src/world/environment/**`, `src/world/materials/ambientSprite.glsl.ts`,
    `src/world/IslandScene.tsx`. The dust and prints are procedural shapes
    in the ambient sprite batch, like the smoke, so no `art/sprites/**`
    file was needed.
  - Do: running kicks up small dust puffs on grass, and the beach keeps
    short-lived footprints at any pace. Walking raises no dust, and sand
    takes only prints (owner, 2026-12-10).
  - Accept: puffs and prints follow the surface under the player and fade
    within 2 s. Draws and triangles stay within budget in Explore and the
    diorama. Reduced motion shows none.

- [x] **7d.10 Ambient sound**
  - Files: `src/world/environment/**`, `src/state/settingsStore.ts`, `src/ui/Settings.tsx`,
    `scripts/check-budgets.ts`, `art/LICENSES.md`. The sounds are
    synthesised with Web Audio in a chunk loaded only once Sound is on
    (D105), so there are no audio files in `public/`.
  - Do: waves and wind, muted by default, with a Sound switch in
    Settings. Audio loads only after the visitor turns it on. The owner
    dropped footstep sounds (2026-12-10).
  - Accept: every sound is CC0 or allowed for a public site and listed in
    `art/LICENSES.md`. No audio bytes download while sound is off. The
    asset budget holds.

- [x] **7d.11 Signposts with names**
  - Files: `art/models/signpost*`, `art/models/manifest.ts`, `src/world/locations/{signposts,trails}.ts`,
    `src/world/terrain/islandDef.ts`
  - Do: the existing junction signposts carry pixel destination names on
    their boards ("Cabin", "Lighthouse", "Campsite", "Beach").
  - Accept: the names read in Explore at the board's distance and from
    the diorama's nearest zoom. Models stay within budget.

---

## Phase 8 — Game core + snowboarding

Goal: a visitor can ride the ski lift into a short downhill run, chase a
record and come back to the same spot on the island. A map mode flies back
to the overview to pick a place (D16, D84, D103).
Specs: [SPEC §8](../SPEC.md#8-mini-games-after-launch),
[ARCHITECTURE → Mini-games](../ARCHITECTURE.md#mini-games-games-after-v1).
References: none (8.4a was skipped); the look is in [ART_DIRECTION → Snowboarding](../ART_DIRECTION.md#snowboarding).

Rules for every step in this phase and in Phase 9:
- Games are optional. The menu, panels, routes and Lite mode keep working
  during a game: opening a panel pauses the run, and nothing about the
  owner sits behind a game.
- Game code lives in `src/games/**` and loads as its own dynamic import
  only when a game starts. It reuses three and the pipeline from the world
  chunk through the `gameKit` prop, importing only their types (D107), and
  is measured by its own budget line (8.3). World-side code
  records the world scripts' size. If it passes the cap, raise the cap in
  the same step and record it (D111). Trim only when the owner finds that
  load time hurts the experience.
- One renderer, one palette, 16 texels per metre: a game is a scene in the
  same canvas and pixel pipeline, and its models are TypeScript generators.
  Surfing is the exception: it plays in place on the island (D111).
- Rules, scoring, records, course generation and physics are pure modules
  with unit tests (hard rule 7). Hot state stays outside React.
- Keyboard and touch drive every control, and every menu in a game works
  with mouse, keyboard and touch. Reduced motion removes camera shake and
  flashes, never the gameplay camera itself.
- Game scenes meet the island's draw and triangle limits per tier and run
  at 30 fps or better on Low.

- [x] **8.1 Location interactables**
  - Files: `src/world/interaction/**`, `src/world/layout/world.ts`,
    `src/world/locations/**`, `src/ui/Prompt.tsx`
  - Do: generalise the cabin's interactions so any location model can
    declare `ix_*` anchors and the layout maps each to an action: open a
    panel (today's behaviour) or start a game. Outdoor focus, approach and
    the prompt reuse the cabin's selection. Activate the ski lift base's
    reserved `ix_ski_lift` with the action `game: "snowboard"`, showing
    "Ride the lift" and doing nothing yet.
  - Accept: the cabin behaves exactly as before (its tests pass unchanged),
    and the lift's prompt appears and triggers by keyboard, mouse and
    touch. Adding an anchor is data only (hard rule 6).

- [x] **8.2 Game core**
  - Files: `src/games/core/**`, `src/state/gameStore.ts`,
    `src/ui/GameOverlay.tsx`, `src/ui/GameOverlay.module.css`
  - Do: the session machine `intro → countdown → playing → paused → result`,
    a score and combo accumulator, local records per game in versioned
    localStorage, and an input map from keys and touch buttons to game
    actions. The HTML overlay shows the intro card with the controls, the
    countdown, the score while playing, and the result with the record,
    Retry and Back to the island, styled like the 7d.6 dialogs.
  - Accept: unit tests cover every transition, scoring, combos and records,
    including a corrupt stored record. The overlay works with keyboard and
    touch, focus moves into it and back, and the result is announced to
    screen readers.

- [x] **8.3 Game host**
  - Files: `src/world/WorldCanvas.tsx`, `src/games/GameScene.tsx`,
    `src/games/core/**`, `scripts/check-budgets.ts`,
    `docs/ARCHITECTURE.md`
  - Do: the lift's action pauses the island scene (kept in memory), loads
    the game's chunk and swaps the scene in the same canvas behind a dither
    transition; leaving swaps back and puts the player at the entrance.
    Ship it with a stub game (a flat slope and the overlay flow) so the host
    is testable on its own. Add a "Game scripts" budget line of 40,000
    gzipped bytes per game, found like the sound chunk.
  - Accept: nothing from `src/games` downloads before a game starts, the
    island resumes at the same spot and camera, and a panel opened from the
    menu mid-run pauses it. The budgets pass and the world scripts' growth
    is recorded.

- [x] **8.4a Snowboard references (owner)**: optional concept art for the
  run, the rider and the obstacles in `docs/art-references/`. If skipped,
  8.4b works from ART_DIRECTION alone and the step doesn't block.
  Skipped on 2026-12-10: the owner left the choice to the agent, and the
  look is written into ART_DIRECTION → Snowboarding instead.

- [x] **8.4b Snowboard course art**
  - Files: `art/models/**` (gates, kickers, flags, finish arch),
    `art/palette/palette.json` only if a colour is missing,
    `docs/ART_DIRECTION.md`
  - Do: slalom gates, kickers, a finish arch and course flags. Pines and
    rocks reuse the island's models. Add a snowboarding section to
    ART_DIRECTION.
  - Accept: every model passes `npm run assets`, is finished on all sides,
    and is reviewed in the lab from four views against ART_DIRECTION.

- [x] **8.4c Snowboard rider**
  - Files: `art/models/**` (character outfit, `board_snow`),
    `src/world/player/poses/snowboard.ts`, `src/world/lab/**`,
    `docs/ART_DIRECTION.md`
  - Do: the character in the snowboarding outfit on a snowboard (reusing
    `board.ts`) in ride, carve left and right, crouch, air and crash poses.
  - Accept: the outfit and board pass `npm run assets` within the character
    budget, the joint names are unchanged, and every pose is reviewed in the
    lab from four views against ART_DIRECTION.

- [x] **8.5 Downhill course**
  - Files: `src/games/snowboard/course.ts`, `course.test.ts`
  - Do: a seeded course generator: a winding snow strip with banks, pines,
    rocks, gates, kickers and point pickups, sized for a 45–90 s run at the
    target speed, with a guaranteed passable line.
  - Accept: tests show every seed in a sample is passable, its length falls
    in the time window, and obstacles never overlap the line or each other.

- [x] **8.6 Riding**
  - Files: `src/games/snowboard/**`, `src/games/GameScene.tsx`,
    `src/world/gameKit.ts`, the game overlay and the shared kicker profile
  - Do: render the course in streamed chunks with the island's terrain
    material, a chase camera inside the pixel pipeline, and pure board
    physics: steer, carve speed, brake, jump off kickers and ground. Hitting
    a tree or rock is a crash that costs time; the run ends at the finish.
  - Accept: a run plays start to finish with keyboard and touch, physics
    has unit tests, and Low holds 30 fps within the draw and triangle
    limits in the measured worst view.

- [x] **8.7 Tricks and scoring**
  - Files: `src/games/snowboard/**`, `src/games/core/**`,
    `src/state/gameStore.ts`, `src/ui/GameOverlay.tsx`, `art/models/course_pickup.ts`
  - Do: in the air, spins and grabs score by rotation and hang time;
    clean landings build a combo, crashes break it; gates and pickups add
    points. The result shows the score, the time and the record.
  - Accept: scoring is unit-tested, a record survives a reload, and the
    overlay shows the combo while playing.

- [x] **8.7a Trick pose and landing timing (owner feedback)**
  - Do: distinguish a plain jump from a grab. Holding Trick at touchdown
    causes a crash. Releasing it in the air allows a clean landing.
  - Accept: compare the poses in the lab and during a run. Verify clean
    landings and crashes with keyboard and touch, and test the scoring.

- [x] **8.8 Snowboard polish**
  - Files: `src/games/snowboard/**`, `src/ui/GameOverlay*`,
    `src/state/rideAudio.ts`, `src/world/environment/soundEngine.ts`,
    `docs/ART_DIRECTION.md`
  - Do: snow spray and landing puffs as stepped sprites, a carve hiss and
    wind when Sound is on, on-screen touch controls sized for thumbs, and
    a first-run tip in the intro card.
  - Accept: reduced motion removes shake and flashes, sound stays off
    unless enabled, the touch layout works at 390 × 844, and the effects
    stay within budget.

- [x] **8.9 Map mode**
  - Files: `src/ui/**`, `src/state/worldStore.ts`,
    `src/world/engine/arrival.ts`, `src/world/interaction/useIslandPins.ts`
  - Do: per D84, an M key and a Map button fly back to the arrival overview
    and show the 7d.1 pins, with the ski lift's pin marking the game.
    Choosing a pin flies down to it; Esc or the button returns to where the
    player was.
  - Accept: works with mouse, keyboard and touch, reduced motion cuts
    instead of flying, panels and the menu still work in map mode, and the
    world scripts' growth is recorded.

- [x] **8.10 Snowboard review (owner)**: play several runs on desktop and a
  phone and note what to tune (speed, difficulty, scoring, controls). The
  next agent step applies the notes.

---

## Phase 9 — Surfing

Goal: free-ride surfing on the island's own sea (D111). A visitor picks a
board up off the sand, walks into the water and paddles out through the
whitewater, duck-diving the broken waves. They wait in the lineup, read the
sets, catch a wave and ride it. Then they paddle back out or tap Back to the
beach. The waves are part of the island, so anyone standing on the shore
sees the sets come in whether or not they are surfing.
Specs: [SPEC §8](../SPEC.md#8-mini-games-after-launch), the Phase 8 rules
(surfing is the in-place exception to "a game is a scene", D111).
References: add `surf-*` images to `docs/art-references/` (9.2a).

Rules for every step in this phase, on top of the Phase 8 rules:
- **One wave model.** A pure surf-break module drives both what the ocean
  draws and what the surfer feels. The game never keeps its own copy of
  the waves.
- **Free ride.** There is no countdown, timer or result card. Each ridden
  wave scores on its own, and the record is the best wave. Leaving is
  always one action away: the Back to the beach button, Esc's pause card,
  or paddling in and walking out.
- **The island keeps running.** Ambient life, sound and the sea carry on
  during a session, and the session pauses when a panel opens, as in
  Phase 8.

- [x] **9.1 Surf break**
  - Files: `src/world/water/surfBreak.ts`, `surfBreak.test.ts`,
    `src/world/water/**`, `src/world/materials/water.glsl.ts`,
    `src/world/terrain/islandDef.ts`, `scripts/check-budgets.ts` if the cap
    moves, `docs/ART_DIRECTION.md`, `docs/ARCHITECTURE.md`
  - Do: a surf break off the beach as data in `islandDef` (sandbar, peak,
    peel direction, lineup zone, channel) and a pure, seeded model of it:
    sets of 3–5 waves every 40–60 s *(tune)*, with lulls between them. Each
    wave swells as it crosses the sandbar, peaks and peels along the bar,
    then runs to the sand as whitewater. The island's ocean draws the swell
    lines, the steepening face, the lip and stepped whitewater from the
    model, on a denser patch at the break that joins the existing ocean
    draw. The beach foam and the sea's sound follow the sets. Add the break
    to ART_DIRECTION → Surfing.
  - Accept: tests cover set timing, the height, slope and break point over
    time, whitewater reach and the queries the game will use (surface
    height, slope, flow and "broken here?" at a point and time). Sets read
    clearly from the beach in Explore and from the diorama overview.
    Reduced motion slows the sea to one fifth speed, like the rest of the
    ocean, because the surf game will need moving waves. Draw and triangle limits
    hold on every tier, including Low's 60 draws. World script growth is
    recorded.

- [x] **9.2a Surf references (owner)**: optional concept art for the break,
  the surfer and the poses. Doesn't block 9.2b. Owner answers (2026-12-13):
  regular stance, boardshorts with no wetsuit, and the board is picked up
  off the sand (9.3). Images skipped on 2026-12-13 at the owner's request:
  9.2b works from ART_DIRECTION → Surfing and Surfing Outfit.

- [x] **9.2b Surfer art**
  - Files: `art/models/**` (boardshorts outfit, `board_surf` from the beach
    shortboard), `src/games/surf/poses.ts` (game data like the snowboard
    poses, D113), `src/world/lab/**`,
    `docs/ART_DIRECTION.md`
  - Do: the character in the surfing outfit from ART_DIRECTION (boardshorts,
    barefoot) with a regular stance, left foot forward. Poses for walking
    with the board under the arm, wading, lying and paddling, the duck-dive
    (board pushed under, body following), sitting on the board, turning
    while sitting, pop-up, stand, carve left and right, crouch, and a
    wipeout.
  - Accept: models pass `npm run assets` within the character budget, the
    joint names are unchanged, and every pose is reviewed in the lab from
    four views against ART_DIRECTION.

- [x] **9.3 Grab the board and paddle**
  - Files: `art/models/beach_gear.ts`, `src/world/layout/world.ts`,
    `src/world/WorldCanvas.tsx`, `src/world/gameKit.ts`,
    `src/games/GameScene.tsx`, `src/games/surf/**`, `src/ui/GameOverlay*`,
    `docs/ARCHITECTURE.md`
  - Do: an `ix_surfboard` anchor on the beach boards with the action
    `game: "surf"` and the prompt "Go surfing", shown when the player walks
    up. Interact (Enter, Space or the touch button) picks the shortboard up
    off the sand. It leaves the beach gear while carried, as a vertex range
    of the outdoor mesh like the chairs (D110), and is back in the sand
    when the session ends. The beach pin marks the game in map mode. Add an in-place mode to the 8.3 host: the surf chunk loads
    on demand, mounts inside the island scene with the Explore camera and
    takes over the player, with no stage swap. The surfer walks into the
    water with the board, lies down once it's deep enough and paddles with
    pure water physics: stroke speed, glide, turning, drift from the flow.
    A Back to the beach button (keyboard, mouse and touch) cuts back to the
    board rack. Map mode and the diorama camera are hidden while surfing.
  - Accept: water physics is unit-tested, nothing from `src/games`
    downloads before the board is picked up, and the prompt, paddling and
    Back to the beach work with keyboard and touch. The player ends on
    the sand with the camera they had before, and the island's draw and
    triangle limits hold.

- [x] **9.4 Paddle-out and duck-dive**
  - Files: `src/games/surf/**`, `src/games/core/input.ts`,
    `src/ui/GameOverlay*`, `src/world/water/surfBreak.ts`, `src/world/IslandScene.tsx`
  - Do: whitewater and breaking waves push the paddler back toward the
    beach and can knock them off the board. A duck-dive held as the white
    water arrives goes under it and keeps most of the speed. Too early runs
    out of breath, and too late gets washed back. The channel beside the
    peak is an easier, longer way out. Reaching the lineup zone slows the
    surfer to a sit.
  - Accept: the duck-dive window and the push-back are unit-tested. Paddle-out
    takes 15–30 s on an average set *(tune)*, and it plays with keyboard and
    touch.

- [x] **9.5 Lineup and take-off**
  - Files: `src/games/surf/**`, `src/world/water/**`,
    `src/world/IslandScene.tsx`, `src/world/materials/water.glsl.ts`,
    `src/world/terrain/islandDef.ts`, `src/world/engine/ExploreRig.tsx`,
    `src/games/core/input.ts`, `src/state/{game,player}Store.ts`, `src/ui/GameOverlay*`
  - Do: sit and drift in the lineup, turning the board to face the shore.
    Approaching sets show early as dark lines on the horizon. Paddling into
    a wave matches its speed. Popping up inside the window catches it,
    while popping up too early or too late misses it, goes over the falls
    or nose-dives into a wipeout.
  - Accept: the take-off window is unit-tested against the surf-break
    model, and catching, missing and wiping out all work with keyboard and
    touch.

- [x] **9.6 Riding the face**
  - Files: `src/games/surf/**`, `src/world/water/**`,
    `src/world/IslandScene.tsx`, `src/state/gameStore.ts`, `src/ui/GameOverlay*`
  - Do: speed comes from the line on the face: drop, bottom turn, pump high
    and low, and stay ahead of the breaking section as the wave peels. Falling
    behind into the whitewater ends the ride, and so does running out onto
    the flat shoulder or into the shallows. After the ride the surfer lies
    back down to paddle out again.
  - Accept: the ride physics is unit-tested, and a full loop (paddle out,
    wait, catch, ride, paddle back) plays at 30 fps on Low.

- [x] **9.7 Scoring and records**
  - Files: `src/games/surf/**`, `src/games/core/**`, `src/ui/GameOverlay*`,
    `src/state/gameStore.ts`
  - Do: a free-ride session in the core: no countdown or result card, and
    the session stays open until the surfer leaves. Each wave scores ride
    length, speed, turns, cutbacks and time near the breaking section
    through the core's combos. A short card shows the wave's score as the
    ride ends, and the HUD shows the best wave of the session and the
    stored record.
  - Accept: scoring and the free-ride session are unit-tested, the record
    survives a reload, and the wave score is announced to screen readers.

- [x] **9.8 Surf polish**
  - Files: `src/games/surf/**`, `src/ui/GameOverlay*`,
    `src/world/environment/soundEngine.ts` only if sound is added
  - Do: spray off turns, the duck-dive splash and wipeout tumbles as
    stepped sprites, a louder close surf when Sound is on, the touch layout
    (paddle, duck-dive, pop-up and steer sized for thumbs) and a first-run
    tip.
  - Accept: reduced motion removes shake and flashes, the touch layout
    works at 390 × 844, and budgets hold.

- [x] **9.9 Surf review (owner)**: surf several sessions on desktop and a
  phone and note what to tune (set timing, paddle speed, duck-dive and
  take-off windows, scoring). The next agent step applies the notes.

---

## Phase 10 — Atmosphere

Goal: the island changes with the visitor's clock and weather and fills in
its remaining life, without costing performance or the first impression.
Specs: [SPEC §9](../SPEC.md#9-atmosphere),
[ARCHITECTURE → Lighting & time of day](../ARCHITECTURE.md#lighting--time-of-day-worldenvironment).

Rules for every step in this phase:
- Golden hour stays the look of the first visit's screenshots and
  references; other presets are reviewed against it.
- New colours go into the palette and ART_DIRECTION first. Night and
  weather add no ad-hoc hex values.
- Decorative motion holds with reduced motion, and Low keeps its draw and
  triangle limits in every preset and weather.
- World-side code records the world scripts' size and headroom.

- [x] **10.1 Time-of-day presets**
  - Files: `src/world/environment/timeOfDay.ts`, `art/palette/palette.json`,
    `docs/ART_DIRECTION.md`
  - Do: morning, day and night presets beside `goldenHour`: sun direction,
    sun and hemisphere colours, sky bands, fog, shadow tint and distant
    sea. The lab can switch presets.
  - Accept: lab captures of the overview, the cabin and Explore in every
    preset are reviewed against ART_DIRECTION, and the four views stay
    within budget.

- [x] **10.2 Local clock and setting**
  - Files: `src/state/settingsStore.ts`, `src/ui/Settings.tsx`,
    `src/world/environment/**`
  - Do: a Time of day setting: Local clock or one fixed preset. Local clock
    picks the preset from the visitor's hour. Changing preset crossfades in
    dithered steps, or cuts with reduced motion. The owner chooses the
    default before this step (golden hour or local clock). Owner chose
    golden hour (2026-12-15).
  - Accept: the setting persists, works with keyboard and touch, and
    changing it never reloads the world.

- [x] **10.3 Night lighting**
  - Files: `src/world/environment/**`, `src/world/materials/**`,
    `src/world/locations/**`
  - Do: at night the windows, campfire, lighthouse and lamps glow, small
    light pools fall on the ground, at most four point lights follow the
    camera by proximity, stars show, and fireflies come out only at night.
  - Accept: night captures in both cameras are reviewed, and draws,
    triangles and Low's frame rate stay within budget.

- [x] **10.4 Weather**
  - Files: `src/world/environment/**`, `src/state/settingsStore.ts` only if
    weather gets a setting. Overcast and ripples also touched the post, sprite
    and water shaders, the pipeline, `Ocean.tsx`, quality tiers and the lab
  - Do: a seeded, slow weather cycle: clear most of the time, sometimes
    overcast with passing rain as stepped sprite streaks and ripples on the
    sea. Snow on the peak keeps its clouds. Low may skip rain.
  - Accept: the cycle is a pure, tested module; rain holds with reduced
    motion; budgets hold.

- [x] **10.5 Ski lift motion**
  - Pulled forward at the owner's request, after 8.9.
  - Files: `src/world/locations/skiLift*.ts`, `src/world/**`
  - Do: per D69, the chairs travel the cable and turn round the stations,
    sharing the outdoor batch so the draw count stays flat. Reduced motion holds
    them still.
  - Accept: chairs follow the sagged cable without clipping pylons, and
    draws are unchanged.

- [x] **10.6 More sea life**
  - Files: `src/world/layout/world.ts`, `art/models/**`, `src/world/fauna/**`
  - Do: one or two new populations in the fauna batch, such as a sea
    turtle near the beach and a ray in the shallows, with the 7d.4 boat and
    whale as the pattern.
  - Accept: they join the fauna batch with no new draws, and reduced
    motion holds them.

- [x] **10.7 More sound**
  - Files: `src/world/environment/sound*.ts`
  - Do: birds by day, crickets at night and a campfire crackle that grows
    near the campsite, synthesised like D105 and still loaded only with
    Sound on.
  - Accept: the sound chunk stays within its budget, and with Sound off
    nothing downloads.

- [x] **10.8a Easter eggs (owner)**: decide which easter eggs to hide and
  what each one shows or says. They must not reveal private information.
  Picked 2026-12-16: the lighthouse signals HI in Morse; a message in a
  bottle in a quiet cove, its words left to the agent; the troll's sign by
  the bridge, “No toll for visitors. Mind the deer.”; and a sandcastle on
  the beach that falls when walked into and slowly rebuilds itself.

- [x] **10.8b Easter eggs**
  - Depends on: 10.8a
  - Files: `src/world/layout/world.ts`, `src/world/interaction/**`,
    `art/models/**` as needed; the notes' text in
    `src/content/easterEggs.ts`, the note card in `src/ui/EggNote.tsx`
    (D119)
  - Do: build the owner's easter eggs as data-driven interactables
    through 8.1.
  - Accept: each one works with keyboard, mouse and touch, and none hides
    content that is only available there.

---

## Phase 11 — Portfolio depth

Goal: the portfolio content catches up with the world. A recruiter reading
a project page or About learns as much as an explorer sees on the island
(review, 2026-12-18). Steps are independent unless they say so. The owner
removes the ones he doesn't want.

Rules for every step in this phase:
- Copy about Gaspar comes from Gaspar. Agents may draft from the CV, the
  repos and this repo's docs, but the owner approves the drafts, and
  anything unconfirmed stays a hidden `TODO(owner)` placeholder.
- Content changes work on the routes, in the panels and in Lite mode, and
  never need the world. Review the page and the panel at 1280 × 720 and
  390 × 844.
- World-side steps record the world scripts' size and headroom, and the Low
  overview's triangles: it had about 2,000 left after 10.8b (198,037 of
  200,000), so a visible new prop frees room first.

### Content (owner)

- [x] **11.1b Skills review (owner)**
  - Provide: confirm the groups in `src/content/skills.ts`, and decide on
    the gaps against the CV (Playwright, SQL, CI/CD), any Python frameworks
    to name, and skills this site demonstrates (WebGL/GLSL, Zustand,
    Vitest). Pick the three or four core skills to highlight (About names
    React, TypeScript and Python).
  - Done: the groups follow the CV's technical skills, plus Django and
    MongoDB from its experience. The CV's core competencies stay off the
    page. Core skills for 11.6: React, TypeScript and Python (the CV
    profile).

### Content (agent)

- [x] **11.8 Content page look**
  - Files: `src/app/(content)/**`, `src/ui/sections/**`
  - Do: bring the hero's pixel frame language (stepped corners, small
    skyline art) to the content pages' headers and cards, so the cream
    pages feel part of the same site and less empty.
  - Accept: every route is reviewed at both sizes, and Lighthouse
    accessibility stays at 100 on every route.

### Maintenance

- [x] **11.12 Test timeouts under load**
  - Files: `vitest.config.mts`, the heavy terrain and scatter tests
  - Do: those tests stop timing out at Vitest's 5 s default under load
    (10.2–10.4 changelog), through lighter fixtures or a per-file timeout.
  - Accept: `npm test` passes while a build runs in parallel.
- [x] **11.13 Slimmer docs**
  - Files: `docs/ROADMAP.md`, `docs/history/**`, `AGENTS.md`
  - Do: move finished phases' step text and the full changelog to
    `docs/history/`, keeping ROADMAP to open steps and one-line changelog
    entries. Move the changelog entries that landed under **Reminders**
    back under **Changelog**.
  - Accept: nothing is lost, links still resolve, and AGENTS.md points to
    the history.

---

## Reminders

- [x] **Refresh the island fallback image.** Replace `public/content/island-share.png`
  with a current island overview for Lite mode and when the live island is
  unavailable. The same image is used for social cards.
