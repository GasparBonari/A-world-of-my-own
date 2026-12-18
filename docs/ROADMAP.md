# A World of My Own — Roadmap

Ordered, bite-sized steps from an empty repo to v1 and beyond. Agents (Codex,
Claude Code) and humans work **top to bottom, one step at a time**.

## How to use this file

1. Pick the **first unchecked step** whose dependencies are done. Steps marked
   **(owner)** are Gaspar's. Agents never do them. If you're blocked by one,
   stop and say which.
2. Read the docs the step links to. Build **only** that step.
3. Meet every **Accept** criterion, then run `npm run check`.
4. Visual steps: capture a browser screenshot. Use `npm run shot` starting in
   0.7. Compare with the ART_DIRECTION review checklist and any matching
   reference in `docs/art-references/`, and list the main differences.
5. Tick the box (`- [x]`) and add one line under **Changelog**. **Don't
   commit.** Suggest a message instead, e.g.
   `feat(render): 1.2 pixel pipeline with camera snapping`.
6. If a step is too big, split it here (`2.3a`, `2.3b`) before coding.
   Deviations from spec or architecture go in
   [ARCHITECTURE.md → Decisions](ARCHITECTURE.md#decisions) in the same change.
7. Values marked *(tune)* in the docs may change in any step. Update the doc
   where they're defined.

Legend: **Files** = main files to create or edit · **Accept** = done when all true.

v1 launch = end of Phase 6. Phases 7 to 11 are split into steps. Ideas after Phase 11 are outlined and get split
into steps when Phase 11 is done.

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
- [ ] **6.4 Deploy pipeline & CI** (restores the deploy steps moved here on
  2026-12-02 and lost since)
  - Files: `.github/workflows/check.yml`, `src/app/site.ts`,
    `docs/ARCHITECTURE.md` (Stack → Hosting)
  - Do: a GitHub Action runs `npm run check` on every push and pull
    request. A deploy build (Cloudflare Pages sets `CF_PAGES`) fails with a
    clear message when `NEXT_PUBLIC_SITE_URL` is missing, so canonical
    links, social cards and the sitemap never point at `localhost:3010`.
    Local builds keep the localhost fallback. ARCHITECTURE lists the exact
    Pages settings: build command, output folder `out/`, Node version and
    environment variables.
  - Accept: the workflow passes on the current tree, a deploy build without
    the variable fails, and a local `npm run check` still passes without it.
- [ ] **6.5 Go live (owner)**
  - Depends on: 6.4
  - Provide: create the free Cloudflare Pages project from the repo, set
    `NEXT_PUBLIC_SITE_URL`, pick the (sub)domain and paste the live URL into
    the chat. An agent then checks every route, the social card, the
    sitemap and Lite mode on the live site, and records the URL in
    ARCHITECTURE → Stack.
- [ ] **6.6 CV refresh (owner)**
  - Depends on: 6.5
  - Provide: an updated `public/cv.pdf` whose website link points at the
    live URL instead of the old `gasparbonari.netlify.app`, and decide
    whether the public PDF keeps the phone number.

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

- [ ] **7.12 Phone frame rate (owner)**: left over from 6.2, which measured
  phone emulation only.
  - Provide: run `npm run build`, then `npm run preview`, and open the printed
    `http://<lan-ip>:3011/?stats` address on a mid-range phone on the same
    Wi-Fi. Press **Explore the island**, set Settings → Quality to Low, and note
    the readout's fps and worst frame for 10 seconds in each of: the beach in
    diorama, zoomed out in diorama, Explore looking across the island from the
    beach, and inside the cabin. Repeat on Auto. The budget is ≥ 30 fps on Low.
    Paste the numbers (with the phone model) into the chat, and an agent
    records them in ARCHITECTURE.md → Performance budgets.
  - Partial (2026-12-08): a high-end phone held 60 fps on High in both
    cameras at 42 draws and 219k triangles. Still needed: a mid-range phone,
    the zoomed-out view, and Low and Auto.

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
  - Results in [ARCHITECTURE → Performance budgets](ARCHITECTURE.md#performance-budgets).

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
Specs: [SPEC §7](SPEC.md#7-navigation--the-30-second-path),
[ARCHITECTURE → Camera → Arrival](ARCHITECTURE.md#arrival-home-d81d84) and
[ART_DIRECTION → UI → First visit](ART_DIRECTION.md#first-visit-phase-7c).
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

- [ ] **7c.7b First-visit review**
  - Depends on: Phase 7d (owner, 2026-12-10), so the review measures the
    finished first visit.
  - Files: `docs/ARCHITECTURE.md`
  - Do: walk a cold first visit (cleared storage) on desktop and in phone
    emulation, in both saved cameras and with reduced motion. Measure the
    budgets and the world scripts, and compare with `landing-concept`.
  - Accept: every tier is within budget, the numbers are recorded, and
    the remaining differences from the concept are listed. The owner can
    extend 7.12's phone check to cover the overview.

---

## Phase 7d — Feel & delight

Goal: the landing, the dialogs and walking around feel alive and
responsive, without slowing anyone down (owner request, 2026-12-10).
Specs: [ART_DIRECTION → UI](ART_DIRECTION.md#ui), [ART_DIRECTION → VFX
sprites](ART_DIRECTION.md#vfx-sprites) and the Phase 7c rules above, which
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
Specs: [SPEC §8](SPEC.md#8-mini-games-after-launch),
[ARCHITECTURE → Mini-games](ARCHITECTURE.md#mini-games-games-after-v1).
References: none (8.4a was skipped); the look is in [ART_DIRECTION → Snowboarding](ART_DIRECTION.md#snowboarding).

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

## Phase 9 — Surfing

Goal: free-ride surfing on the island's own sea (D111). A visitor picks a
board up off the sand, walks into the water and paddles out through the
whitewater, duck-diving the broken waves. They wait in the lineup, read the
sets, catch a wave and ride it. Then they paddle back out or tap Back to the
beach. The waves are part of the island, so anyone standing on the shore
sees the sets come in whether or not they are surfing.
Specs: [SPEC §8](SPEC.md#8-mini-games-after-launch), the Phase 8 rules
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

## Phase 10 — Atmosphere

Goal: the island changes with the visitor's clock and weather and fills in
its remaining life, without costing performance or the first impression.
Specs: [SPEC §9](SPEC.md#9-atmosphere),
[ARCHITECTURE → Lighting & time of day](ARCHITECTURE.md#lighting--time-of-day-worldenvironment).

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

- [ ] **11.5 Experience lines in About**
  - Depends on: 11.1c (only if the owner wants them)
  - Files: `src/content/profile.ts`, `src/ui/sections/AboutSection.tsx`,
    `docs/ARCHITECTURE.md` (Decisions)
  - Do: About's facts gain "Currently" and "Previously" from the content,
    so employer names are on the page and in search results without a
    separate Experience section.
  - Accept: the lines show on `/about` and in the notebook's panel, and a
    decision note records how this relates to D91.
- [ ] **11.6 Skills emphasis**
  - Depends on: 11.1b
  - Files: `src/content/skills.ts`, `src/content/types.ts`,
    `src/ui/sections/SkillsSection.tsx`
  - Do: the owner's core skills stand out (a first row or a stronger chip),
    and the groups follow 11.1b.
  - Accept: the core skills read first on the page and in the bookshelf's
    panel, with no levels or bars.
- [ ] **11.7 Hero status line**
  - Depends on: 11.1c
  - Files: `src/ui/Hero.tsx`, `src/ui/Hero.module.css`
  - Do: one short line under the role from content, such as the current
    role or availability, hidden while it's a placeholder.
  - Accept: the hero card still fits at 1280 × 720, 1024 × 600 and
    390 × 844 without covering the island.
- [ ] **11.8 Content page look**
  - Files: `src/app/(content)/**`, `src/ui/sections/**`
  - Do: bring the hero's pixel frame language (stepped corners, small
    skyline art) to the content pages' headers and cards, so the cream
    pages feel part of the same site and less empty.
  - Accept: every route is reviewed at both sizes, and Lighthouse
    accessibility stays at 100 on every route.

### Gameplay

- [ ] **11.9 Island journal**
  - Files: a pure `journal.ts` with tests, `src/state/**`, a small UI in map
    mode
  - Do: a local log of places visited, easter eggs found (x of 4), the best
    wave and the best snowboard run, kept in localStorage. It gives
    explorers a goal and gates nothing.
  - Accept: progress survives a reload, can be reset in Settings, works
    with keyboard, mouse and touch, and stays out of the way of the
    30-second path.
- [ ] **11.10 Photo mode**
  - Files: `src/world/engine/**`, `src/ui/**`
  - Do: a Photo control (and a key) in Explore and the diorama hides the
    UI and saves the pixel buffer as a PNG at an integer scale.
  - Accept: the saved image has no HTML UI in it, is crisp at its scale,
    and works on touch.
- [ ] **11.11 Case study on the island**
  - Depends on: 11.4
  - Files: `src/world/layout/world.ts`, `art/models/**` as needed
  - Do: a workbench or signpost interactable, through 8.1, opens
    `projects/a-world-of-my-own`.
  - Accept: it works with keyboard, mouse and touch, and Low stays within
    its triangle budget.

### Maintenance

- [ ] **11.12 Test timeouts under load**
  - Files: `vitest.config.mts`, the heavy terrain and scatter tests
  - Do: those tests stop timing out at Vitest's 5 s default under load
    (10.2–10.4 changelog), through lighter fixtures or a per-file timeout.
  - Accept: `npm test` passes while a build runs in parallel.
- [ ] **11.13 Slimmer docs**
  - Files: `docs/ROADMAP.md`, `docs/history/**`, `AGENTS.md`
  - Do: move finished phases' step text and the full changelog to
    `docs/history/`, keeping ROADMAP to open steps and one-line changelog
    entries. Move the changelog entries that landed under **Reminders**
    back under **Changelog**.
  - Accept: nothing is lost, links still resolve, and AGENTS.md points to
    the history.
- [ ] **11.14 Visitor analytics** (needs the owner's go-ahead)
  - Files: `src/app/layout.tsx`, `docs/ARCHITECTURE.md` (Decisions)
  - Do: free, cookieless Cloudflare Web Analytics, to see whether visitors
    explore or open the portfolio directly.
  - Accept: no cookies or banner, the script stays outside the world
    chunk, and the budgets still pass.

## After Phase 11 (outline)

SPEC §12's remaining ideas, split into steps when Phase 11 is done:
emotes, and i18n of the content (Spanish, if the owner targets
Spanish-speaking roles).

---

## Changelog

- 2026-12-02 — Docs created (SPEC, ARCHITECTURE, ART_DIRECTION, MODEL_BRIEF, ROADMAP, AGENTS).
- 2026-12-02 — Models switched from Blender Python scripts to TypeScript generators, with generated assets not committed (D3, D15).
- 2026-12-02 — 0.2 Scaffold: added the static Next.js app, placeholder hero with Pixelify Sans and Inter, and npm checks.
- 2026-12-02 — Moved deploy setup and hosting from Phase 0 to the v1 launch (6.4–6.5).
- 2026-12-02 — 0.5 Palette & atlas added the starter palette, seven detail tiles, and deterministic atlas generation with palette validation.
- 2026-12-02 — 0.6 added the model helper library, palette remapping for glTF imports, and deterministic validation and optimisation for the generated bench.
- 2026-12-02 — Camera: third-person explore mode added beside the default diorama camera (D21, new steps 2.7 and 3.6).
- 2026-12-02 — Camera: 90° rotation steps and an outdoor zoom-out step added; models finished on all four sides; cutaway walls chosen by view (D20, new step 2.6).
- 2026-12-02 — 0.7 added the Chromium screenshot command with headless WebGL, a configurable viewport, and a 15-second readiness fallback.
- 2026-12-02 — 1.1 added the lazy WebGL2 mount and dimetric bench lab with a unit grid, stepped rotation, render stats, and first-frame readiness. The static export omits the lab (D22).
- 2026-12-02 — 1.2 added a shared low-resolution colour and depth buffer, device-pixel nearest upscaling, diorama camera snapping, and lab controls for panning, scale and perspective.
- 2026-12-02 — 1.3 added WorldMaterial with two-UV atlas sampling, three light bands, unlit emissive swatches, stepped fog, and a repeating plank preview in the lab.
- 2026-12-02 — 1.4 added the live golden-hour preset, hemisphere lighting, and hard shadows that stay stable as the lab camera pans (D25).
- 2026-12-02 — 1.5 added one-pixel outlines using MRT, identity and golden-hour LUTs, Bayer dithering at light-band transitions, and tier switching in the lab (D11).
- 2026-12-02 — 1.6 added the log cabin shell, cutaway roof and walls, emissive windows, and an open porch entry with interior and exterior spawns. Reviewed all four views on the fitted lab ground (D26).
- 2026-12-03 — 1.7 added the cabin diorama, beach and stepped water, eight trees, two rock clusters, a segmented placeholder and debug cameras. Reviewed nine captures and tuned the palette, lighting and outlines (D27).
- 2026-12-03 — 1.7b added surface detail: twelve new detail tiles on the terrain, trees, palms, boulders and shallow water, plus face-projected terrain tile UVs (D28).
- 2026-12-03 — 1.7c added a lab-only look comparison: pixel, HD pixel and soft stylised over the same diorama (D29).
- 2026-12-03 — 1.7d adopted the owner's "HD pixel + soft light" look everywhere. It adds half-size pixels on medium and high, a smooth toon ramp, emissive glow, a warmer grade and `smooth()` normals baked into GLBs, and removes the look switch (D30).
- 2026-12-03 — 1.7e rebuilt the broadleaf from smooth round clumps (new `sphere` primitive) and added bushes with red and gold flowers around the cabin.
- 2026-12-03 — 1.7f framed the path with sagging rope fences, added terracotta porch planters and flower patches, scattered rounded boulder clusters from the banks into the shallows, and gave the pines drooping tiers. Reviewed all four views and perspective against `cabin-exterior`.
- 2026-12-03 — 1.7g strengthened the one-buffer-pixel outlines around foliage clumps and props, extended them to low quality, and reviewed the before and after captures against all four references (D31).
- 2026-12-03 — 1.7h replaced the diorama placeholder with Gaspar's rounded chibi model, with swept hair, a short mullet, a loose tee, olive cargo shorts and chunky sneakers. Reviewed the four turntable angles and in-scene captures against `character.webp` (D32).
- 2026-12-03 — 2.1 refined the character's joint overlap and rest pose, verified all 16 joints, and added lab sliders for inspecting each axis at ±60°. Reviewed the four views at the 29 px reference scale.
- 2026-12-03 — 2.2 added special-node parsing and combined the character's rigid parts into one skinned mesh. The lab plays idle, walk and run at 12 fps and can hold a selected frame for review (D33).
- 2026-12-03 — 2.3 added camera-relative keyboard and touch input, a coarse-pointer joystick with Run and Interact controls, and a diorama readout for verifying input (D34).
- 2026-12-03 — 2.4 made the lab diorama walkable with speed-based poses, collision sliding, cabin stair and wall handling, and slope and water limits (D35).
- 2026-12-03 — 2.5 added damped orthographic follow with velocity look-ahead, reduced-motion support and pixel snapping after damping. The lab retains the opening cabin framing and drag-to-pan control (D36).
- 2026-12-03 — 2.6 added four eased diorama views and an integer zoom step with a dither dissolve. Keyboard, wheel, buttons and two-finger gestures share camera state, and reduced motion cuts instantly (D37).
- 2026-12-04 — 2.7 added the playable third-person explore camera, a saved mode switch, cabin and terrain clearance, dithered prop fades, distance tile filtering and tiered fog. Reviewed desktop and touch controls and the cabin doorway in the lab (D38).
- 2026-12-04 — 3.1 baked the seeded island height field with a northwest summit, southern beach, level clearings and connecting trails. Verified the closed coastline, sampled heights and north-up lab preview (D39).
- 2026-12-04 — 3.2 added the flat-shaded island mesh, palette biomes by height and slope, and draped trails with merged junctions. Reviewed four wide views and the beach approach in the terrain lab and measured 11 draw calls and 110,475 triangles on medium (D40).
- 2026-12-04 — 3.3 added the height-texture ocean, with stepped depth bands, shoreline foam, glints, reduced-motion support and high-tier swell. Reviewed four wide views and the beach in both cameras and measured 11 draw calls and 110,475 triangles on medium (D41).
- 2026-12-04 — 3.4 added five vegetation and rock variants, seeded instanced scatter with clear trails and reserved plateaus, and wind that respects reduced motion. Reviewed the four wide views and the beach in perspective, with a medium peak of 53 draw calls and 186,209 triangles (D42).
- 2026-12-04 — 3.5 put the playable island on the home page with a beach trail spawn, surfboards and a chair, and the cabin on its plateau. Verified a 36-second keyboard run from the beach to the north cliff rim and measured 57 draw calls and 145,106 triangles in the widest medium view (D43).
- 2026-12-04 — 3.6 added the dithered golden-hour sky, drifting low-poly cloud banks, the continuous sea horizon and scatter culling at the fog plane. Reviewed the sea, summit and cross-island views. The widest medium view used 57 draw calls and 145,106 triangles (D44).
- 2026-12-04 — 4.2 added the typed content model and section registry, filled in from the previous portfolio and the project READMEs (`docs/content-draft.md`), with nine projects, compressed screenshots and alt text. Everything still missing is marked `TODO(owner)`, and tests check schema, placeholders, links, image sizes and section ids.
- 2026-12-04 — 4.3 added the always-visible menu, the shared section components and static pages for About, Experience, Skills, Projects (list and nine details), Contact and CV, with canonical and Open Graph metadata, a sitemap, robots.txt and a 404 page. Content pages ship no JavaScript (D45). Verified without JS, the keyboard order and skip link, AA text contrast and heading structure at desktop and phone sizes.
- 2026-12-04 — 4.4 added panels over the island: a modal dialog with Esc, backdrop close, Tab wrap and focus return, synced with `?s=`. The menu opens panels on `/`, links inside a panel open other panels, and the world ignores keys while one is open. Section content loads with the first panel. Verified deep links, keyboard, mouse and reduced motion in a production build (D46).
- 2026-12-04 — 4.5 added the prerendered hero, idle island loading with progress, and saved quality, reduced motion and Lite mode settings. Verified first paint before world download, zero world requests in Lite mode, and portfolio access after WebGL context loss (D47).
- 2026-12-04 — 5.1 added 17 cabin furniture models, eight interaction anchors and a lab cutaway to review the furnished room. Reviewed the four dimetric views, wide, low and perspective. The medium preview peaked at 9 draw calls and 8,158 triangles (D48).
- 2026-12-04 — 5.2 made the furnished cabin walkable with doorway spawns, rotating cutaways, an integer interior zoom and temporary diorama mode. Verified keyboard, touch and reduced motion. The medium island overview peaked at 57 draw calls and 148,298 triangles (D49).
- 2026-12-04 — 5.2 fixed the cabin zoom to preserve render resolution through the doorway. The closer view uses more render pixels per metre, and quality remains controlled by Settings and Auto.
- 2026-12-04 — 5.2 enabled Explore in the cabin with shorter orbit distances and clearance around the door and furniture. The camera mode remains selectable indoors (D50).
- 2026-12-04 — 5.2b grew the cabin to 11 × 8 m with nine log courses and twice the floor area. The furniture is grouped into workstation, lounge and stove zones, with open floor for later pieces. The porch, steps and trail stay in place. On narrow screens the interior frame keeps the player in view. Reviewed four diorama views, indoor explore and a 390 × 844 phone. The building uses 3,720 of its 4,000 triangles (D51).
- 2026-12-04 — 5.2b kept the bottom log course of cut walls and turned the porch boards along the front wall, so the threshold between porch and interior stays readable while walls are faded (D52).
- 2026-12-04 — 5.3 connected the six cabin objects to portfolio panels, with a nearby prompt, Tab selection and collision-aware click or tap to walk. Verified keyboard, mouse and touch, and checked that a panel blocks world input. The widest Medium island view measured 57 draws and 149,026 triangles (D53).
- 2026-12-04 — 5.4 added the interact, sit and type poses with a two-frame blend between clips. The computer walks to the chair, hops on and types before Projects opens, and moving stands the player up. Other objects turn and reach, opening on the touch. Reduced motion cuts to each result. Reviewed frame-stepped captures in the cabin (D54).
- 2026-12-04 — 5.5 connected the menu to all six cabin objects. Panels open immediately while the camera travels in diorama, and closing restores Explore when it was active. Verified the beach jump, a walk up the porch steps, keyboard, mouse, touch and instant arrivals with reduced motion (D55).
- 2026-12-04 — 5.6 added a depth-tested dithered player silhouette in both cameras and on all tiers. Reviewed full roof and tree occlusion and partial doorway occlusion. Wide Medium island views measured 58 draws and 150,218 triangles (D56).
- 2026-12-05 — 5.2c corrected camera clearance around the cabin's open doorway so Explore keeps its heading while the player walks through at either orbit distance.
- 2026-12-05 — 6.1 added stepped chimney smoke and three porch butterflies in one draw. Smoke fades with the cabin roof, and reduced motion holds the sprites and wind while water drifts at one fifth speed. Reviewed both cameras and the cabin's steady window glow. The widest Medium island view measured 59 draws and 150,234 triangles (D58).
- 2026-12-05 — 6.3 improved keyboard focus and the island controls' landmark and layout. Added the island social card and Person structured data, and verified sitemap coverage. Lighthouse scored 100 for accessibility and SEO on all 16 indexable routes. Axe found zero violations across 68 desktop and phone scans.
- 2026-12-05 — Split Phase 7 into ten steps (7.1–7.10), with Life & travel content as an owner step.
- 2026-12-05 — 7.1 carved a winding river from below the summit over a 7.6 m waterfall to the west end of the beach, with a shallow ford on the forest trail. Water is one grid-aligned mesh with depth bands, downstream ripples, waterfall streaks and plunge foam, and the player wades only the edges and the ford. Reviewed all four wide views, the waterfall in diorama and Explore, the ford and the Low tier. Medium wide views measured 59 draws and 144,738 triangles. The world chunk budget rose to 260 KB (D60, D61).
- 2026-12-05 — 7.2 added waterfall spray and mist to the shared ambient draw, surf at the river mouth, and seeded reeds with cattails, ferns and boulders along the banks, with boulders flanking the plunge pool. Reviewed all four wide views, the waterfall in diorama and Explore, the ford and the Low tier. Medium wide views measured 60 draws and 159,780 triangles, which reaches the draw budget (D62).
- 2026-12-05 — 7.3 replaced the forest trail ford with an arched plank bridge and restored the river's normal depth. Verified walking and running both ways in both cameras, rail collision, touch controls and Explore clearance above and below the deck. The bridge shares the beach gear draw. Medium island overviews measured 60 draws and 160,267 triangles (D63).
- 2026-12-05 — 7.5 added Life and Travel pages and panels, a public-domain Natural Earth basemap, and numbered pins for future trip entries. Verified navigation without JavaScript and in Lite mode. Both new pages scored 100 for Lighthouse accessibility.
- 2026-12-05 — 7.4 (partial): added the owner's Life text. Travel now paints visited countries on a Natural Earth country map instead of pinning dated places, and lists their names below. It uses a preview country list until the owner provides the real one. Travel will open from the campervan (D64).
- 2026-12-06 — 7.6 added the campsite: a two-tone campervan with a loaded roof rack, a ridge tent with a lantern, a stone-ringed campfire with glowing embers, log seats, crates and a trodden clearing at the end of the forest trail. Flickering flames and smoke join the ambient sprite batch, and the props join the outdoor merged draw, so all four Medium overviews stay at 60 draws (D65). Reviewed all four views, the overview, Explore and the Low tier.
- 2026-12-06 — Removed the Life and Travel sections (D66). The cabin's world map is now painted with the visited countries at build time, and interacting with it opens a close-up panel with the detailed map and country list. 7.7 was dropped, and location `ix_*` anchors move to Phase 8.
- 2026-12-06 — 7.8 added the lighthouse on a raised east headland knoll: a banded tower with a gallery and a glowing lamp room, a keeper's cottage, a rail fence along the seaward rim, and stone steps with handrails whose treads are derived from the terrain. The beam is a world-fixed sprite in the ambient batch that turns in 15° steps and holds with reduced motion. Everything static joins the outdoor merged draw, so all four Medium overviews stay at 60 draws (D67). Reviewed all four views, the overview, Explore on the steps and the Low tier.
- 2026-12-06 — 7.9 raised the peak to a 55 m snow horn with spurs, broken cliff bands with pine ledges, and tall stretched-boulder crags. The snow line streaks down the gullies and leaves steep faces bare, and pines and rocks near it are dusted with snow by a shader tile swap. A lift trail climbs from the campfire clearing to a reserved lift base flat. Offsetting the tree batch grid brought all four Medium overviews down to 58 draws, at 187,891 triangles (D68). Reviewed all four views, the overview, Low, and Explore from the beach, the forest trail and the campsite.
- 2026-12-06 — 7.10 added the ski lift from the lift trail's end to a shelf below the summit. It has a log base station with a mustard boarding line and a ticket hut, a stone-hutted top station, two metal pylons, two cables sagging 8% of each span, and 11 mustard chairs. The line is computed from the baked terrain: each pylon is raised until the chairs clear the ground, and the generators get the heights through manifest params. Everything joins the outdoor merged draw, so all four Medium overviews stay at 58 draws, at 190,021 triangles. The base station carries the reserved `ix_ski_lift` anchor (D69). Reviewed all four views, the overview, both stations, Low and Explore up the lift trail.
- 2026-12-06 — Fixed the Explore camera swinging between headings inside the cabin. Blocked arms now rise over furniture at the same heading, and the camera turns only when boxed in, as one smooth orbit turn (D70).
- 2026-12-06 — Fixed the indoor Explore camera snapping in and out near the door: the merged exterior props' bounds reached into the room, so they no longer count as interior camera obstacles, and the arm eases back out more slowly indoors (D70).
- 2026-12-07 — 7.11 replaced three's GLTFLoader with a small GLB reader for our own models, tested against GLTFLoader on all 54 models. The deferred world scripts fell from 259,998 to 244,830 bytes, leaving 15,170 bytes for Phase 8. `npm run build` now fails when a byte budget is exceeded. `npm run preview` serves the export on the LAN, and `/?stats` shows fps, worst frame, draws and triangles for the owner's phone check (new owner step 7.12). The Medium overviews still measure 58 draws and 190,021 triangles (D71).
- 2026-12-08 — Set the draw and triangle budgets per quality tier after a stress test on the target laptop iGPU: Medium and High ≤ 120 draws and ≤ 500k triangles, Low unchanged at ≤ 60 and ≤ 200k until a phone is measured (D72). Added Phase 7b, island polish and life, before Phase 8 (D73).
- 2026-12-08 — 7.12 (partial): a high-end phone held a steady 60 fps on High in both cameras at 42 draws and 219k triangles. A mid-range phone, the zoomed-out view, and Low and Auto are still to be measured.
- 2026-12-08 — 7b.0 decided by the agent on the owner's request: a snow mantle near 30 m, and crabs, rabbits, deer, mountain goats and dolphins in their own zones, animated in stepped pose frames. Phase 7b also gains more small life (dragonflies, drifting leaves, sea-stack spray, campfire sparks, cottage smoke) and full scatter on Medium (D74).
- 2026-12-08 — 7b.1 chose ground types from a smooth slope instead of each flat-shaded triangle's own, so grass, rock, cliff and snow edges follow the landform rather than the 2 m triangles, with the same world-space ragging as the height bands. Reviewed all four overviews, the peak, the lift trail and the campsite in both cameras, and the beach. Medium overviews still measure 58 draws and 190,021 triangles.
- 2026-12-08 — 7b.2 reshaped the rocky coast: sea cliffs now rise as a steep 4 m face whose top wanders between 5 and 11 m, grass runs to their edge, and the cliff tile is one shade darker so the faces read as purple-brown rock. Rock is painted only on steep faces and a band at the waterline. 18 seeded sea stacks stand off the rocky coast on hidden shoals the ocean rings with foam. Reviewed all four overviews, the beach, the headland and the east cliff in both cameras. Medium overviews measure 58 draws and 193,099 triangles.
- 2026-12-08 — 7b.3 reshaped the peak: the summit rises from 55 to 64 m on a concave cone (`peak.profile`), with a wider, taller horn, sharper rock spurs between the gullies, and a snowy 43 m shoulder to the east-northeast behind a shallow saddle (`peak.shoulder`). The lift flats, the campsite and the river's surfaces are unchanged, and the waterfall keeps its drop. Reviewed all four overviews, the peak from the beach and the trail in Explore, and the waterfall in both cameras. Medium overviews measure 58 draws and 190,889 triangles.
- 2026-12-08 — 7b.4 replaced the mountain's bare rock: from 12 m up only steep risers stay cliff, broken slopes are a new lighter `scree` tile strewn with loose rocks, gentle ground turns to a new `alpine_grass` tile 12 m below the snow line, and bare rock is a thin fringe under the snow. Scatter adds squat dwarf pines, boulders and tufts, with snow drifts against boulders just under the line. Small rocks keep only their flat tops dusted with snow. Added `top-station`, `downhill` and `uphill` lab views. Reviewed all four overviews, the lift trail, the summit path and the top station in Explore. Medium overviews measure 59 draws and 228,947 triangles.
- 2026-12-08 — 7b.5 laid a snow mantle over the top third: the snow line drops from 35 to 30 m, snow fills the gullies and ledges while ridge crests (from a new per-vertex ridge measure) and steep faces stay rock as ribs, and the top of the horn is a white cap. A world-space 2 × 2 dither forms the edge and fades to a plain edge below pixel size, and snow patches lie on flat shelves below the line. The snow ramp turns lilac in shade and pink in light. The outdoor props got their own material so roofs above the line, like the top station's, carry snow. Drifts now take the slope across their reach and number 25. Reviewed all four overviews, the summit path, the top station and the lift line. Medium overviews measure 59 draws and 222,297 triangles.
- 2026-12-08 — 7b.6 added two snow sprite kinds to the ambient batch: a plume of eight wisps streaming west-southwest off the summit and sinking down the lee, which reads beside the horn in the default view, and 28 flakes falling and swaying around the top station. Both hold with reduced motion. The ambient batch stays one draw, and Medium overviews still measure 59 draws.
- 2026-12-08 — 7b.7 roughened the trails: world-space noise wanders each clip edge by ±0.22 m while the walkable width and colliders keep the trail's own width, a darker rim tile (`path_dirt_rim`, `path_sand_rim`) borders the worn centre, and the outer 0.2 m frays into the grass in 2 × 2-texel blocks. Seeded grass tufts, pebbles and flower clumps line each trail's sides from its data, clear of rivers, the beach, snow and the sites. The flowers join scatter as a new model (D76). Reviewed the bridge, campsite, cabin and overview in the diorama, and the beach, forest and lift trails in Explore. Medium overviews measure 60 draws and 231,585 triangles.
- 2026-12-08 — 7b.8 gave the trails their own structures, declared on each trail (D77). The lift trail now crosses the scarp below the lift base by one switchback at 15° and 20° instead of climbing it at 39°, with a rope fence along the upper leg's drop, then eight stone steps straight up the scarp's top. The headland steps became the headland trail's flight in the same generalised `trailSteps.ts`. Timber signposts with an arrow board per trail stand at the cabin trailhead, the campsite and the lift base. Reviewed the switchback, the lift base, the campsite, the trailhead and the headland in both cameras. Medium overviews measure 60 draws and 233,003 triangles.
- 2026-12-08 — 7b.9 grouped the trees: a low-frequency grove mask crowds broadleaf trees and pines into dense groves with bushes and ferns beneath and forest floor under them, and leaves open meadows with clumped meadow flower patches between. Palms thicken along the back of the beach with red and gold flowering bushes. Trees keep their trunks apart across layers. Medium now draws the full scatter, and Low keeps none of the grove infill. Reviewed all four overviews, the zoomed-out and Low overviews, the bridge, the cabin, and the beach, forest trail and headland in Explore. Medium overviews measure 71 draws and 446,379 triangles, and Low 54 draws and 183,659.
- 2026-12-08 — 7b.10 filled the island with small life, all in the one ambient draw: gulls looping over the beach and the headland, a raptor circling the peak, a nine-bird V that crosses the island once every 90 s, silver fish leaping offshore and in the plunge pool with a splash where they leave and land, blinking fireflies at the campsite and the forest edge, butterflies over meadow flowers, red dragonflies over the river, golden leaves falling downwind out of grove crowns, surf thrown up on the sea stacks, sparks over the campfire and smoke from the keeper's cottage. Each kind has a pure, tested sample function, and its places come from `ambientLife` and the scatter (`ambientPlaces`). Reduced motion holds them all. Reviewed the lighthouse, the waterfall pool, the river, the meadow, a grove, the campsite, a sea stack and the overview in the diorama, and the beach and waterfall in Explore. Medium overviews measure 71 draws and 446,741 triangles.
- 2026-12-08 — 7b.11 added the shared fauna batch and four placeholder beach crabs, two on Low. They idle, wander, scuttle away from the player, and return home when clear. Three pose geometries swap at 10 fps and hold with reduced motion. Reviewed the beach in both cameras and the four overviews. Medium overviews measure 72 draws and 447,925 triangles. World scripts are 258,471 bytes gzipped (D78).
- 2026-12-08 — 7b.12 added the five wildlife species with three poses each. Crabs scuttle into the surf, rabbits hop through the meadow, deer gallop into cover, goats leap between crag ledges, and dolphins breach off the south and east coasts. Reviewed all five species in both cameras and checked the four wide views. Low keeps one animal per population and reaches 60 draws in the overview without WebGL multi-draw. Medium overviews measure 72 draws and 451,425 triangles (D79).
- 2026-12-08 — 7b.13 reviewed all three tiers across the four wide diorama views and five Explore viewpoints. Low peaks at 60 draws and 185,961 triangles in the wide diorama without multi-draw, so its current scatter density fits. Recorded the measurements, the earlier 7.12 phone reading and the remaining differences from the island reference.
- 2026-12-08 — 7b.14 separated all 15 wildlife ranges. Four crabs cover different stretches of beach, three rabbits use separate clearings, two deer graze along different parts of the river, and two goats use separate parts of the mountain. Four dolphins use individual offshore circuits. Reviewed the wide views and the wildlife in Explore. Low still shows six animals and reaches 60 draws in the overview without multi-draw.
- 2026-12-08 — 7b.15 moved the lift-side goat to a north-face ledge and spread flurries across the snow mantle. The terrain-based snowfall thins toward the patchy snow line and shares the existing ambient draw. Reviewed the mountain in all four wide views and checked the ledge, snowy slopes and snow line in Explore. Low reaches 60 draws and 186,987 triangles in the overview without multi-draw.
- 2026-12-08 — 7b.16 replaced the two leaning porch surfboards with a lidded oak rain barrel with iron hoops and a brass tap. Reviewed the barrel from all four sides and walked through the cabin doorway in both directions. The barrel joins the cabin's merged draw. Medium overviews measure 72 draws and 452,631 triangles.
- 2026-12-08 — 7b.17 reshaped the cabin and beach surfboards into a pointed shortboard with a squash tail and a longer board with fuller, rounded ends. The cabin snowboard has a narrower waist and raised rounded tips. Reviewed the two models from four sides and in both world cameras. Medium overviews measure 72 draws and 452,967 triangles.
- 2026-12-08 — 7b.18 gave the desk a compact keyboard with individual key tops on a sloped case and a rounded mouse with a button split and scroll wheel. The mug moved to the desk's far end, clear of the lamp and keyboard, with its handle toward the chair. Reviewed the desk in the lab and in all four interior views. The computer is 300 triangles (the `small` limit), and Medium overviews measure 72 draws and 453,075 triangles.
- 2026-12-08 — 7b.19 added texel-grid deck art to the shared board helper. The beach shortboard now has two terracotta pinlines on both faces instead of its band. The cabin's long board shows a framed sunset, its shortboard hot-rod flames, and the snowboard a snow-capped peak under two stars. Reviewed the rack in two interior views and the beach in all four. Medium overviews measure 72 draws and 453,351 triangles.
- 2026-12-08 — Owner request: the travel list now includes Canada and no longer Russia. This updates the cabin's painted world map and the travel panel. Reviewed the map in the cabin.
- 2026-12-08 — Owner request (D80): removed the world map and the countries visited. `content/travel.ts`, the world map panel and `?s=world-map`, the country SVG and the wall map rasteriser are gone. An empty `wall_frame` with a blank mount hangs where the map was, and it opens nothing.
- 2026-12-08 — Owner request: removed the Dentist Website, Sofia’s Stellar, Hyades Bank and Revelio projects, with their screenshots and draft entries. Five projects remain.
- 2026-12-08 — Owner provided the SkyGrid repo link (github.com/GasparBonari/skygrid).
- 2026-12-08 — Owner request: project cards show a short summary instead of tech tags. Summaries for SkyGrid, Vertexa Labs, ExoAstroverse and SwiftCart are drafted from the live sites and old portfolio labels, pending the owner's check. Project pages still list the tech.
- 2026-12-09 — Planned Phase 7c (first impression): the home opens on the whole-island overview beside the hero and Explore flies down to the character, with a controls hint, compass and cabin marker on landing (D81–D84). Specs in SPEC §7, ARCHITECTURE → Camera → Arrival and ART_DIRECTION → UI → First visit. Added the owner's `landing-concept` reference.
- 2026-12-09 — 7c.0 trimmed lab-only code and terrain shader comments from the production world scripts, saving 547 gzipped bytes. The old cap left 1,285 bytes, 2,715 short of the target, so D83 raises the cap to 265,000 bytes. The export has 6,285 bytes free, and the four Medium lab overviews and beach Explore match their previous screenshots and render counts.
- 2026-12-09 — 7c.1 opens home on the fitted, snapped island overview. Explore cuts to the beach in the saved camera, and portfolio panels open over the overview without travel. The lab shares the projection and can preview left and bottom insets. Low and Medium meet their draw and triangle budgets at all three checked sizes. World scripts use 259,266 gzipped bytes, leaving 5,734.
- 2026-12-09 — 7c.2 set the hero beside the island on wide screens and below it on compact screens. The overview reframes around the card or sheet, and the canvas fades in while the hero still paints before world JavaScript. Medium and High ran at 30 fps. Low and reduced motion held one frame, and the covered or hidden overview made zero steady-state draws. Desktop and phone Axe scans found zero violations, and tab order matched 7c.1. World scripts use 259,471 gzipped bytes, leaving 5,529.
- 2026-12-09 — 7c.3 added the two-second flight from the map to the beach. The camera pans ahead of the zoom and draws the snapped play frame before handing off to the saved camera. Keyboard, pointer, wheel and touch can skip with a dither dissolve, and menu travel waits for one beach frame. Medium measured 60 fps with a 16.8 ms worst frame on Iris Xe. World scripts use 259,977 gzipped bytes, leaving 5,023.
- 2026-12-09 — 7c.4 added the controls hint and compass. The hint shows the keyboard or touch controls for the current camera 300 ms after landing. It leaves after 4 s of movement, its close button or 15 s, and doesn't return once seen. Settings lists the controls. The compass follows the diorama view and the Explore heading through a CSS variable. Compact layouts move both into the page flow, and the hint hides under the Prompt (D85). Neither overlaps the menu, camera buttons, touch controls or Prompt at the three sizes, and Axe found zero violations. World scripts use 259,983 gzipped bytes, leaving 5,017.
- 2026-12-09 — 7c.5 added the cabin marker. A new `fx_door` anchor on the cabin's door header is projected after landing and published when it moves by 0.5 % of the viewport. On screen, a pinned paper label sits over the door in all four views and in Explore. Off screen, an edge chip with an eight-way pixel arrow points toward the cabin, and from the bottom edge when the cabin is behind the camera (D86). Entering the cabin or opening any panel, including a direct `?s=` link, sets `cabinFound`. The marker hides indoors, where the Prompt lives, and under panels. Axe found zero violations. World scripts use 260,124 gzipped bytes, leaving 4,876.
- 2026-12-09 — 7c.6 shows the island share image behind the hero when the world can't run. It covers the screen with pixelated scaling and is anchored right beside the card on wide screens. Refreshed the 1200 × 630 share image from the current island: a High lab overview reduced to 256 colours, 121 KB. Lite, no WebGL2 and a forced context loss show it at 1920 × 1080, 1280 × 720 and 390 × 844. The normal path made no request for it in dev or production. Axe found zero violations in every state, and Lighthouse accessibility on `/` scored 100.
- 2026-12-09 — Removed the cabin marker's off-screen edge chips at the owner's request (D86). The pinned label still sits over the door when it's on screen and hides otherwise. The edge clamp module and its test are gone.
- 2026-12-09 — With Explore saved, the arrival flight now follows through into the Explore camera (D87). It's one 3-second eased move: the orthographic zoom hands over to a matching 0.5° perspective telephoto, which widens and dollies onto the Explore pose, with fog and scatter culling offset so nothing pops. Held lab frames change evenly across the handoff, and the last frame matches landed Explore (0.2 % of pixels differ, from ambient animation). Skipping in either leg dissolves into Explore, and the diorama flight is unchanged. World scripts use 260,890 gzipped bytes, leaving 4,110.
- 2026-12-09 — Owner request (D88): the cabin world map is back. It's painted on the wall frame with Asia (without Russia), South America and Canada in `roof_2`, `sand_2` elsewhere and a `paper_3` Greenland. The Natural Earth outlines now live in `art/maps/world.svg`, which nothing serves. Cells vote by colour, and painted islands too thin for a cell (Japan, Taiwan) still get one. It remains decoration: no panel, anchor or content list. Reviewed the map in the cabin.
- 2026-12-09 — Owner request (D89): removed the summit's spindrift plume, which read as smoke coming out of the mountain. The falling flakes stay. Added 7c.6b for summit clouds and blowing snow.
- 2026-12-09 — 7c.6b put snowing clouds at the top of the peak (D90), with no new draws. Five flat-bottomed clouds in the sky banks' colours ring the upper horn below its tip, growing and shrinking as they drift. Snow comes only from them, at the owner's request: flakes fall from each cloud's base onto the slope beneath. A dashed snow shaft under each cloud was tried and removed at the owner's request; flakes alone carry the snowfall, about 40 per cloud. The old snowfall over the whole snow mantle and the crest streaks are gone. Reviewed in the arrival overview, held and moving, and from the south in far Explore. The owner accepted the look. Overviews measure 72 draws and 452,605 triangles on Medium, 72 and 471,035 on High and 55 and 187,141 on Low, unchanged in draws; far Explore on High measures 58 draws. In Explore at the top station, flakes fall in view while the clouds stay above the frame and clear of the station.
- 2026-12-09 — Owner request (D91): removed the Experience section: its content file, `/experience` page, panel and menu entry. The coffee-table notebook now opens About, and the photo frames are decoration. The cabin marker reads "About, projects & CV".
- 2026-12-09 — Owner request: added the CV as `public/cv.pdf`, downloaded as "Gaspar Bonari.pdf" from the CV section and the cabin documents. The CV section shows only the download: education, its content file and the date formatter are gone. About now matches the CV: "Senior Full Stack Developer" (also in the hero and page titles), more than six years of experience, and the CV's expertise line.
- 2026-12-09 — Owner request (D92): Explore is now the default camera. The arrival flight descends into it on a first visit, and settings saved before the change move to Explore once (settings store version 1).
- 2026-12-09 — Owner request (D93): Auto quality now starts at High on desktops (fine pointers) instead of Medium, and still at Low on touch devices. A desktop below 55 FPS steps down to Medium after 10 s and stays there for the session.
- 2026-12-09 — 7c.6c wrapped and buckled the backpack straps and added relaxed, focused and grinning expressions (D94). Reviewed four lab views, pose and expression changes with reduced motion, and idle and running in Explore. The GLB is 1,198 triangles and the active character remains one draw per pass. The pack is slimmer and the face and buckles read in fewer pixels than in the reference.
- 2026-12-09 — 7c.6d rebuilt the mullet as one tapered shape with two uneven nape tips and shallow swept locks. Reviewed all four lab views and the rear and side in Explore. The nape sits closer to the neck than in the reference. The GLB is 1,190 triangles and the character still takes one draw per pass.
- 2026-12-09 — Widened the 7c.6d nape at the owner's request. The ends flare behind both ears in the turntable and Explore views. They form two broad sweeps with fewer individual tufts than in the reference. The model stays at 1,190 triangles.
- 2026-12-09 — Restored the narrower 7c.6d mullet at the owner's request. The rebuilt GLB and the character in the lab capture match the tapered version from before the widening pass.
- 2026-12-09 — Restored the original crown, fringe and mullet from the committed model after the owner clarified which version they wanted. Reviewed the four lab views with the 7c.6c straps and expressions. The GLB is 1,198 triangles.
- 2026-12-09 — Running now uses the relaxed expression at the owner's request (7c.6c). Verified the run pose in the character lab and Explore.
- 2026-12-09 — 7c.6e recoloured the backpack deep teal with a lighter teal pocket. Checked the colour contrast in Explore and the Low turntable. The GLB stays at 1,198 triangles and the character takes one draw per pass.
- 2026-12-09 — Matched the shoulder straps to the deep teal backpack (7c.6e). Checked strap contrast against the cream shirt in Explore and the Low turntable.
- 2026-12-09 — 7c.6f removed the compass and its Explore heading updates (D95). Verified both cameras and their buttons on desktop and phone layouts in the static export. The landing concept still depicts a compass.
- 2026-12-09 — 7c.6g painted a coral sun and curling teal wave on both cream decks of the beach midlength. The beach gear uses 696 of 1,500 triangles. At 1280 × 720 and 390 × 844, the overview uses 55 draws and 187,331 triangles on Low and 72 draws and 452,795 triangles on Medium. World scripts use 261,618 gzipped bytes, leaving 3,382.
- 2026-12-09 — 7c.6h put a shortboard with a curved nose, a teal tail and an ochre stripe on the campervan rack. Reviewed both world cameras and all four lab angles. The van uses 1,146 of 3,000 triangles. At 1280 × 720 and 390 × 844, the overview uses 55 draws and 187,477 triangles on Low and 72 draws and 452,941 triangles on Medium. World scripts use 261,618 gzipped bytes, leaving 3,382.
- 2026-12-09 — Replaced the beach midlength's wave and sun with diagonal deep teal, cream and seafoam colour blocks on both faces (7c.6g, owner request). Beach gear uses 668 triangles. At 1280 × 720 and 390 × 844, the overview uses 55 draws and 187,449 triangles on Low and 72 draws and 452,913 triangles on Medium. World scripts use 261,618 gzipped bytes, leaving 3,382.
- 2026-12-10 — Painted Europe in terracotta on the cabin world map, with Russia in sand (7c.6i, D96). Reviewed the map in the cabin and the model lab. The model uses 190 of 300 triangles.
- 2026-12-10 — 7c.7a refreshed the landing layout and exploration HUD from the owner's references (D97). Checked three viewport sizes, both cameras, reduced motion, keyboard and touch, Lite mode and static navigation. The live island supplies the art, and the shortcuts lead to About, Projects and Skills. The mockups also show painted clouds, destination pins and illustrated activity cards. Overview draw and triangle counts and the 3,382-byte world script headroom are recorded in Performance budgets.
- 2026-12-10 — Removed the landing shortcut strip at the owner's request (7c.7a). About, Projects and Skills are available from the header.
- 2026-12-10 — Replaced the landing social link text with GitHub, LinkedIn and email icons (7c.7a). Each link keeps its accessible name.
- 2026-12-10 — Moved the Settings trigger off the landing screen (7c.7a). It appears during Explore. The Lite-mode landing includes a direct way to turn Lite mode off.
- 2026-12-10 — Restyled all information dialogs and Settings in the landing palette (7c.7a, D98). Short dialogs fit their content. Longer dialogs keep Close within reach during scrolling.
- 2026-12-10 — Reused the hero's social icons in the About and Contact dialogs (7c.7a). Contact pairs the envelope icon with the visible email address.
- 2026-12-10 — Removed the borders around popup social icons (7c.7a).
- 2026-12-10 — Open GitHub and LinkedIn profile icons in new tabs from the hero and dialogs (7c.7a).
- 2026-12-10 — Show a compact controls hint after each arrival (7c.7a, D99). Desktop uses stacked WASD keycaps and the actual interaction and camera bindings. The hint expires after eight seconds or sooner with movement or dismissal.
- 2026-12-10 — Replaced the persistent camera button row with a single Camera control (7c.7a, D100). The view actions are available on demand.
- 2026-12-10 — Simplified the Settings card with a shared title and Close row, responsive display fields, a Lite mode switch, and an expandable controls guide (7c.7a, D101).
- 2026-12-10 — Put the loading view in the map frame with a walking sprite rendered from the character model (7c.7a, D102). Reduced motion holds the sprite still. The sprite adds 15,912 bytes to the asset budget, and world scripts use 261,632 gzipped bytes, leaving 3,368.
- 2026-12-10 — Removed the Built with section from project details and added the owner-provided source links for Vertexa Labs and ExoAstroverse (7c.7a).
- 2026-12-10 — Replaced the loading walk cycle with a standing wave rendered from the same character model (7c.7a, D102).
- 2026-12-10 — Added Phase 7d (feel and delight) at the owner's request. 7c.7b now waits for it.
- 2026-12-10 — 7d.1 put pixel pins over the cabin, beach, campsite, ski lift and lighthouse on the landing overview (D103). Hover, focus or a first tap shows a card. Choosing a pin starts Explore from that place, and reduced motion cuts straight there. Checked 1920 × 1080, 1280 × 720 and 390 × 844, keyboard, touch and four landings. World scripts use 262,001 gzipped bytes, leaving 2,999.
- 2026-12-10 — 7d.2 added the landing entrance. The name wipes in by pixel steps and the rest rises in turn, all in CSS and done by 0.9 s. The island appears through a 4×4 dither dissolve, and the hero actions, profile icons and pins press 2 px. Checked frames at 1280 × 720 and 390 × 844, reduced motion (no animations run), the page without JavaScript and the press offset. The Accept wording now says the hero is clickable throughout, since the name is still wiping in at first paint.
- 2026-12-10 — 7d.4 added a sailboat sailing out and back across the south-east sea and a whale off the east coast that rises, spouts and dives flukes-up. Both join the fauna batch as `seaTraffic`, and a `phased` arc shows the whale's poses in turn. Frames 2 s apart at 1280 × 720 show the boat moving on every frame and the whale spouting twice in 12 s. The overview uses 55 draws and 187,843 triangles on Low and 72 draws and 453,307 on Medium. World scripts use 262,146 gzipped bytes, leaving 2,854.
- 2026-12-10 — 7d.5a: the owner gave the About facts (Remote, 6+ years, React · TypeScript · Python, English and Spanish fluent) and chose the island character as the portrait.
- 2026-12-10 — 7d.5b rebuilt About around a portrait card (D104): the character still, the name and the facts beside the text, with Download CV, Get in touch and the profile links below. The role replaces the repeated name as the heading. The card stacks and fills the width on phones. Checked the dialog and `/about` at 1280 × 720 and 390 × 844, `/about` without JavaScript, and Get in touch opening Contact inside the dialog.
- 2026-12-10 — 7d.6 made dialogs unfold from a middle strip in four steps over 160 ms, put a 2 px ink dither over a lighter tint behind them, and gave Close, section buttons, bordered links and the controls guide a 2 px ledge and press-down. Closing stays instant. Checked the animation timing, the backdrop, Escape and focus return, the press offset, and no animation with reduced motion.
- 2026-12-10 — 7d.7: hovering or focusing a project card lifts it 2 px onto a ledge and grows its cover 4 px past each edge, both in two steps. The cover keeps its native sharpness because it grows by whole pixels instead of a fractional scale. Touch keeps the static card. The owner chose no tech tags on the cards. Checked `/projects` and the dialog with mouse and keyboard, a phone profile, and `/projects` without JavaScript.
- 2026-12-10 — Owner request: project detail pages show the same parts for every project. SURFBIT's README description is now a hidden placeholder like the others, since the remaining READMEs are the Vite template or missing. Descriptions return once all five have one.
- 2026-12-10 — 7d.8 added footsteps to the ambient sprite batch: every running footfall on grass and paths kicks up an earth-coloured dust puff that rises and thins in half a second, and every footfall on the beach, walking or running, leaves a `sand_0` print that lies on the slope, holds for a second and dithers away by two. Rock, snow, water, floors and steps raise nothing, and reduced motion clears every mark. The sprite batch's per-instance kind is now a flat varying: perspective interpolation across a quad lying on the ground let some fragments miss their kind and draw as butterflies. Explore on Medium shows 50 draws and 212k triangles, the diorama 38 and 288k. World scripts use 262,933 gzipped bytes (787 more, leaving 2,067).
- 2026-12-10 — 7d.10 added the island's sound, off by default, with a Sound switch in Settings (D105). Waves swell and break, loudest on the shore, and the wind gusts, rising toward the summit; the owner dropped footstep sounds. Both are synthesised from noise with Web Audio in a 1,054-byte chunk that downloads only when Sound is turned on, so there are no audio files to download or license. Reading a section turns the island down; a hidden tab suspends it. The budget script gained a Sound scripts line (≤ 6,000 bytes). World scripts use 263,207 gzipped bytes (274 more, leaving 1,793). Assets are unchanged.
- 2026-12-10 — 7d.11 lettered the junction signposts (D106). Each board names where its trail leads, in dark capitals five texels tall on the world's 16-texel grid, reading from the post toward the arrow's point on the front and the right way round on the back; boards grow to fit their names. The trailhead post gained a Cabin board beside Lighthouse, Campsite and Beach; the campsite post reads Ski lift and Cabin, the lift-base post Campsite. The labels are data in `islandDef`, and scatter keeps clear along each board. The names read in the diorama at its nearest zoom on Medium and in Explore from the junction. The signposts have 572, 236 and 184 triangles and stay in the outdoor merged draw. World scripts use 263,407 gzipped bytes (200 more, leaving 1,593); assets use 1,187,710 bytes.
- 2026-12-10 — Split Phases 8–10 into steps at the owner's request. Phase 8 covers location interactables, the game core, a game host with its own budget line, snowboard art, course, riding, tricks, polish, map mode and an owner review. Phase 9 reuses the core and host for surfing. Phase 10 covers time-of-day presets, a clock setting, night lighting, weather, ski lift motion, sea life, more sound, the owner's easter eggs and vista points. Emotes and i18n stay outlined after Phase 10.
- 2026-12-10 — 8.1 shared focus, model picking and approach routing between the cabin and outdoor props. The ski lift's base anchor shows “Ride the lift” and plays the reach pose. Checked the cabin's About panel, both cameras, keyboard and mouse on desktop, and tapping the lift from the landing pin in the phone layout. The phone's Explore camera can line up with a station post, so the existing dither silhouette shows through it. World scripts use 263,747 gzipped bytes, leaving 1,253, with no new draws or assets.
- 2026-12-10 — 8.2 added the three-second countdown, pause and retry states, trick combos, versioned per-game bests and the overlay. Checked keyboard and touch, focus return, the result live region, reduced motion and record reloads in a temporary browser preview. The overlay shares the portfolio dialog styling. The captures use an island still until the game host arrives in 8.3.
- 2026-12-10 — 8.3 the lift starts a game. The island scene stays in memory with its frame callbacks held while the game draws in the same canvas and pipeline. The swap uses the dither dissolve, and reduced motion cuts. A stub plays a flat slope through the full overlay flow. Opening a panel from the menu pauses a run, and leaving returns the player to the same spot and camera with focus on the prompt. Checked the production export with mouse, keyboard and touch at 1280 × 720 and 390 × 844: no game code downloads before the game starts. Game scripts use 7,052 gzipped bytes per game against the new 40,000 line. World scripts use 263,785 (38 more, leaving 1,215) after the `?stats` readout became its own chunk. Game chunks take world code from a kit prop, since importing it split the world chunk and cost 5,952 bytes (D107). The stub uses the island's sky and sun with a placeholder rider until 8.4b and 8.6.
- 2026-12-10 — 8.4a skipped at the owner's choice; 8.4b split into course art (8.4b) and the rider (8.4c). 8.4b adds the run's props as generators: red and blue slalom gates (244 triangles each), a mustard course flag (88), a packed-snow kicker in two sizes (90) and a timber finish arch with a chequered banner under a red shingled gable (292). No new colours. ART_DIRECTION gains a Snowboarding section for the run, its props and the rider. Reviewed in the lab from four views.
- 2026-12-11 — 8.4c adds the snowboard outfit (936 triangles) and board (264). All 16 joints match the exploration rig, and the boots stay in the bindings across six poses. Reviewed all 24 pose views in the lab. The deck artwork reads as cream and seafoam accents on Low. World scripts use 263,785 gzipped bytes, leaving 1,215.
- 2026-12-11 — The site is named *A World of My Own*. The home tab and social card read "A World of My Own · Gaspar Bonari", other pages keep "<page> · Gaspar Bonari", the header badge says "My world" instead of "Island", and the docs and README carry the name. The repo and package stay `my_world`.
- 2026-12-11 — 8.5 added the seeded downhill course with snow banks, pines, rocks, alternating gates, two kicker sizes, flags and pickups. All 256 sampled runs leave a continuous clear line and have no overlapping footprints. The center routes take about 52–76 seconds at 9 m/s. `npm run check` passed and world scripts use 263,785 gzipped bytes, leaving 1,215. The course is ready for the riding scene in 8.6.
- 2026-12-11 — 8.6 replaced the lift's stub with a playable snowboard run. The chase camera follows the rider through 32 m chunks, and the board carves, brakes, jumps and rides off both kicker sizes. Tree and rock crashes cost time and recover on the center line. Keyboard and emulated touch runs reached the finish, retried and returned to the lift. The Low-tier samples stayed at 53–60 fps on desktop and 59–60 fps in the touch layout, peaking at 22 draws and 26,064 triangles. Captures show clear gates and kickers in the foreground and soft peach haze over distant banks. World scripts use 263,998 gzipped bytes and the game download uses 10,344. `npm run check` passed.
- 2026-12-11 — 8.7 added airborne grabs and 360° spins, a landing combo, painted slalom lanes, gold pickups and timed results with the best score. Keyboard and touch runs showed a three-trick combo. Touch collected a gate and a pickup, and a lower finish after reload kept the previous best. Reviewed the HUD, results and the pickup from four lab angles. The paint and facets read most clearly up close. Low samples held 59–60 fps, peaking at 26 draws and 26,258 triangles. World scripts use 263,999 gzipped bytes and the game download uses 11,717. `npm run check` passed.
- 2026-12-11 — 8.8 added stepped carve spray and landing puffs, crash recoil that cuts with reduced motion, opt-in wind and edge hiss, 56 px two-thumb controls, and a first-run tip that stays hidden after reload. Reviewed the desktop and 390 × 844 touch captures against the written snowboarding direction. Low samples held 60 fps and peaked at 26 draws and 26,222 triangles. World scripts use 263,996 gzipped bytes, leaving 1,004. The game uses 13,295 and the sound engine uses 1,232. `npm run check` passed.
- 2026-12-11 — 8.9 added Map and M during exploration. They fly up to the five landmark pins, including the snowboard entrance at the ski lift. A pin flies to its landmark, while Esc or Map returns to the previous position and camera. Checked mouse, keyboard, touch, both cameras, the menu and dialogs, and reduced-motion cuts in the static export. The Low map used 55 draws at 1280 × 720 and 390 × 844. World scripts use 264,409 gzipped bytes, up 413 with 591 left. `npm run check` passed.
- 2026-12-13 — 10.5 put the eleven chairs in continuous motion around both stations (D110). Shortened the base canopy and raised the pylon crossarms for clearance. Checked the full circuit against the terrain and support models, and reviewed the stations and line in the browser. System and in-app reduced motion hold the chairs in place. Low overview and lift-base views still use 55 and 37 draws. World scripts use 264,786 gzipped bytes, leaving 214. `npm run check` passed.
- 2026-12-13 — 8.7a gave jumps an open stance, grabs a raised tail and a low reach, and spins a tucked stance. Holding Trick at touchdown now causes a fall and clears the combo. The chase camera frames the rider during recovery, including at 390 × 844. Reviewed all four lab angles and verified clean grabs and held-Trick falls with keyboard and touch in the static export. The game uses 13,602 gzipped bytes. `npm run check` passed.
- 2026-12-13 — Rewrote Phase 9 at the owner's request: free-ride surfing on the island's own sea, with a surf break visible from the beach, paddle-out with duck-dives, a lineup, take-off and the ride, and a Back to the beach exit. Raised the world script cap to 300,000 bytes. Further raises are allowed as steps need them (D111).
- 2026-12-13 — 9.1 added the surf break off the beach (D112). A chevron sandbar in the seabed breaks sets of 3–5 waves every 40–60 s. Each wave peels as a short left and a long right, with lull waves between sets and the river mouth as the channel. The ocean mesh carries a patch of waves refilled every frame, on every tier: swell lines, steepening faces with a lip, and stepped whitewater that runs to the sand. The sea's sound follows the sets. Reviewed Explore from the beach on Medium and Low, the shore and the overviews on all tiers. Overview triangles are 197,245 on Low, 475,097 on Medium and 494,125 on High, with draws unchanged. World scripts use 267,470 bytes.
- 2026-12-13 — Owner request: moved the south coast's dolphin circuit from the surf break to open water east of it, south of the sailboat's route.
- 2026-12-13 — Owner request: the sailboat now turns at (70, 128), east of the surf break, instead of sailing over its right-hand side.
- 2026-12-13 — Owner answers for 9.2a: regular stance, boardshorts with no wetsuit, and the shortboard is picked up off the sand with Interact. Recorded in ART_DIRECTION → Surfing Outfit, 9.2b and 9.3.
- 2026-12-13 — Closed 9.2a without images at the owner's request. 9.2b works from ART_DIRECTION.
- 2026-12-13 — 9.2b: `character_surf` (boardshorts, bare torso and feet, 894 triangles), `board_surf` from the beach shortboard with thruster fins (188 triangles), and twelve surf poses in `games/surf/poses.ts`, reviewed in the lab from four views (D113).
- 2026-12-13 — 9.3 made the beach shortboard playable in place (D114). Pick it up at Go surfing, wade into the sea and paddle on the same waves the island draws. Back to the beach or walking the board back restores the rack and previous camera. Checked keyboard, mouse, two-thumb touch, panel pause, cancelling during loading, and the snowboard stage in the static export. Reviewed the beach gear from four angles and the carry, wade and paddle views. The Low water uses broader foam bands, and whitewater sometimes covers the board while wading. The world uses 268,657 gzipped bytes, and surfing loads 10,897. The draw and triangle limits hold on all three tiers. `npm run check` passed.
- 2026-12-13 — 9.4 added timed duck-dives on C and touch, one hit per whitewater front, wipeouts and recovery, and a sit at the lineup. The river-mouth channel has fewer breaking fronts offshore. Keyboard and 390 × 844 touch runs took about 20 seconds from prone to the lineup. Reviewed the dive, wipeout and sit in live captures. Low renders broad foam bands that briefly hide the board during the dive. Draw and triangle budgets hold, world scripts use 268,731 gzipped bytes, and surfing loads 11,643. `npm run check` passed with 588 tests.
- 2026-12-13 — 9.5 added seated turns, dark swell lines, and Space or Pop up to catch an unbroken set wave. Moved the lineup 3 m seaward and raised the camera as the surfer stands and glides. Checked catches, misses and wipeouts with keyboard and 390 × 844 touch in the static export. The crest can still hide part of the board, especially on Low. World scripts use 268,940 gzipped bytes and surfing loads 12,796. `npm run check` passed with 595 tests.
- 2026-12-13 — 9.6 added drops, bottom turns and pumping on the island's peeling face. Hold W, Up or Pump to climb, then release to gain speed on the drop. Whitewater can knock the rider off, while the flat shoulder and shallows return them to paddling. Reviewed a full keyboard loop back to the lineup and a 390 × 844 touch ride through to the shoulder. Both sampled 60 fps on Low, where broad foam bands sometimes cover the board's rail. World scripts use 268,978 gzipped bytes and surfing loads 13,743. `npm run check` passed with 601 tests.

## Reminders

- [x] **Refresh the island fallback image.** Replace `public/content/island-share.png`
  with a current island overview for Lite mode and when the live island is
  unavailable. The same image is used for social cards.
- 2026-12-14 — 9.7 scores each ridden wave on its own. Points come from distance, speed and time beside the breaking section. Top turns, turns and cutbacks count as tricks through the core's combos, and a wipeout keeps the points earned. The free-ride session banks each wave, keeps the session's best and saves a new record to localStorage. The HUD shows the best wave and the record, a 3.5 s card shows each wave's score, and a live region announces it. On the island's long right, a pumped ride scored 459 and a coasted ride 205 in tests. Reviewed the HUD, combo and card at 1280 × 720 and 390 × 844 using a scored wave sent to the store. World scripts are unchanged at 268,978 gzipped bytes. Game scripts measure 14,903: core 7,187 plus the largest game at 7,716. `npm run check` passed with 614 tests.
- 2026-12-15 — 9.8 moved the snowboard's stepped puff batch into `games/core/spray.ts` and used it for surf spray: rail spray on carves and top turns, a duck-dive splash, whitewater over a tucked surfer, hits and a wipeout burst and churn in `water_3`, `foam_1` and `foam_3`. Reduced motion removes them, and surfing has no shake or flashes. With Sound on, the sea grows louder and brighter near broken waves, in the pocket and in a wipeout, and the rail hisses on carves. Games duck the sound under Settings too. Steering and Paddle are now 72 px touch targets, and controls that do nothing while riding are dimmed. The first session shows a tip until it's dismissed or a wave is caught. The wave card moved under the HUD after it covered the wrapped HUD at 960 × 540. Reviewed the tip and touch layout at 390 × 844, and live captures of a keyboard paddle-out, dives, wipeouts and a scripted take-off and ride. Spray over whitewater stays low in contrast. The spray is one more draw while puffs are visible; the surfing draw count on Low wasn't re-measured. World scripts use 268,980 gzipped bytes, sound 1,303, and games 16,729 (core 7,366 plus the largest game at 9,363). `npm run check` passed with 621 tests.
- 2026-12-15 — Owner feedback: the duck-dive lifted the rider while the board sank, and should lead with the nose and the rider's front. The dive keys now set only the tail's depth and the board's pitch about the tail, and the prone rider rides on the deck. The nose, head and chest go under first while the tail and feet stay up, then the rest follows. The joint poses are unchanged. Reviewed frames 0–15 in the lab with the perspective camera.
- 2026-12-15 — Owner feedback: a leaping fish surfaced in the surf break. Moved the two open-sea fish that were inside the break's area to [80, 100] and [−90, 96], at least 10 m clear of it and in 7 m of water. The layout test now keeps every open-sea fish out of the area.
- 2026-12-15 — Owner feedback: the surfer can run with the board on the sand (Shift, or a Run toggle that replaces Duck-dive and Pop up on touch while on foot). They run at 4.4 m/s against a 2.4 m/s walk, with a new carry-and-run clip. Paddle reads Walk on foot. The surf outfit no longer wears the watch (862 triangles, from 894). Reviewed the run from the side and from behind in the lab.
- 2026-12-15 — Owner feedback: dark swell bars offshore looked unrealistic from the island overview. The set stripe now fades with the view's angle below horizontal: full strength under about 9°, where a surfer or beachgoer sees sets coming, and gone by about 24°, so the overview shows no dark bars. Reviewed 14 overview frames across a set and the lineup view. The lineup captures couldn't separate the stripe from the deep-water band, but those sets are seen at 6–10°.
- 2026-12-15 — Owner feedback: catching a wave was too hard even when in position. Measured with a scripted surfer on the island's sets, a 0.3 s late paddle caught 18% of waves and anywhere off the lineup's centre rarely caught. The tuned take-off (ARCHITECTURE → Lineup and take-off) shows Paddle 5 m out and only for a catchable wave, stops an early paddler outrunning the crest, lifts the board from 0.5 m/s, widens the window to 2.8 m and lets Pop up override a miss. The same surfer now catches 97–100% of set waves from anywhere in the lineup, while paddling 2 s late, not paddling or popping 2.5 s late still fail. A board caught far out rides up the face to 2.2 m from the crest during the pop-up, so the ride still starts with a drop. While the window is open both rails throw spray carried with the face, the chase camera rises over the crest as for the pop-up, and the HUD shows Pop up on an accent chip. Reviewed live captures at 960 × 540 of a sit, the paddle cue and the open window: the risen camera shows the board and the spray on both rails, where the low paddling camera had the crest hiding it. The first-run tip covers the surfer until it's dismissed. The left-peel riding test now runs each ride to its end, because the earlier catch shifts its timing. `npm run check` passed with 628 tests.
- 2026-12-15 — Owner feedback: the legs looked blue while sitting on the board. The boardshorts' `water_2` panel filled the whole outer face of each thigh, and astride the board that face turns up to the chase camera, so the thighs read as teal legs against the sea. The shorts are now all `water_0`, matching the owner's dark boardshorts, with a one-texel `water_2` cuff at the hem. Geometry is unchanged at 862 triangles. Reviewed the sit and stand poses in the lab from four views and a live capture of the lineup sit.
- 2026-12-15 — Owner request: an option to hide the surf HUD bar now that the planing spray shows when to pop up. Hide HUD in the bar, or H, collapses it to a bare Pause button beside Settings in the top row, keeping the middle of the view clear, so leaving stays one action away on touch. The pause card offers Show HUD, the surf hint mentions H on keyboard devices, and `settingsStore.surfHud` remembers the choice. While hidden, the cues stay in a screen-reader live region and the wave score card still shows. The snowboard run keeps its HUD.
- 2026-12-15 — Owner feedback: once a wave was caught the rider had to keep to one direction, because any cutback ran into the breaking section and ended the ride, so waves scored little. A cutback into the curl's foam now rebounds the board back along the wave with most of its speed, a short carry, a push from the whitewater and room to run along the curl's edge, scoring the cutback and a turn (ARCHITECTURE → Riding the face). A board the section overruns from behind still goes down, so coasting is still caught. Over 16 scripted rides, riders who cut back every 1.5–3 s score 350–690 a wave with few wipeouts, against 233 for riding one way and 144–191 with a wipeout every time before. Pumping still scores more, and cutting straight back into the section every second still wipes out. A rebound bursts foam up behind the board, and the pause hint mentions cutbacks. Reviewed a live capture of a cutback rebounding off the foam on the long right. While verifying, a live take-off that let go of Paddle as it popped up nose-dived: on touch, where the thumb moves from Paddle to Pop up, a 0.25 s lift caught 2% of set waves. Paddling's pull on the wave now lasts 0.5 s after the last stroke, and the same touch timing catches 99%.
- 2026-12-15 — 10.1 added morning, day and night presets beside golden hour, with two new palette ramps, `azure` (day sky) and `night` (ART_DIRECTION → Time of day). Each preset sets the sun, ambient, sky bands, distant sea, a cloud ramp for the cloud banks and summit clouds, shadow tint, the toon ramp's sunlit glint and the grade. Night darkens every non-emissive pixel in the post pass before glow, so windows and glow stay warm over a moonlit blue island (D115). The lab switches presets with `?time=` or a Time select, and the island's shared materials retint in place without rebuilding locations. Reviewed the overview, the cabin and Explore from the beach in all four presets; golden hour is unchanged. A morning sun below about 30° from the east took the Low overview to 200,105 triangles, so it sits at about 40°. Low: overview 50–55 draws and 188,729–197,269 triangles, zoomed-out diorama 31–32 draws, Explore across the island 34–35, cabin 37–39. High overview: 445,749–494,149 triangles. The cabin interior is dark at night apart from its lamp, which 10.3 lights. World scripts use 269,651 gzipped bytes, leaving 30,349. `npm run check` passed with 631 tests.
- 2026-12-15 — 10.2 added Settings → Time of day: Local clock or Morning, Day, Golden hour or Night, golden hour by default (owner). Local clock maps the visitor's hour (morning 6–10, day 10–17, golden hour 17–20, night otherwise) and is read each minute. The choice persists in `settingsStore.timeOfDay`. A change dissolves the last frame into the new preset over 1.2 s in eight Bayer-dithered steps, and reduced motion cuts. Nothing reloads: the sun, hemisphere, world materials, sky, clouds, water, sprites and post grade all retint in place, and the grade's tint and night filter stay compiled in at identity values, so a change never recompiles or requests assets. The snowboard run's own stage keeps golden hour (D116). Checked keyboard selection, touch at 390 × 844, persistence across a reload, no asset or script requests after a switch, and the dithered dissolve in a slowed live capture on the home page. World scripts use 270,313 gzipped bytes (+662), leaving 29,687. Lint, typecheck and build passed. Under a load average of about 10 from other processes, `npm test` timed out three heavy terrain tests that don't import any changed file; all 633 passed with a 60 s timeout and alone.
- 2026-12-15 — 10.3 lit the night (D117). Every emissive window, lantern, lamp, fire and the lighthouse glass is a light source, clustered from the cabin's and outdoor props' emissive vertices. The post pass's night filter lights them from the depth and normal buffers. The four sources nearest the focus light any face turned toward them, and the sixteen nearest pool warm light on the ground below them, in three dithered bands that bring back the surface's own colour warmed toward `emissive_1`. Stars are single buffer pixels on the Explore sky and stay bright under the filter. Fireflies come out only at night, so golden hour no longer shows them. Reviewed night captures of the overview, the cabin and the campsite and headland in the diorama, the cabin, the campsite and the sky from the beach in Explore, and the interior. Draws and triangles match the 10.1 night numbers in every view, for example Low overview 53 draws and 191,505 triangles. On this laptop's Iris Xe, Low, Medium and High held 60 fps at night in Explore and inside, the same as golden hour. Golden hour's cabin view differs from 10.2 only by animation noise. World scripts use 271,856 gzipped bytes (+1,543), leaving 28,144. Lint, typecheck and build passed. `npm test` timed out the scatter and snow ambience tests at 5 s again under load; all 638 passed with a 60 s timeout.
- 2026-12-15 — 10.4 added a seeded weather cycle (D118). `weather.ts` is pure and tested: four-minute spells, the first of a visit always clear, then about two thirds clear and the rest overcast or rain, blending over 45 s. Overcast greys and flattens every unlit pixel toward `metal_3` in the post pass, dims the sun by up to 65% into the sky light so shadows fade, and hides the stars. Rain falls as stepped one-pixel streaks in `azure_2` with `azure_3` heads in the existing sprite batch, world-anchored in a 24 m column around the player, with no rain inside the cabin or above the snow line, where the summit keeps its snow clouds. Stepped rings widen on the sea on the 10 fps sprite clock. Low skips both; Medium draws 240 drops and High 320. Reduced motion holds the rain and rings: two frames a second apart differ in 0 pixels, against 18,496 with motion. Weather has no setting; the lab holds one with `?weather=clear|overcast|rain`. Reviewed the campsite in both cameras by day and at night in rain, golden hour overcast at the cabin, and the beach in Explore and the diorama. Draws and triangles match clear weather in every view, for example zoomed-out diorama 39 draws and 298,967 triangles on Medium, and Low overview 55 draws and 197,269 triangles at golden hour. On this laptop's Iris Xe, Medium and High held 60 fps in rain by day and at night. World scripts use 273,240 gzipped bytes (+1,384), leaving 26,760. Lint, typecheck and build passed; `npm test` timed out the scatter test at 5 s under load once, and it passed alone, with 646 tests in all.
- 2026-12-15 — 10.6 added a sea turtle and an eagle ray to the fauna batch. The turtle (`sea_turtle`, 192 triangles) cruises the bay east of the beach with its shell, head and flipper tops above the water, stroking about once a second by holding each pose for three sprite frames. The ray (`ray`, 64 triangles) rests out of sight off the western beach and leaps once on each leg between its stops, beating its wings. A pose name can now repeat in a species' list to hold that pose (MODEL_BRIEF). Both stay out of the surf break and a metre above the seabed, and new layout tests check that for every swimmer. Reviewed the models in the lab, the turtle in the zoomed-out diorama, and a 9 s frame sequence that caught the ray mid-leap in four of ten frames. Reduced motion holds them: 0 changed pixels around the turtle, against 869 with motion. Draws are unchanged. The Low overview uses 55 draws and 197,525 triangles at golden hour (+256, leaving 2,475), Medium 72 and 475,777, High 495,045; the Iris Xe held 60 fps on Low and High. World scripts use 273,376 gzipped bytes (+136). `npm run check` passed with 654 tests.
- 2026-12-15 — 10.7 added birds, crickets and a campfire to the synthesised soundscape (D105). Birds are short scheduled sine-sweep phrases (falling tweets, a two-note whistle or a trill) panned around the player: a dawn chorus in the morning, fewer by day and at golden hour, none at night, quiet on the shore and summit and in rain. Crickets are a three-voice chorus synthesised once into a 6 s buffer that loops without a seam, joining at golden hour and filling the night below the snow. The campfire is a looping crackle of noise pops over a low brown-noise roar, growing within 16 m of its anchor. Footstep sounds stay out, as the owner asked. Levels, phrases and both synthesisers are pure and tested in `soundMix.ts`. In the browser, 10 s by the cabin scheduled 32 bird notes in the morning and none at night, where the crickets mixed in; at the campsite the crackle and roar rose with birds over them. With Sound off, the page downloads the same scripts and creates no audio nodes; with it on, one extra chunk. The sound chunk is 2,305 gzipped bytes of 6,000 (+1,002); world scripts use 273,405 (+29). The output peaks at 0.40 of full scale at the campsite at night and 0.19 by the cabin in the morning; levels are set from estimated loudness against the sea and were not checked by ear. `npm run check` passed with 660 tests.
- 2026-12-16 — Owner feedback: the deer by the forest bridge grazed right at the west landing, crowding the steps and railing. Its range moves across the river to the open east bank just south of the bridge (centre −14, 46), about 3 m from the water and 4 m from the trail, with its refuge at the bank's south end. The map of the river, paths and plants shows every stop on open grass; the diorama capture shows it grazing clear of the bridge. `npm run check` passed with 660 tests.
- 2026-12-16 — 10.8 recorded the owner's four easter eggs and built them as outdoor interactables through 8.1 (D119). “Signal the ships” at the lighthouse door blinks the beam ···· ·· twice (HI), “Open the bottle” in the cove by the river mouth shows a message, “Read the sign” by the bridge's east footing shows the troll's notice, and the sandcastle at the east end of the main beach (the owner's spot) falls when walked into or at “Knock it over”, then shows a ruin for 12 s and a half-built keep for 12 s before it stands again. Each note is HTML in a paper card that closes with its button, Esc or by walking away; with reduced motion the beam holds still and the note carries the Morse. New models: `bottle` (144 triangles), `troll_sign` (92) and `sandcastle` (276, three `pick_` stages). Checked keyboard, prompt click, tapping the sign from a distance and the touch Interact button on all four, and reviewed each egg in the diorama and Explore. Draws are unchanged; the Low overview uses 198,037 triangles (+512). World scripts use 274,320 gzipped bytes (+915). `npm run check` passed with 672 tests.
- 2026-12-16 — Owner feedback: the dolphin west of the surf break swam at the edge of its waves. Its circuit moves from around (-48, 151) to (-85, 160), about 38 m further west and in 12 m of water. The dolphin off the main beach stays where it was. The layout tests still check every dolphin circuit stays offshore and above the seabed.
- 2026-12-16 — Owner request: refreshed `public/content/island-share.png`, the still island for Lite mode, when the live island can't run, and social cards. The old image still showed the summit's removed spindrift plume. The new one is the current island at golden hour in clear weather: the lab overview on High at 1200 × 630, canvas only, reduced to 256 colours with no dithering (122 KB). It shows the summit clouds, the lighthouse beam and the sailboat. Checked Lite mode on `/` at 1280 × 720 and 390 × 844.
- 2026-12-16 — Owner request: the header shows a 16 × 16 pixel-art island beside the name (`public/brand/island.svg`): the snowy peak, the striped lighthouse with its lit lamp, green lowlands, the beach and the shallows, in palette colours and drawn at exactly 2×. The "My world" badge is gone (owner). The same SVG is now the site's favicon. A unit test keeps the mark a 16 × 16 grid of palette colours. Reviewed the header at 1280 × 720 and 390 × 844.
- 2026-12-16 — Owner request: a cleaner contact card. The email, LinkedIn and GitHub are now one column of tiles, each with an icon badge, a small pixel label, the address or profile path (e.g. `linkedin.com/in/gaspar-bonari`) and an arrow, on the dialogs' 2 px ledge. The orange-underlined address and the bare icons are gone. The /contact page uses the same tiles on paper, so it gains the icons too; new-tab links say so to screen readers. Reviewed the dialog and the page at 1280 × 720 and 390 × 844.
- 2026-12-17 — Owner request: the home overview no longer turns grey. After about four minutes on `/`, the weather cycle could blend in overcast, which flattened the island toward grey and lifted the sea from `water_0` to slate, splitting it from the page's `--mw-ocean` around the hero. The weather clock now runs only once the visitor has landed, so the overview and the flight are always clear and the first clear spell starts on arrival. Checked the lab overview at golden hour clear and overcast, and `/` at golden hour and night.
- 2026-12-18 — Owner request: the hero became a framed card (the owner's option 1 mockup). A one-pixel sand frame with stepped corners carries a pixel skyline on its top edge: a snow-capped mountain, two clouds that drift one art pixel at a time, and a sun that follows the island's time of day (setting into the edge at golden hour, higher in the morning and by day, a moon with twinkling stars at night). A breaking wave stands on the bottom edge. The role is an outlined label, both actions span the card, View portfolio has a briefcase, and the profile icons line up with the text under a divider. The owner gave the pitch: "I build web applications, explore new tech and turn ideas into products." Art is `pixelArt` rows drawn as SVG paths at 3 CSS px a pixel beside the island and 2 px on phones and screens up to 760 px tall. `useTimeOfDay` moved into `settingsStore` so the hero can follow it. New token `--mw-sun` (`emissive_1`). Checked `/` at 1920 × 1080, 1366 × 657, 1280 × 800, 1280 × 720, 1024 × 600 and 390 × 844 in all four presets; clouds move under no-preference and hold still under reduced motion.
- 2026-12-18 — Owner request: at night the landing's ocean matches the overview's dark sea. The night filter turns the deep water (`water_0`) to `#0b152d`, darker than the page's `--mw-ocean`, which left a seam around the hero. New token `--mw-ocean-night` holds that colour, and `Hero` sets `main[data-time]` so night swaps `--mw-ocean` for it across the hero, its card and the area around the map. `nightSea.test.ts` recomputes the colour from the palette and the night preset in linear light, as the post pass does, so a palette or preset change can't leave the page out of step. Checked `/` at night at 1280 × 720 and 390 × 844 (page and sea both `#0b152d`), and golden hour unchanged. The header keeps `--mw-ocean`.
- 2026-12-18 — Owner request: livelier hero sky. The clouds now drift one art pixel about every 1.5 s (12 pixels over 18 s and 8 over 13 s, back and forth), where before they moved one every 4 s and went unnoticed. The sun or moon now joins the entrance: as the skyline fades in, it moves six art pixels into place in six steps over 600 ms, the island sprites' 10 fps. Golden hour's sun sets into the frame's edge; the morning and day suns and the moon rise. Measured on `/` at 1280 × 720: one art pixel per step in golden hour, day and night, and nothing moves under reduced motion.
- 2026-12-18 — Owner request: the landing no longer vanishes when Explore starts. The flight begins at once while the pins pop out in reverse (180 ms, three steps, 40 ms apart, from their last positions) and the hero card steps 36 px left and fades over 420 ms in six steps, inert throughout. The hero unmounts when its animation ends, with a 1.2 s fallback, because under load the flight's first frames held the animation back by about 300 ms and a fixed timer cut it short. Reduced motion and Lite cut as before. Checked frame by frame on `/` at 1280 × 720 with and without reduced motion.
- 2026-12-18 — Owner request: a quicker landing exit with no jump. The compact menu leaves the page flow, and it switched the moment Explore started, so the hero lifted 64 px while it was still stepping out. `uiStore.heroLeaving` now holds the full header bar until the hero has gone. The exit is faster: the card steps 24 px and fades in four steps over 240 ms, and the pins pop out over 120 ms, 25 ms apart. Measured on `/` at 1280 × 720 from animation events: the card stays at 188 px through the exit, and the header turns compact as the hero unmounts.
- 2026-12-18 — Owner request: the header collapse is animated. While the hero steps out, the full bar rolls up and fades in the same four steps over 240 ms, inert. Once both have gone, the compact Menu button and Settings drop in together (0.5 rem, three steps, 180 ms, like the pins), and Map drops in the same way after the flight. Settings used to appear under the leaving bar, so it now waits for the hero. Reduced motion and Lite cut. Checked from animation events on `/` at 1280 × 720: `bar-out` and `hero-out` run together, the header turns compact as they end, and Menu and Settings drop in together; under reduced motion the header is compact in the first frame.
- 2026-12-18 — Owner request: the arrival controls hint shows the camera switch, V "Switch camera", after the look or rotate control in both cameras. The full list in Settings shares the label (was "Camera"). Checked after landing at 1280 × 720 and 900 × 600: the hint fits on one line, and pressing V swaps Drag Look around for Q E Rotate.
- 2026-12-18 — Portfolio review: restored the lost deploy steps as 6.4 (CI and deploy build), 6.5 (go live, owner) and 6.6 (CV refresh, owner), and added Phase 11 for portfolio depth: owner content (11.1a–c), project tech, layout and a case study of this site (11.2–11.4), experience lines, skills emphasis, a hero status line and the content page look (11.5–11.8), an island journal, photo mode and the case study on the island (11.9–11.11), and maintenance (11.12–11.14). Emotes and i18n move to the outline after Phase 11.
- 2026-12-18 — 11.1b: the skills now match the CV. Added SQL, Playwright, CI/CD and Django (from the Hubinit and freelance roles); kept MongoDB, Nginx and "3D & games". The CV's core competencies stay off the page (owner). The core skills for 11.6 are React, TypeScript and Python, as in the CV profile. The skills page and the bookshelf panel need no code change.
