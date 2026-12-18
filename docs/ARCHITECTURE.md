# A World of My Own — Architecture

How the site is built. Product intent is in [SPEC.md](SPEC.md), the look in
[ART_DIRECTION.md](ART_DIRECTION.md), model rules in
[MODEL_BRIEF.md](MODEL_BRIEF.md). Numbers marked *(tune)* are starting values
to adjust during the look spike (roadmap Phase 1). Update them here when they
change.

## System overview

```
            ┌──────────────── static export (out/) ────────────────┐
            │                                                      │
  content/  ──►  app/ routes (server-rendered pages: /about, /projects/…)
  (TS data)  ╲                                                     │
              ╲─►  ui/ sections, Panel, Menu, Hero, HUD  ◄──┐      │
                         ▲            │ open(id)            │      │
                         │            ▼                     │      │
                      state/ (zustand: ui, settings, player, interaction, world)
                         ▲            │ getState()          │      │
                         │            ▼                     │      │
                      world/ (R3F, client-only, only on "/")┘      │
                         ▲                                         │
                         │ GLB + atlas                             │
  art/ (TS generators, palette) ──► npm run gen ──► public/assets/gen/
            └──────────────────────────────────────────────────────┘
```

- **Content** is plain typed data. Pages and panels render it with the same
  section components.
- **The world** is a dynamically imported client bundle mounted on `/` and
  in the development-only `/lab` viewer.
  It talks to the UI only through stores (`open(id)`, focused interactable,
  loading state).
- **Assets** are generated from source in `art/` by `npm run gen` (palette
  atlas + every model). It runs automatically before `dev` and `build`, and
  the output is git-ignored, so built assets can never drift from their
  source. No modelling software is needed anywhere.

## Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 16 (App Router), `output: "export"`, `images.unoptimized` |
| UI | React 19, TypeScript strict, CSS Modules + tokens in `globals.css` |
| 3D | three.js (WebGL2), @react-three/fiber 9, @react-three/drei 10 (asset progress and lab helpers) |
| State | zustand 5 |
| Motion | `maath/easing` damping (comes with drei), CSS transitions |
| Shaders | GLSL via `onBeforeCompile` and `ShaderMaterial` |
| Assets | TypeScript generators run with `tsx`: three.js geometry in Node, written and optimised with `@gltf-transform/*` + `meshoptimizer`, PNG via `pngjs` |
| Tests | Vitest (logic), Playwright (screenshots only) |
| Fonts | `next/font/google`: Pixelify Sans (labels), Inter (body). Both OFL. |
| Hosting | Netlify, free plan, on the existing site `https://gasparbonari.netlify.app` (D121). Static files from `out/`; settings in `netlify.toml` (6.4). The URL comes from `NEXT_PUBLIC_SITE_URL`. |

Not used, on purpose: Rapier, GSAP, react-postprocessing, MDX, Tailwind. See
Decisions.

## Folder layout

Status: ✅ exists · 🔲 planned.

```
AGENTS.md  CLAUDE.md                     ✅ agent rules
README.md                                ✅ setup and commands
package.json  package-lock.json          ✅ npm scripts and dependencies
next.config.ts  tsconfig.json  eslint.config.mjs  vitest.config.mts   ✅ build and tooling config
.gitignore  .nvmrc  .env.example         ✅ local setup
netlify.toml                             🔲 Netlify build settings and the site URL (6.4, D121)
.github/workflows/check.yml              🔲 npm run check on every push and pull request (6.4)
docs/                                    ✅ SPEC, ARCHITECTURE, ART_DIRECTION, MODEL_BRIEF, ROADMAP (open steps)
  history/                               ✅ finished steps and the changelog, moved out of ROADMAP (11.13)
docs/art-references/                     ✅ concept art (owner)
art/                                     ✅ asset SOURCES (not served)
  palette/palette.json                   ✅ ramps → hex (single source of colour)
  palette/tiles/*.tile.txt | *.png       ✅ 16×16 detail tiles (planks, shingles…)
  maps/world.svg                         ✅ Natural Earth country outlines for the cabin wall map
  lib/mw/                                ✅ model helper library (geometry, paint, smooth shading, nodes, GLB document)
    board.ts                            ✅ shared surfboard and snowboard profiles, decks, rails and texel-grid deck art
  models/*.ts                            ✅ one generator per model (or model family)
    character.ts  character.test.ts      ✅ shared segmented rig for the exploration, snowboard and surf outfits
    board_snow.ts                        ✅ snowboard deck, bindings and pixel artwork (8.4c)
    board_surf.ts                        ✅ the beach shortboard with thruster fins, its origin at the fin tips (9.2b)
    grass_tuft.ts                        ✅ closed, folded grass blades
    reed_clump.ts                        ✅ riverside reeds with cattails and fern fronds
    bridge.ts                            ✅ timber arch with railings and stone abutments
    beach_gear.ts                        ✅ two surfboards and a low beach chair
    crab.ts  rabbit.ts  deer.ts           ✅ shore, meadow and riverbank fauna pose generators
    mountain_goat.ts  dolphin.ts          ✅ mountain and offshore fauna pose generators
    sailboat.ts  whale.ts                 ✅ sea traffic for the overview: one boat, and a whale's surfacing poses (7d.4)
    sea_turtle.ts  ray.ts                 ✅ more sea life: a surface-cruising turtle and a leaping eagle ray (10.6)
    campervan.ts  tent.ts                ✅ two-tone van with a loaded roof rack; ridge tent with a lantern
    campfire.ts  camp_gear.ts            ✅ stone-ringed fire with embers; log seats and crate stacks
    lighthouse.ts  keeper_house.ts       ✅ banded lighthouse with gallery and lamp room; keeper's cottage and rail fence
    trail_steps.ts                       ✅ stone flight with handrails, shaped by the terrain-derived tread profile
    rope_fence.ts  trail_fence.ts        ✅ cabin rope fence; a trail's rope fences with posts on the ground
    signpost.ts  signpost.test.ts        ✅ timber signpost with one lettered arrow board per trail and its pixel font (7d.11)
    ski_lift_station.ts  ski_lift_pylon.ts  ✅ base and top stations with bullwheels and huts; metal pylons at computed heights
    ski_lift_chair.ts  ski_lift_cable.ts ✅ three-seat chair on a hanger; a 1 m cable piece scaled per segment
    slalom_gate.ts  course_flag.ts       ✅ snowboard run: red or blue two-pole gate panel; mustard marker pennant (8.4b)
    kicker.ts  finish_arch.ts            ✅ packed-snow jump with a dyed lip; timber finish arch with a chequered banner (8.4b)
    course_pickup.ts                     ✅ faceted gold diamond for snowboard points (8.7)
    cloud_bank.ts                        ✅ closed, palette-painted sunset cloud lobes
    desk.ts  chair.ts  computer.ts       ✅ cabin workstation; the chair carries the seat anchors
    rain_barrel.ts                      ✅ porch barrel with iron hoops, a brass tap and a timber stand
    bottle.ts  troll_sign.ts  sandcastle.ts  ✅ easter eggs: washed-up bottle, the troll's crooked sign, a sandcastle with ruin and half-built stages (10.8)
    bookshelf.ts  desk_items.ts  lamp.ts ✅ shelving, notebook, documents, phone and desk lighting
    wall_surfboards.ts  cabin_wall_art.ts ✅ mounted boards, the painted world map, framed landscapes
    worldMapRaster.ts  worldMapRaster.test.ts  ✅ country outlines → the wall map's cell colours
    rug.ts  cabin_tables.ts  cabin_lounge.ts ✅ rug, tables, armchair, stove and suitcase
  models/manifest.ts                     ✅ model name → module, category, params
  LICENSES.md                            ✅ third-party assets and their licences
  vendor/<pack>/                         🔲 third-party sources (raw/ git-ignored when not redistributable)
  build/                                 ✅ git-ignored: screenshots and scratch output
scripts/
  build-palette.ts  build-palette.test.ts  ✅ palette.json + tiles → gen/atlas.png + atlas.json
  build-assets.ts                        ✅ run generators → validate → optimise → gen/models
  validateGlb.ts  validateGlb.test.ts     ✅ model validation rules and tests
  screenshot.ts                          ✅ Playwright screenshot of a dev URL
  compact-shader.cjs                      ✅ compact production world shaders while preserving line breaks
  strip-content-js.ts  strip-content-js.test.ts  ✅ postbuild: removes JS from exported content pages (D45)
  check-budgets.ts  check-budgets.test.ts  ✅ postbuild: fails the build when a byte budget is exceeded
  preview.ts  preview.test.ts            ✅ serves out/ on the LAN for device checks
public/
  assets/gen/                            ✅ GENERATED, git-ignored: atlas.png, atlas.json
    models/*.glb                         ✅ generated cabin, furniture, foliage, scenery and character
  assets/sprites/character-wave.png     ✅ pre-rendered loading animation from the character model
  assets/social/*.png                    ✅ profile-link marks (art/LICENSES.md)
  content/projects/*                     ✅ project screenshots (owner content, committed)
  content/about-portrait.png             ✅ 48 × 48 About portrait rendered from the character model (7d.5b, D104)
  brand/island.svg                       ✅ 16 × 16 pixel island mark beside the name in the header, and the favicon
  content/island-share.png               ✅ 1200 × 630 island screenshot for social cards and the still island behind the hero (lab overview on High, 256 colours)
  cv.pdf                                 ✅ owner CV, downloaded as "Gaspar Bonari.pdf" from /cv and the cabin documents
src/
  app/
    layout.tsx  globals.css              ✅ fonts, tokens, metadata, skip link and <Menu/> on every page
    page.tsx                             ✅ "/" hero, island controls, panels, and Person JSON-LD
    site.ts  site.test.ts                ✅ NEXT_PUBLIC_SITE_URL origin and shared page metadata (canonical, Open Graph)
    not-found.tsx                        ✅ 404 page
    (content)/layout.tsx  ContentLayout.module.css  ✅ route group (no URL segment): <main> and footer back to the island
    (content)/about/ skills/ contact/ cv/ projects/ projects/[slug]/   ✅ content pages
    lab/page.dev.tsx                      ✅ dev-only model, cabin interior, diorama, heightmap, terrain and playable island previews (404 in production)
    sitemap.ts  robots.ts                ✅
  content/                               ✅ typed data only, imports nothing from world/ui/games
    types.ts  profile.ts  projects.ts  skills.ts  contact.ts
    sections.ts                          ✅ section ids, titles, routes (shared by menu, panels, world)
    content.test.ts                      ✅ schema, placeholder, link, image and uniqueness checks
  ui/
    TouchControls.tsx  TouchControls.module.css  ✅ coarse-pointer joystick, run and optional interact
    CameraControls.tsx                   ✅ camera mode, view rotation, orbit and zoom buttons
    CameraMenu.tsx  CameraMenu.module.css ✅ on-demand camera controls on the island (D100)
    Menu.tsx  Menu.module.css            ✅ island mark and name, always-visible section links, current section marked
    brandMark.test.ts                    ✅ the island mark is a 16 × 16 grid in palette colours
    sections/                            ✅ About, Skills, Projects, ProjectDetail, Contact and Cv (pages and panels)
      parts.tsx  sections.module.css  ✅ shared headers (with the pages' skyline), links, notes, stepped card frames and styles
    panelTitle.ts                        ✅ panel titles for sections
    Panel.tsx  Panel.module.css          ✅ modal <dialog>: Esc, backdrop click, Tab wrap, focus return, reduced motion
    PanelHost.tsx  PanelContent.tsx      ✅ uiStore ↔ ?s= sync, links inside open panels; section content loads with the first panel
    panelUrl.ts  panelUrl.test.ts        ✅ read and write ?s=
    Hero.tsx  Hero.module.css            ✅ prerendered landing, Explore and portfolio actions, and the still island when the world can't run (7c.6)
    HeroArt.tsx  HeroArt.module.css      ✅ the hero card's pixel skyline (mountain, drifting clouds, sun or moon by time of day), wave and portfolio icon
    pixelArt.ts  pixelArt.test.ts        ✅ text-row pixel art to one SVG path per ink, for crisp HTML ornaments
    skyArt.ts                            ✅ the skyline and wave art shared by the hero card and the content pages (11.8)
    Sprite.tsx  Sprite.module.css        ✅ hook-free SVG sprite for pixelArt, so server pages and client components share it (11.8)
    SocialLink.tsx                       ✅ shared labelled social icon links for the hero and dialogs
    Loader.tsx  Loader.module.css        ✅ animated island loading view with asset progress (D102)
    Settings.tsx  Settings.module.css    ✅ home dialog for quality, reduced motion, lite mode and the controls list
    GameOverlay.tsx  GameOverlay.module.css  ✅ game cards, countdown, score HUD and touch controls
    LazyGameOverlay.tsx                  ✅ loads the overlay and game store only once a game starts (8.3)
    Prompt.tsx  Prompt.module.css        ✅ native-resolution cabin prompt anchored above the focused object
    EggNote.tsx  EggNote.module.css      ✅ the easter eggs' note card (10.8)
    ControlsHint.tsx  ControlsHint.module.css  ✅ brief controls after each arrival, and the shared list Settings shows (D99)
    CabinMarker.tsx  CabinMarker.module.css  ✅ first-visit pin over the cabin door while it's on screen, and the cabinFound flag (7c.5, D86)
    IslandPins.tsx  IslandPins.module.css  ✅ landing and map landmark pins with hover cards (7d.1, 8.9)
  state/
    settingsStore.ts  worldStore.ts  worldStore.test.ts
                                         ✅ saved settings, world loading, camera controls, map mode, menu travel, interior state and the active game
    inputStore.ts                        ✅ touch movement, run toggle and interact press
    gameStore.ts  gameStore.test.ts      ✅ game session, input and per-game bests
    rideAudio.ts                        ✅ ride levels shared with the optional sound engine (8.8)
    playerStore.ts                       ✅ player position, velocity, facing and pose
    uiStore.ts                           ✅ hero dismissal, settings dialog, open panel and section actions
    interactionStore.ts                  ✅ nearby targets, selected target, prompt activation and the shown easter egg note
  world/
    WorldMount.tsx  WorldMount.module.css  WorldErrorBoundary.tsx
                                         ✅ saved lite gate, idle import, WebGL2 detection and recovery; island controls hidden during a game
    WorldCanvas.tsx  IslandScene.tsx     ✅ scene root, asset progress, Auto quality, demand rendering, playable island and the lazy game host
    gameKit.ts                           ✅ world code handed to game chunks at runtime, so the world chunk isn't split (D107)
    engine/
      IslandCanvas.tsx                   ✅ R3F root with a small Three.js catalogue
      PixelPipeline.tsx  pixelBlit.glsl.ts  pixelMath.ts  pixelMath.test.ts
                                         ✅ low-res target, snapping, post effects, nearest upscale
      cameraPresets.ts  cameraPresets.test.ts  ✅ dimetric preset and four view angles
      arrival.ts  arrival.test.ts         ✅ overview fit with hero insets and arrival flight curves (7c.1, 7c.3)
      CameraRig.tsx  cameraFollow.ts  cameraFollow.test.ts
                                         ✅ camera selection, damped diorama follow, rotation and menu flights
      ExploreRig.tsx                      ✅ third-person follow and obstruction response
      exploreCamera.ts  exploreCamera.test.ts        ✅ pure orbit, recentre, obstruction and lift-before-turn placement maths
      quality.ts  quality.test.ts         ✅ tier settings and Auto thresholds
      input.ts  inputIntent.ts  inputIntent.test.ts   ✅ keyboard binding and camera-relative intent
      cameraGesture.ts  cameraGesture.test.ts         ✅ two-finger twist and pinch
      PerfReadout.tsx  PerfReadout.module.css  frameStats.ts  frameStats.test.ts
                                         ✅ `/?stats` frame rate, worst frame, draws and triangles, a chunk loaded only with `?stats`
      stage.ts  stage.test.ts            ✅ the stage the pipeline draws in place of the island, and frame callbacks that hold while hidden (8.3)
    materials/
      worldMaterial.ts  worldMaterial.glsl.ts  atlas.ts   ✅ atlas sampling, toon ramp, emissive, fog
      post.glsl.ts  colorLut.ts          ✅ one-pixel outlines and colour grading
      bloom.glsl.ts                      ✅ emissive glow pass (extract + separable blur)
      atlasGeometry.ts  atlasGeometry.test.ts  ✅ palette geometry for the lab terrain and water, face-projected tile UVs
      wind.glsl.ts                       ✅ root-anchored scatter sway for colour and shadow passes
      water.glsl.ts                      ✅ atlas depth bands, foam, glints and swell; shared terrain floor and noise
      river.glsl.ts                      ✅ river bands, downstream ripples, waterfall streaks and plunge foam
      sky.glsl.ts  horizon.glsl.ts       ✅ dithered sky, cloud palette and shared horizon blend
      horizon.ts                         ✅ points a horizon material at a time of day's haze and distant sea (10.2)
      ambientSprite.glsl.ts              ✅ palette cutouts, smoke dither, glowing flames and the world-fixed beam, birds, fish, insects, leaves, sparks, footstep dust, ground-fixed prints and raindrops
    environment/  timeOfDay.ts  Sun.tsx  ✅ time-of-day presets, sun, shadows and hemisphere light
                  nightLights.ts  nightLights.test.ts  ✅ light sources clustered from emissive geometry, nearest-first lamp slots (10.3)
                  weather.ts  weather.test.ts  ✅ seeded weather cycle and world-anchored raindrops (10.4)
                  nightSea.test.ts       ✅ the landing's --mw-ocean-night matches the night filter on deep water
                  Sky.tsx                ✅ explore dome, cloud belt and fog distances
                  Ambience.tsx           ✅ one batch for chimney smoke, butterflies, waterfall spray, the campfire, the lighthouse beam, mountain snowfall, the island's small life, footsteps and rain
                  ambientMotion.ts  ambientMotion.test.ts  ✅ stepped sprite paths and reduced motion
                  footsteps.ts  footsteps.test.ts  ✅ footfalls, the ground underfoot, dust puffs and beach prints (7d.8)
                  Soundscape.tsx         ✅ starts the sound engine while Sound is on, passing the campfire and the rain (7d.10, 10.7)
                  soundEngine.ts         ✅ Web Audio sea, wind, board hiss, birds, crickets and the campfire, loaded only with Sound on (D105)
                  soundMix.ts  soundMix.test.ts  ✅ sea and wind levels by height, swell and gusts; the chorus's levels, bird phrases, cricket and crackle synthesis (10.7)
    terrain/      islandDef.ts  heightField.ts  heightField.test.ts  ✅ seeded height grid and island layout data
                  Terrain.tsx  paths.ts  paths.test.ts  ✅ biome mesh and draped paths
                  scatter.ts  scatter.test.ts  ✅ seeded biome scatter and footprint exclusions
                  river.ts  river.test.ts  ✅ river course queries, stations, waterfalls and bed carving
                  riverBanks.ts  riverBanks.test.ts  ✅ seeded reeds, ferns and boulders from each river's data
                  pathEdges.ts  pathEdges.test.ts  ✅ seeded tufts, pebbles and flowers along each trail's sides
                  seaStacks.ts  seaStacks.test.ts  ✅ crags and rocks on the seeded sea stack shoals
    water/        oceanV1.ts             ✅ temporary stepped water for the lab
                  Ocean.tsx  oceanHeight.ts  oceanHeight.test.ts  ✅ height-and-slope texture and tiered ocean mesh
                  surfBreak.ts  surfBreak.test.ts  ✅ the surf break: sets, sandbar, peel, whitewater and gameplay queries (9.1)
                  takeoff.test.ts         ✅ the take-off window against the island's sets (9.5)
                  riding.test.ts          ✅ pump, peel and ride endings against the island's break (9.6)
                  paddleOut.test.ts       ✅ paddle-out timing against the island's seeded break and channel (9.4)
                  surfPatch.ts  surfPatch.test.ts  ✅ the break's vertex grid, per-frame fill and the ocean mesh around it
                  seaClock.ts            ✅ one wave clock per ocean, shared with the surfer (9.3)
                  River.tsx  riverMesh.ts  riverMesh.test.ts  ✅ grid-aligned river water with flow and plunge attributes
    assets/       loadModel.ts              ✅ assign the shared material to model instances
                  useWorldModels.ts         ✅ load model GLBs through `glb.ts`
                  glb.ts  glb.test.ts       ✅ small GLB reader for our generated models, tested against GLTFLoader (D71)
                  mergeModelGeometry.ts     ✅ decode and merge static GLB geometry in model space
                  nodeNames.ts  nodeNames.test.ts  ✅ parse special model node names
                  modelColliders.ts  modelColliders.test.ts  ✅ read positioned collider nodes
                  cabinCameraBounds.ts  cabinCameraBounds.test.ts  ✅ cabin bounds with the porch and doorway open
    props/        InstancedProps.tsx      ✅ scatter batches, quality density and explore occlusion fades
                  Prop.tsx               🔲
    fauna/        Fauna.tsx              ✅ shared wildlife batch and quality thinning
                  behaviour.ts  behaviour.test.ts  ✅ seeded wander, idle, flight, return and stepped poses
    locations/    Cabin.tsx  beach.ts    ✅ cabin cutaway and beach gear placement
                  Bridge.tsx             ✅ bridge colliders and merged outdoor mesh with interactable hit ranges
                  pickups.ts  pickups.test.ts  ✅ removable vertex ranges in the outdoor mesh (9.3)
                  site.ts                ✅ layout props on the terrain: colliders, `fx_*` anchors and camera bounds
                  headland.ts            ✅ headland props and lamp anchor
                  trailSteps.ts  trailSteps.test.ts  ✅ each trail's flights: terrain-derived tread profile and walkable treads
                  trailFences.ts  trailFences.test.ts  ✅ rope fence runs along the drops beside a trail
                  signposts.ts  signposts.test.ts  ✅ signpost boards aimed along their trails, sized to their names
                  trails.ts              ✅ places the flights, fences and signposts, their colliders and keep-clears
                  skiLift.ts  skiLift.test.ts  ✅ terrain-derived lift line: stations, pylon heights, sagging cables and chairs
                  skiLiftSite.ts         ✅ places the lift models, colliders, camera bounds and scatter corridor
                  bridgeGround.ts  bridgeGround.test.ts  ✅ shared arch profile, walkable deck and camera clearance
                  cabinGround.ts         ✅ shared cabin deck and stair heights
                  cabinCutaway.ts  cabinCutaway.test.ts  ✅ camera-facing wall selection
    layout/       world.ts  world.test.ts  ✅ locations, props, spawn and walkable layout verification
                  cabinInterior.ts        ✅ cabin-local furniture and wall placements
    player/       character.ts  character.test.ts     ✅ rigid parts bound as one skinned mesh
                  poses/*.ts  poseSampler.ts  poseSampler.test.ts  ✅ idle, walk, run, interact, sit and type at 12 fps
                  action.ts  action.test.ts  ✅ scripted reach, sit, type and stand-up placements
                  Player.tsx  controller.ts  controller.test.ts  ✅ movement, actions and blended pose playback
    collision/    colliders.ts  resolve.ts  resolve.test.ts  ✅ spatial hash and circle push-out
    interaction/  modelInteractions.ts  modelInteractions.test.ts  useLocationInteractions.ts  ✅ positioned GLB anchors, object picking, interaction input, and the Prompt and cabin marker projections
    interaction/  useIslandPins.ts       ✅ overview pin projection from `layout/world.ts` landmarks (7d.1)
                  selection.ts  selection.test.ts  approach.ts  approach.test.ts  ✅ proximity ranking and collision-aware routing
                  eggs.ts  eggs.test.ts  ✅ easter egg state: lighthouse Morse timing and the sandcastle's fall and rebuild (10.8)
                  useMenuTravel.ts  menuTravel.ts  menuTravel.test.ts  ✅ menu flights and collision-aware approach planning
    lab/          LabMount.tsx  LabScene.tsx  DebugOverlay.tsx  DebugOverlay.module.css  ✅ dev-only model preview and debug stats
                  CabinInteriorPreview.tsx ✅ furnished cabin cutaway for art review
                  LabCameraPan.tsx       ✅ lab-only camera panning
                  CharacterJointControls.tsx  CharacterJointControls.module.css
                  characterJointPreview.ts  characterJointPreview.test.ts  LabCharacter.tsx
                                          ✅ joint controls, pose playback, snowboard turntable and repeatable pose links
                  Diorama.tsx  DioramaCamera.tsx  dioramaTerrain.ts  ✅ dev-only diorama and debug camera
                  dioramaLayout.ts       ✅ diorama scenery placements
                  HeightMapPreview.tsx  HeightMapPreview.module.css  ✅ north-up elevation and trail preview
                  TerrainPreview.tsx    ✅ full-island terrain, scatter and ground-level trail preview
  games/
    GameScene.tsx                        ✅ lazy host for staged and in-place games, countdown and pause (8.3, 9.3)
    core/         session.ts  scoring.ts  records.ts  input.ts (+ tests)
                                         ✅ pure game transitions, scoring, record format and input state
                  spray.ts  spray.glsl.ts ✅ one bounded batch of stepped puffs in three palette shades, shared by both games (8.8, 9.8)
    snowboard/    course.ts  course.test.ts  kickerProfile.ts
                                         ✅ seeded downhill terrain and placements (8.5)
                  riding.ts  riding.test.ts  SnowboardGame.tsx  scenery.ts
                                         ✅ board physics, chase camera and streamed snow and scenery (8.6)
                  poses.ts               ✅ snowboard rider poses, including the grab, used by the game and the development lab
                  scoring.ts  scoring.test.ts
                                         ✅ airborne tricks, gate lanes, and point pickups (8.7)
                  snowSpray.ts           ✅ carve trails and landing puffs on the core spray batch (8.8)
    surf/         poses.ts  poses.test.ts  ✅ surfer poses on foot, paddling and riding, with their sampler; used by the lab (9.2b)
                  SurfGame.tsx  water.ts  water.test.ts
                                         ✅ board pickup, wading, paddling and return (9.3), duck-dives and lineup (9.4)
                  takeoff.ts             ✅ take-off window and paddle speed on the wave face (9.5)
                  riding.ts              ✅ speed, steering and line on the peeling wave (9.6)
                  scoring.ts  scoring.test.ts
                                         ✅ per-wave length, speed, pocket, turns and cutbacks through the core's combos (9.7)
                  effects.ts  effects.test.ts
                                         ✅ rail spray, dive, hit and wipeout splashes, and the close surf's loudness (9.8)
  audio/                                 🔲 later: more sounds beyond 7d.10's sea and wind
```

## Hard boundaries

| Module | May import | Must not import |
|---|---|---|
| `content/` | nothing project-internal | everything else |
| `ui/` | `content/`, `state/` | `world/`, `games/`, three |
| `app/` | `content/`, `ui/`, `state/`, `world/WorldMount` (home page), `world/lab/LabMount` (dev-only lab page) | anything else in `world/` |
| `world/` | `state/`, `content/sections.ts` (ids only), three and R3F. `WorldCanvas` may lazily import `games/GameScene`, and the development lab uses the snowboard and surf pose data (D109, D113). | `ui/` components |
| `games/` | `state/`, other `games/` modules; types only from `world/`, three and R3F, whose values arrive in the `gameKit` prop (D107, enforced by ESLint) | `ui/` components, values from `world/`, three or R3F |
| pure modules (`pixelMath`, `collision`, `heightField`, `poseSampler`, `nodeNames`, `games/core` logic) | other pure modules | React, R3F, DOM |

## Routes & page model

| Route | Renders |
|---|---|
| `/` | Hero (prerendered HTML) + Settings + `WorldMount` + `PanelHost`. `/?s=<sectionId>` opens that panel on load. |
| `/about` `/skills` `/contact` `/cv` | Section component as a full page |
| `/projects` | Project list. `/projects/[slug]` = project detail (`generateStaticParams`, `dynamicParams = false`). |
| `/lab` | Dev-only viewer. `?model=<name>` renders one model on a ground plane sized to its rotating footprint (minimum 4 × 4 m). `grid=1` shows its unit grid, and `spin=1` shows each side in two-second steps. Arrow keys or pointer drag pan the camera. The Quality selector changes tiers in place and `quality=low`, `medium` or `high` sets the initial tier. `scale=<integer>` overrides the fitted scale, `cam=persp` selects the perspective camera, and `atlas=1` previews repeating planks on the ground plane. `lut=identity` previews the neutral grade. The static export omits the route. |

`/lab?scene=diorama` shows the playable 30 × 30 m look-spike island. WASD
and arrows move relative to the camera. Shift runs. Coarse pointers get the
joystick, Run toggle and Interact button. The orthographic camera follows
the player with a lens offset that keeps the cabin framed. Pointer drag
adjusts that offset until the next rotation. Q/E, the camera buttons or a
two-finger twist rotate by 90°. The wheel, − / +, Z, a pinch or the zoom button
change the zoom when the tier's buffer allows it. An explicit integer
`scale` overrides both zoom settings. `view=0…3` and `zoom=out` set the
initial view and zoom for repeatable screenshots. Press V or use the camera
button to switch modes. The lab starts in the saved mode unless
`cam=ortho` or `cam=persp` sets the starting projection. Perspective links
start from a cabin-facing orbit at 26° + 90° per view, at the far distance
when `zoom=out` is set. Both projections follow the player.

Add `&input=1` to inspect input direction and the run flag, player position
and pose, and the counts for Interact (Enter, Space or the touch button)
and Esc.

`/lab?scene=heightmap` shows the baked island grid north-up. Elevation bands,
landmark labels, the river and trail lines use the same height and placement
data as the terrain definition. The 2D canvas preview works without WebGL2.

`/lab?scene=terrain` frames the path near the cabin plateau at the game
scale. Add `zoom=out` for the whole island, `view=0…3` for the four dimetric
angles or `cam=persp` for a ground-level view from the beach. The wide view
fits a 400 × 225 m camera-space frame on every tier and snaps to its buffer
pixels. Add `shore=1` to frame the waterline in either camera. The Quality
selector adjusts scatter density alongside the water detail and pixel scale.

`/lab?scene=island` runs the same playable scene as `/` with the render
overlay. Use `cam=ortho` or `cam=persp`, `view=0…3`, `zoom=out`, and the
Quality selector. `overview=1` fits the full island in a 365 × 205 m
orthographic frame for review. `arrival=overview` previews the home
backdrop with view 0 and input disabled. `flight=<0…1>` holds a frame of
the arrival flight, and `inset=<left>,<bottom>` reserves space in CSS
pixels at the start. `at=cabin` starts the player on the porch
approach. `at=inside` and `at=outside` use the cabin model's doorway spawns,
and `input=1` enables the input and position readout.
Use `cam=persp&look=sea` from the beach, `cam=persp&at=peak-trail&look=peak`
from the west trail, and `cam=persp&look=across` from the beach to reproduce
the atmosphere review angles. `at=waterfall` starts on the east bank below
the plunge pool (add `cam=persp&look=waterfall` to face it). `at=bridge` and
`at=bridge-west` start on the forest trail at either approach. In Explore,
use the matching `look=` value to face across the span. `at=bridge-top`
starts on the crown and `at=bridge-bank&look=bridge-side` frames the arch
from the upstream bank. `at=bridge-under&look=bridge-under` puts the
Explore camera under the deck with the player in the downstream shallows.

For `/lab?model=character`, the joint picker and X/Y/Z sliders inspect one
joint at a time from −60° to +60°. Selecting another joint or resetting the
pose restores the previous joint to rest. Use the rotation buttons, Q/E or
`view=0…3` for the four turntable angles. Joint links take an id without
the `j_` prefix and angles in degrees, for example
`/lab?model=character&joint=arm_lower_l&x=-60&view=3`. The preview keeps the
lowest point of the posed model at ground level when a slider is active.
Choose Idle, Walk, Run, Interact, Sit or Type in the pose picker or use `?model=character&pose=walk`.
Add `&frame=3` to hold a zero-based frame for repeatable screenshots. Changing
the picker resumes playback for the selected pose. Reduced motion holds the
first frame during playback. The expression picker can match the pose or hold
a face for inspection. Use `&expression=neutral`, `grin` or `focused` for
repeatable screenshots. The character preview uses the page's paper
background so empty pixels stay out of the glow pass.

Open `/lab?model=character_snow` for the snowboard rider and board on
`snow_ground`. Choose a pose in the picker or link directly with
`pose=ride`, `carve-left`, `carve-right`, `crouch`, `air`, `grab`, `spin` or `crash`.
Q/E, the rotate buttons and `view=0…3` provide the same four angles.
`/lab?model=board_snow` shows the board by itself.

Open `/lab?model=character_surf` for the surfer and `board_surf`. The picker
or `pose=` chooses `carry`, `wade`, `paddle`, `duck-dive`, `sit`, `sit-turn`,
`pop-up`, `stand`, `carve-left`, `carve-right`, `crouch` or `wipeout`, and
`frame=` holds one frame. Poses on the board show a `water_2` plane at the
surface; `water=0` hides it to check what is under the water.
`/lab?model=board_surf` shows the board by itself.

- **Panels.** `uiStore.open(sectionId)` shows `PanelHost` over the world and
  writes `?s=<sectionId>` with `history.replaceState`. Esc, the Close button
  or a backdrop click clears it. Panels and pages render the same
  `ui/sections/*` component (D46). Dialog styling is scoped to the shared
  panel. The dialog grows to its content up to the viewport limit, then
  scrolls inside the frame with a sticky Close control.
- The GitHub and LinkedIn icons on the hero and in the dialogs open their
  profiles in new tabs.
- The home hero uses the profile's name and role. Until the owner fills in
  the pitch, it describes the two ways to browse the site. View portfolio
  opens Projects over the island and links to `/projects` without JavaScript.
  Explore is enabled after the first rendered frame. It dismisses the hero
  and starts the arrival flight. World input is enabled when the flight
  lands (Camera → Arrival). The Settings trigger appears during Explore
  and opens a modal without a section URL. The hero offers Turn off Lite
  mode while the saved Lite setting is enabled.
- Behind the hero the world is the island overview, a backdrop rather than
  a place: the menu, View portfolio and `?s=` open panels over it without
  camera or player travel (D84). Closing the panel shows the hero again.
  After landing, the menu travels as before.
- On `/` the menu opens panels (modified clicks still
  open the page). From the start of Explore, the links are in a compact Menu
  disclosure. The menu requests camera and player travel when the section
  has a matching object. Focus returns to Menu when the panel closes.
  Inside a panel, links
  to another section's route open that panel. While a panel is open the world
  ignores the keyboard, so arrows and Space scroll the panel.
- Section ids: `about`, `skills`, `projects`,
  `projects/<slug>`, `contact`, `cv`. Defined once in
  `content/sections.ts` with title and route. Panels show sections only
  (D80).
- Every content page links back to the island (`/`). Moving between pages and
  `/` unmounts the world, which is fine because returning reloads from the HTTP
  cache.
- Content pages live in the `(content)` route group and ship **no JavaScript**
  (D45): links between them are full page loads of small static HTML files.
  Sections must therefore render completely on the server, with no hooks.
- Canonical URLs and the sitemap share the configured site origin. Home
  publishes Person JSON-LD from the profile. Home and section pages use a
  1200 × 630 island overview screenshot for social cards. Project details
  use their own first screenshot when available.
- Sections never show placeholders: they drop `TODO(owner)` text with
  `shown()` / `filled()` and show a short "coming soon" note when a whole
  section is still empty.

## Content model (`src/content/types.ts`)

```ts
type Link = { label: string; href: string };
type Image = { src: string; alt: string; width: number; height: number };

type Profile = { name: string; role: string; pitch: string; location?: string;
  about: string[]; photo?: Image; links: Link[]; cv?: string }; // links: GitHub, LinkedIn…; cv: "/cv.pdf" once it exists
type Project = { slug: string; title: string; summary: string; period: string;
  role: string; description: string[]; responsibilities: string[];
  challenges: { title: string; body: string }[]; tech: string[];
  images: Image[]; repo?: string; live?: string };
type SkillGroup = { name: string; skills: { name: string; level?: 1 | 2 | 3 }[] };
type Contact = { email?: string; links: Link[]; availability?: string };
```

Strings are plain text. Paragraphs are arrays. Order in the arrays is display
order (no featured flag, D5). Images live in `public/content/`.
`content.test.ts` checks slugs are unique, URLs and images resolve, and there
are no empty required fields. Until the owner fills them in, files contain
`TODO(owner)` placeholders: required text uses `todo("what")`, which yields
`"TODO(owner): what"` so the UI can detect it with `isTodo()`, and missing
optional fields are a `// TODO(owner): …` comment. Dates are `YYYY` or
`YYYY-MM`, and a missing `end` means "present". `sections.ts` lists the
top-level sections in menu order, and `getSection(id)` resolves any id,
including `projects/<slug>`, or returns `undefined` for an unknown id or slug.

## State (`src/state`)

| Store | Holds | Persisted |
|---|---|---|
| `uiStore` | `panel: SectionId \| null`, `open(id)`, `close()`, `heroDismissed` and `settingsOpen`. | no |
| `settingsStore` | `quality: "auto" \| "low" \| "medium" \| "high"`, `reducedMotion: "system" \| "on" \| "off"`, `lite: boolean`, `preferredCamera: "diorama" \| "explore"`, the first-visit flag `cabinFound` (7c), `sound: boolean`, off by default (7d.10), and `surfHud: boolean`, the surf HUD bar, shown by default. | localStorage |
| `worldStore` | World loading and Auto quality tier, active `cameraMode`, cabin `interior`, diorama `view`, `zoom`, `rotating` and `zoomAvailable`, Explore distance and orbit intent, and `travelTo(sectionId)` for menu requests. Arrival (7c): `arrival: "overview" \| "flight" \| "landed"` and `overviewInset`. The active `game`, with `startGame` and `endGame` (8.3). | no |
| `playerStore` | `position`, `velocity`, `facing`, `state` (`idle`, `walk`, `run` or an action: `interact`, `sit`, `type`, `stand`; hot: write in `useFrame`, read with `getState()`) | no |
| `interactionStore` | `nearby: InteractableId[]`, `focused`, `trigger()`, the Prompt's projected `point`, the cabin `marker` point (7c), and the easter egg `note` on show (10.8) | no |
| `inputStore` | touch joystick vector, run toggle, interact presses from `ui/TouchControls` (keyboard is read directly by `engine/input.ts`) | no |
| `gameStore` | active game session, score, combo, best score and `send(event)`. Held and buffered controls stay outside React. | best score per game in localStorage |

## Coordinates & units

- three.js Y-up. **1 unit = 1 metre.** Sea level `y = 0`.
- North = −Z, east = +X. The island is centred at the origin, ~280 units across *(tune)*.
- In the **default view** the camera looks from the **south-east** (from
  +X+Z toward −X−Z), so model fronts (+Z) and right sides (+X) face it. The
  visitor can rotate the view in 90° steps (see Camera), so **every side of
  every model can be seen**.
- Model generators use the same axes (Y up, front +Z). There's no conversion
  anywhere. See MODEL_BRIEF.md.

## Rendering pipeline (`world/engine/PixelPipeline.tsx`)

The scene is **rendered small and scaled up with nearest-neighbour filtering**. It isn't pixelated after the fact.

```
1. Choose the full-size scale s (integer), then the tier's pixel size (pixelMath.selectWorldBuffer):
     s = max(2, round(sqrt(deviceW·deviceH / targetArea)))
     targetArea = 640×360 (medium/high) or 480×270 (low)
     full (low):         scale = s,              PPU = 16
     half (medium/high): scale = round(s / 2),   PPU = 16 · s / scale   (same framing, D30)
     bufferW = ceil(deviceW / scale) + 2,  bufferH = ceil(deviceH / scale) + 2   (1 px margin)
2. Diorama camera only (orthographic, outside a spin). Snap the camera (pixelMath.snapCamera):
     project the desired camera position onto camera right R and up U,
     round each to a multiple of 1/PPU,
     keep desired − snapped as the remainder in buffer pixels (−0.5 ≤ r < 0.5).
3. Render the scene into the low-res target (colour + depth, with normals and light in a second
   attachment per D11 and D31; alpha 1 flags emissive pixels).
3a. In playable scenes, draw the posed player alone into a second depth texture at the same
    resolution, using the same camera (D56).
3b. Glow (medium/high): extract emissive pixels into a half-float target at device/6, then
   blur it with two separable 9-tap passes (the second spread ×2).
4. Post pass at low res: outlines → add glow × preset.glow on medium/high → player occlusion
   silhouette → colour grade (3D LUT, then preset saturation and warmth).
5. Center the scaled buffer, shift it by −remainder·s (0 for perspective),
   then round its origin to the nearest device pixel. Blit with nearest
   filtering at scale s, cropping the margin at the canvas edges.
   During a camera or zoom dissolve, a 4×4 Bayer pattern reveals the new pixels over
   the previous graded frame in the same blit.
6. HTML UI sits on top at native resolution.
```

- The canvas follows `window.devicePixelRatio` as it changes and uses
  `gl = { antialias: false }`. The pipeline owns the final render (R3F
  `useFrame` with priority 1). `toneMapping = NoToneMapping`. Textures are
  sRGB and output is sRGB.
- The orthographic frustum height in world units is `bufferH / PPU`.
- Lab close-up adds one full-size scale step above the fitted scale.
  Zoom-out uses the fitted scale. At DPR 1 and medium quality,
  1280 × 720 uses a 642 × 362 buffer at 24 PPU close up, and 1282 × 722 at
  32 PPU zoomed out. The 1920 × 1080 close-up is 962 × 542 at 32 PPU and
  the 390 × 844 portrait view zoomed out is 392 × 846 at 32 PPU.
- On `/`, the arrival overview and flight override pixels per unit and
  snapping through `camera.userData` (Camera → Arrival, D81). The blit scale
  stays the integer fitted scale.
- **The pipeline is camera-agnostic.** The explore camera (perspective) uses
  steps 1, 3, 4, 5 and 6 without snapping. Outlines linearise depth for
  perspective. From 18–30 m the material fades detail tiles to their linear
  average colour (`atlas.json → averages`). It can start earlier at grazing
  angles where one buffer pixel covers multiple texels.
- Moving objects (the player) may also be snapped to the pixel grid in
  screen space if they shimmer.
- `pixelMath.ts` is pure and unit-tested: scale and buffer selection, snap and
  remainder, world↔buffer conversion.

### Quality tiers (`engine/quality.ts`)

| Tier | Target area | Pixel size | Shadows | Outlines | Glow | Scatter density | Water | Explore fog distance |
|---|---|---|---|---|---|---|---|---|
| low | 480×270 | full | 1024 hard | on | off | 40 % | stepped colour only | 60 |
| medium | 640×360 | half | 1024 hard | on | on | 100 % (7b.9, D72) | + foam and glints | 90 |
| high | 640×360 | half | 1024 hard | on | on | 100 % | + swell | 120 |

`auto` starts at Low on coarse pointers and High elsewhere (D93). It averages
10 seconds of visible, uncovered play per decision (D59). Low can step up
at 57 FPS and Medium at 75 FPS. Medium steps down below 52 FPS and High
below 55 FPS. A downshift caps further Auto upgrades until a fresh scene is
loaded. Opening a dialog or hiding the tab discards the partial sample.
The current Auto tier is shown and overridable in Settings.
The lab's Quality selector switches buffer target, pixel size, glow, water
and scatter density.
The island and lab use the same sun shadow map on all tiers.

## Camera (`world/engine/CameraRig.tsx`)

Two modes (D21), switched with **V** or a button in the camera controls:

| Mode | Camera | Used for |
|---|---|---|
| `diorama` | Orthographic dimetric, pixel-snapped, 4 views, integer zoom | Arrival overview and flight, menu travel, interiors, panels: crisp pixel art |
| `explore` (**default**, D92) | Perspective third-person behind the player, free orbit | Walking around like a video game; where the arrival lands |

`worldStore.cameraMode` holds the active mode. `settingsStore.preferredCamera`
remembers the visitor's last choice (persisted), starting at `explore`. The
settings store is at version 1: `migrateSettings` moves version-0 settings,
which saved `diorama` on every first visit, to `explore` once (D92). Switching uses a short dither
dissolve, or an instant cut with reduced motion.

### Diorama mode

- Orthographic. Presets in `cameraPresets.ts`:
  `{ id, yawDeg, elevationDeg, scaleBoost }`. Default
  `dimetric = { yaw: 45, elevation: 30, scaleBoost: 0 }`. At 45° and 30°, world
  axes project to exact 2:1 pixel lines.
- Follows the player with a critically damped spring (`maath/easing.damp3`,
  0.25 s) and 0.1 s of horizontal look-ahead based on resolved velocity.
  Reduced motion removes the lead. The sun takes the damped focus and
  `PixelPipeline` snaps the render camera **after** damping.
- **Four views.** `view` 0–3 adds `view × 90°` to the preset yaw (default
  45°, so 45°, 135°, 225° and 315°). Every view keeps the exact 2:1 pixel
  lines. Q/E, the on-screen buttons, and a two-finger twist rotate one step.
  The rotation is a 350 ms eased spin around the tracked player (shimmer
  during the spin is acceptable), then snapping resumes. The lab's
  orthographic lens offset preserves the cabin framing as the camera orbits.
  With reduced motion it's an instant cut. Movement follows the current
  camera heading, including during a spin. The sun stays fixed in the world,
  so some views are backlit (ART_DIRECTION → Light).
- **Zoom only by integer scale.** Scale offset = `zoom + scaleBoost`:
  outdoors the visitor can step out one level (`zoom: -1`, mouse wheel, − / +,
  pinch or a button) to see more of the island. The cabin centres the room
  and adds `scaleBoost: +1` to the stored diorama zoom. The boost adds
  render pixels per metre at the exterior buffer resolution. A narrow
  viewport caps the framing at the largest integer scale that fits the
  room's 16.5 m frame, with the same minimum scale of 2 and a finer buffer
  when the fit calls for one. Where the frame is still wider than the
  screen, the lens offset is limited so the player stays 2 m inside it. On the low tier zoom-out is
  disabled when the fitted buffer's drawable area would exceed the low
  tier's 480 × 270 target. A 200 ms dither dissolve uses the saved graded
  frame and the live frame's integer zoom. Reduced motion cuts instantly.
  The view and zoom persist while walking in and out of buildings.
- `travelTo(sectionId)` requests a damped flight to the matching object's
  `ix_*` anchor while its panel opens. The player auto-walks from within
  20 m using collision and ground checks, including the porch steps and
  doorway. Longer or blocked trips use the object's authored stand point.
  Reduced motion cuts both directly to the destination. Closing early ends
  the auto-walk and returns control.
- No free rotation in this mode (D20). Other presets (mini-game cams, vista
  points) can be added later without engine changes.
- Menu travel keeps the current view unless the destination names a preferred
  `view`. The workstation, bookshelf and documents use view 0 to keep
  their wall visible.

### Arrival (home, D81–D84)

The home page opens on the whole island and flies down to the character
when the visitor presses Explore. `worldStore.arrival` holds the stage:

```
overview ──Explore──► flight (2.0 s, or 3.0 s into Explore) ──► landed
                        │ any key, pointer down, wheel or touch: skip to landed
world error or context loss before landing → hero returns, stage resets to overview
```

- **Start.** `/` starts in `overview` with view 0, zoom 0 and the diorama
  camera, whatever `preferredCamera` says. The lab island starts `landed`
  unless `arrival=overview` or `flight=<0…1>` is set. The latter holds
  the flight at that progress for repeatable screenshots.
- **Overview frame** (`engine/arrival.ts`, pure). The camera centres on the
  island anchor `(0, 12, 0)` at a distance of 350 m and fits a
  365 × 205 m camera-space frame (the lab's former `overview=1` fit, now one
  `overviewFrame` constant in `cameraPresets.ts`) into the part of the
  screen allocated to the map. `ui/Hero` reads the map frame and publishes
  the occupied space on its left, top and bottom as `worldStore.overviewInset`
  in CSS pixels. The insets clear on landing. Pixels per unit are
  `min(freeW / 365, freeH / 205)` in buffer pixels, which is fractional. The
  centre shifts by half the inset in world units so the island sits in the
  middle of the free area. The blit scale stays the integer fitted scale
  (ART_DIRECTION → Pixel rules 1–2), and the settled overview is
  pixel-snapped like any diorama view. The post pass fills pixels beyond
  the ocean mesh with the deep-water atlas swatch.
- **PPU override path.** The rig publishes the frame's pixels per unit on
  `camera.userData.pixelsPerUnit` and an `unsnapped` flag on
  `camera.userData`. `PixelPipeline` uses them in place of the tier's pixels
  per unit and snapping. This replaces the dev-only `orthographicFit` prop
  (the lab overview moves to the same path), so production carries one
  mechanism.
- **Flight.** Explore sets `heroDismissed` and the rig moves from
  `overview` to `flight`. Over 2.0 s *(tune)*, with `e` = smootherstep:
  - zoom: pixels per unit interpolate geometrically,
    `ppu(t) = ppuStart · (ppuEnd / ppuStart)^e(t)`. Equal increments of
    eased progress have the same zoom ratio;
  - pan: the focus moves from the overview centre to the play focus
    (tracked player plus framing offset) with weight `e(min(1, t / 0.7))`,
    so the player is centred before the last third of the zoom;
  - distance: 350 → 33 m, keeping the whole frame inside the clip planes;
  - `ppuEnd` and the end focus are recomputed every frame from the live play
    framing, so a resize or quality change during the flight still lands
    correctly.

  The flight uses the play buffer's integer scale throughout, with its
  starting pixels per unit fitted to the overview in that buffer. Snapping
  is off during the move, as during a spin. At `t = 1` the rig draws the
  normal snapped diorama play frame before handing off to gameplay. The
  sun's shadow focus follows the camera focus.
- **Descent into Explore (D87).** When the saved camera is Explore, the
  flight takes 3.0 s *(tune)* and carries on into the third-person camera.
  One smootherstep progress drives both legs (`arrivalLegs`). The
  orthographic zoom and pan run up to a split, chosen so both legs shrink
  the frame at the same geometric rate (`arrivalSplit`). Then the
  perspective camera takes over as a 0.5° telephoto that frames the
  diorama play frame exactly. Over the descent it widens to 50° and
  dollies in, keeping the frame height on its geometric path
  (`descentLens`), while yaw, pitch and the look point ease onto the pose
  `ExploreRig` computes that frame. The last descent frame is the first
  Explore frame. Near and far track the distance, so clipping starts like
  the diorama camera and ends like Explore. `camera.userData.fogOffset`
  pushes the fog, the terrain detail fade and scatter culling out with the
  camera, plus a margin that eases to zero, so nothing fogs or pops at the
  handoff.
- **Skip.** During the flight, any key, pointer down on the canvas, wheel or
  touch ends it: the rig jumps to the landed frame with the 200 ms dither
  dissolve. A menu click opens its panel immediately and waits for the
  first landed frame before starting cabin travel. Skip inputs themselves
  leave the player at the start point: the beach, or the chosen pin's place.
- **Landing.** `arrival` becomes `landed` and world input is bound. When the
  saved preference is Explore, the descent has already put the Explore
  camera in place. A skip during either leg dissolves straight into it. The controls hint and cabin marker appear (below). A restored
  context or a remounted scene after landing starts `landed`.
- **Reduced motion.** No flight: Explore cuts straight to the landed frame.
  The overview is a still frame.
- **Backdrop rendering (D82).** Behind the hero (`overview`, hero shown, no
  panel or dialog, tab visible) the canvas renders at 30 fps *(tune)* through
  demand frames on a 33 ms timer, so water, smoke, birds and wildlife move.
  Low and reduced motion render one still frame, redrawn on resize, quality
  change or context restore. Hidden tabs and an overview covered by a
  panel or dialog stop rendering. A direct panel link still gets its
  initial backdrop frame before it pauses. Overview frames never feed
  the Auto quality sample. On its first ready frame the canvas appears
  through a 320 ms 4×4 ordered dither: eight CSS mask steps in
  `WorldMount.module.css`, none with reduced motion (7d.2).

UI for the arrival is HTML at native resolution, outside the world chunk:

- **`Hero`**: the name, actions and profile links sit to the left of the map
  on landscape viewports at least 900 px wide and below it otherwise. A
  `ResizeObserver` measures the map and fits the live overview. The same
  frame shows the still island when the world can't run. Explore dismisses
  the landing UI and starts the camera flight.
- **`Loader`**: while the world loads, the map frame renders a native
  progress bar and a CSS wave animation. Its 1152 × 56 transparent sheet
  contains twenty-four 48 × 56 frames rendered at 12 fps from the character
  GLB, atlas and a standing wave pose sequence. The live world takes over
  on the first rendered frame.
- **`ControlsHint`** shows the current camera and pointer controls once
  per arrival (D99). It starts 300 ms after landing, waiting for any dialog
  or interaction prompt to clear. It goes away after 8 s, after 4 s of
  cumulative movement or on dismissal. Movement is sampled from
  `playerStore.state` every 250 ms outside the render loop. The hint sits
  bottom-left on wide screens with a fine pointer and below the top buttons
  otherwise. Settings lists all the controls during Explore.
- **Hero entrance** (7d.2): pure CSS in `Hero.module.css`, so it runs from
  the first paint without JavaScript. The name wipes in over eight steps
  (480 ms), then the role, pitch, actions and links rise in turn, ending by
  0.9 s. It runs only under `prefers-reduced-motion: no-preference`.
  Settings exist only on the client, so `Hero` adds `data-motion="reduce"`
  to the stage in an effect for the in-app setting and Lite mode. The
  actions sit on a 2 px ledge and press into it.
- **Hero exit**: Explore sets `uiStore.heroLeaving` with `heroDismissed`, so
  `Hero` keeps the stage for a leaving phase: `data-leaving` runs `hero-out`
  and the stage is `inert`. `Menu` stays a full bar while `heroLeaving` is
  set, because its compact form leaves the page flow and would lift the
  hero mid-exit. Meanwhile it rolls up (`bar-out`, `inert`), and the
  compact trigger and the `Hero` tools (Settings, later Map) drop in once
  it's gone; Settings waits for the hero to leave. The stage unmounts and the flag clears on that animation's
  end, not on a timer, because the flight's first frames can hold CSS
  animations back; a 0.9 s timer covers a hidden tab. `IslandPins` keeps the last pin
  positions while it leaves, since the world clears them when the flight
  starts. Reduced motion and Lite skip the phase.
- **Hero card**: the hero sits in a one-pixel sand frame with stepped
  corners, drawn by two `clip-path` layers so the card itself stays
  unclipped. `HeroArt` puts a pixel skyline on its top edge and a wave on its
  bottom edge: SVG paths from `pixelArt` rows, sized in art pixels of
  `--px` (2 CSS px, 3 beside the island on wide screens that are taller
  than 760 px). Shapes filled with `--mw-ocean` hide the frame line behind
  them. The sun sets into the top edge at golden hour, stands higher in the
  morning and by day, and becomes a moon with twinkling stars at night. It
  follows `useTimeOfDay`, written to `data-time` in an effect, so the
  prerendered page shows golden hour first. Clouds drift one art pixel about
  every 1.5 s. On entrance the sun or moon moves from `--from` to `--rise`,
  six art pixels in six steps over 600 ms, so every step lands on a whole
  pixel. Both hold still, like the entrance, under reduced motion and Lite.
  `Hero` also writes the time of day to `main[data-time]`; at night it
  points `--mw-ocean` at `--mw-ocean-night` for the whole landing, the
  overview's deep water (`water_0`) under the night filter.
  `nightSea.test.ts` replays that filter from the palette and the night
  preset and fails if the token drifts.
- **Content page look (11.8)**: the pages reuse the hero's art from
  `ui/skyArt.ts` through the hook-free `ui/Sprite`, in `--mw-wood` line and
  `--mw-paper` fill at the same 2 px art pixel. `SectionHeader` stands on a
  one-pixel wood rule with the skyline at its end, beside the text on wide
  pages and below it under 40rem. The sky is still (a server page has no
  motion setting) and shows the day sun. The footer rule carries the wave.
  Cards (skill groups, projects, the About card, contact tiles, the CV file)
  use the hero card's two-step corners. They're built from three bordered
  boxes (the card and two pseudo-elements) rather than the hero's
  `clip-path`, because the browser snaps borders to whole pixels and cards
  in a flowing grid sit at fractional positions, where a clip-path
  antialiases. Ledges are `drop-shadow` filters, so they follow the steps.
  Dialogs hide the skyline, the rule and the pseudo frames and keep their
  rounded cards.
- **`IslandPins`** (7d.1, D103): pixel pins over the cabin, beach,
  campsite, ski lift and lighthouse while the overview is behind the hero.
  `layout/world.ts → landmarks` gives each pin's anchor and the start point
  and facing for Explore from it. `useIslandPins` projects the anchors into
  `interactionStore.pins` in viewport percent, only when one moves, and
  clears them when the overview ends. The pin layer copies the canvas box.
  Hover or focus shows a card. Mouse and keyboard explore on click, and
  touch shows the card on the first tap and explores on the second.
  Choosing a pin calls `startArrival(reducedMotion, id)`, which sets
  `worldStore.startAt` before the flight. `IslandScene` spawns the player
  from it, so the flight, or the reduced-motion cut, lands there. The
  Explore camera starts behind the player's facing. The beach pin starts
  where Explore always does. `resetArrival` clears `startAt`.
- **`CabinMarker`**: a pin above the cabin door anchor from landing until the
  player first enters the cabin or opens any panel
  (`settingsStore.cabinFound`). The world writes the projected point to
  `interactionStore.marker`, like the Prompt's point, when it moves by at
  least 0.5 % of the viewport. It shows only while the door is on screen,
  clear of the menu, camera buttons and bottom bar, and otherwise hides,
  with no edge indicator (D86). It also hides indoors and under panels.
  The anchor is the cabin model's `fx_door` node, on the door header. The
  world publishes the point only after landing and until the cabin is found,
  with a `behind` flag for points behind the Explore camera, which hide.
  Opening Settings hides it but doesn't count as finding the cabin. The lab
  island shows it too, for review.

### Map mode (8.9)

Once landed, **Map** or **M** reverses the arrival flight to the diorama
overview, framed across the full viewport at view 0. `worldStore.map`
tracks ascent, overview and descent while `arrival` stays landed. On
Low or with reduced motion the settled map holds a still frame.
The map uses the same five pins and input behavior as the landing.
The ski lift card identifies the snowboard entrance.

The player controller and world interactions hold during the map and its
flights. **Esc** or **Map** flies back to the same position, with the
previous view, zoom and Explore orbit retained. Choosing a pin spawns
the player at its start point, clears their old interaction and flies
down using the selected camera mode. Each pin choice is a fresh spawn
request, including repeat visits to the same place. Reduced motion cuts
to either endpoint. The Menu and Settings remain available. Portfolio
panels overlay the map and suspend its rendering while open.

### Explore mode (third-person)

- Perspective, 50° vertical FOV, behind and above the player. The aim point
  is 1.15 m above the feet, with a default pitch of 18° and distances of
  7 or 9.5 m. Near 0.3 m, far 480 m on the full island and 180 m in the
  look-spike diorama. The lab uses the close-up pixel scale for both distances.
- **Orbit:** drag with the mouse (pointer lock is optional), drag on the right
  half of a touch screen, or hold Q/E (or the arrow buttons) for continuous
  yaw. Pitch is clamped to 5°–60°. The mouse wheel or pinch picks one of two
  distances (near / far). After two seconds without orbit input, the camera
  eases behind the player when they move forward.
- Movement is camera-relative and the character turns toward its movement
  direction (no strafing). The follow is damped on position and yaw, with no
  head bob and no camera shake, which matters for motion sickness.
- **Obstruction:** the camera never goes below `heightAt(x, z) + 0.5`. It
  pushes in toward the player when a building's bounding box (from location
  models) blocks the line of sight. The lab combines cabin mesh bounds with
  authored wall and porch colliders to preserve the doorway and open porch.
  The wall base contributes the two side spans. The angled door leaf has 0.15 m of
  padding because its axis-aligned box already extends into the opening.
  Trees, props and other small occluders
  dither-fade when they cross the camera arm. The lab tracks each placement
  in the merged prop mesh.
- **Cabin:** keep the selected mode and switch freely between modes inside.
  Explore shortens the follow distances to 3.4 and 4.7 m using the same near
  or far selection. Its orbit avoids the open door, porch and solid
  furniture. Cutaway walls and roof give the camera clearance, and the rig
  can raise the orbit when an obstacle brings it close to the character.
  Section panels temporarily switch to diorama and restore Explore on close
  when it was active. This leaves the saved preference intact.
- The sky and horizon matter in this mode (Sky dome, far ocean, fog). The
  shadow camera covers ~40 units around the camera's focus and fades beyond.
- Reduced motion: allowed, with gentler damping and instant mode switches.
  Explore is the default after landing (D92).

## Materials & atlas (`world/materials`)

**Atlas.** `public/assets/gen/atlas.png` is 256×256, a grid of **16×16 px cells**
(16×16 cells, cell = 1 world unit at 16 PPU):

- rows 0–6: **swatches** in palette file order, skipping `emissive`. Each
  ramp gets four consecutive columns, four ramps per row. Each shade fills
  one cell.
- row 7: **emissive swatches** from column 0, drawn unlit.
- rows 8–15: **detail tiles** in filename order, filling one row at a time
  from column 0.

Unused cells are transparent. The generated index has the shape
`{ cellSize: 16, atlasSize: 256, cells: { wood_2: [2, 0], ... }, emissiveRow: 7, averages }`.
In `averages`, each tile name maps to three linear RGB channels sampled from
all 256 texels. WorldMaterial uploads them in a one-texel-per-cell lookup.
Cells are `[column, row]`, zero-based from the PNG's top-left. Tile keys use
the `tile_` prefix, for example `tile_planks`. GLBs store cell origins, so
adding or renaming a tile shifts later cells. Run `npm run gen`, not just
`npm run palette`, after changing tiles.

**UV scheme (two UV sets per vertex):**

- `uv` (TEXCOORD_0): position **inside** the cell, in cell units. For swatches
  it's `0,0`. For tiles it's world-projected at 1 unit = 1 cell and may exceed 1
  (it repeats).
- `uv1` (TEXCOORD_1): the **cell origin** `(col, row)` of the swatch or tile.

The shader wraps `uv` with `fract`, snaps to the centre of a texel within the
`uv1` cell, and reads the sRGB atlas with nearest filtering and mipmaps
disabled. `atlas.ts` disables the upload's vertical flip so row 0 matches the
top of the PNG. The world shares one texture and one material across meshes.
`loadModel` takes the decoded GLB scene, clones its nodes and assigns that
material to every mesh. The GLB cache retains the source geometry.

**WorldMaterial** patches `MeshLambertMaterial` via `onBeforeCompile` and
uses three's light, shadow and fog-distance inputs.

- Diffuse irradiance, including cast shadows, drives a **smooth toon ramp**
  (D30, values in ART_DIRECTION → Light). The shaded colour blends toward the
  preset's atlas swatch (`shadow_0` at golden hour) and into albedo as light
  rises, and the brightest light lifts toward `emissive_3`. Smooth-shaded
  models (`smooth()` in `art/lib/mw`) get round gradients. Flat-shaded faces
  get one colour each.
- Cells in atlas row 7 (the `emissive` ramp) are unlit (windows, lamps, fire)
  and use the preset's emissive multiplier (1 at golden hour).
- The explore pass discards fading prop fragments using a 4×4 Bayer pattern
  and a per-vertex fade shared by each merged placement. Fog also dithers out
  distant scatter where foliage breaks the skyline. Scatter uses the same
  atlas and light ramp, with instance-driven wind and tile footprint
  filtering in both cameras. The cabin uses the same Bayer pattern for its
  roof and camera-facing walls, including their shadow coverage.
- Fog uses the scene's linear or exponential distance settings and an
  optional world-height fade. The shader blends toward a palette swatch
  (`paper_2` by default) in clear, half-haze and full-haze bands. Terrain
  and scatter use eased transitions between bands. Dense haze suppresses outlines.

**Outlines (post pass).** A four-neighbour scan finds one-buffer-pixel
silhouettes on the far side of depth discontinuities. It shifts the darker
neighbouring colour toward `outline_0`. In both cameras the pass checks the
tangent planes at adjacent samples for a depth break. Planes that meet between
the samples describe a continuous crease, and closely spaced parallel planes
such as water and foam share a small world-space tolerance. Convex creases
shift the brighter face toward `paper_3`. Normals and light come from the
scene's second colour attachment on every tier (D11, D31).
The character will always get an outline.

**Glow (medium/high).** Emissive pixels (normal-light alpha 1) are extracted,
blurred at device/6 and added before the grade, scaled by the preset's
`glow`.

**Colour grade (post pass).** A 16³ LUT maps linear scene colours after
outlining. Identity is neutral and golden hour gently warms the palette.
The preset's `saturation` and `warmth` (a multiply toward `emissive_3`)
follow the LUT.
Scene pixels and the final blit use nearest sampling. The LUT interpolates
between colour samples.

**Occlusion.** The post pass compares the nearest posed player depth to the
resolved scene depth per pixel. Where a surface is closer than the player,
a staggered checker pattern blends `paper_3` into the scene before grading.
The shader reads the depth left by the existing `cut_*` and foliage fades,
so the silhouette follows actual coverage through the doorway and canopy.
The effect runs in both camera modes and on all tiers.

## Lighting & time of day (`world/environment`)

- `timeOfDay.ts` defines four presets in `timeOfDayPresets`: `morning`,
  `day`, `goldenHour` and `night` (10.1). Golden hour is the default and the
  look of the references. Each preset sets `sunDir` (the direction toward the
  sun, or the moon), sun and hemisphere colours and intensities, and the
  atlas swatches for shadow tint, the toon ramp's sunlit `glint`, sky bands,
  distant sea and the cloud ramp. The sky's lowest band supplies the island fog
  colour. The preset also supplies `emissiveBoost`, the LUT, `glow`, and the
  grade's `saturation` and `tint`. Night adds `darken` (D115). The cloud
  banks and the summit clouds swap their `cloud_*` swatches for the preset's
  `sky.clouds`. Saving changes to a preset updates the open lab through
  Next.js Fast Refresh. Fog colour applies when the scene enables fog.
- Settings → Time of day (10.2, `settingsStore.timeOfDay`) is Local clock or
  one fixed preset, golden hour by default (owner). Local clock maps the
  visitor's hour with `timeOfDayAt`: morning 6–10, day 10–17, golden hour
  17–20 and night otherwise *(tune)*. `useTimeOfDay` (in `settingsStore`, so
  the hero's sky follows it too) reads the clock each minute. `WorldCanvas` resolves the preset and passes it to the pipeline and
  the scene; the lab overrides it with `?time=` or its Time select.
- A new preset never rebuilds the world. The sun and hemisphere lights, the
  world materials (`setWorldLighting`), the sky, clouds, water
  (`setHorizon`), sprites and the post pass's grade all take it as uniform
  values. The grade's tint and the night filter stay compiled in, at identity
  values outside night, so a change never recompiles. The pipeline keeps the
  last graded frame and dissolves it into the new preset over 1.2 s in eight
  Bayer-dithered steps, the camera dissolve's mechanism with a longer, stepped
  clock. Reduced motion, the arrival flight and a resize cut instead. A game on its own
  stage, such as the snowboard run, keeps golden hour like its own sky and sun
  (D116); surfing stays on the island and follows its time of day.
- Sun directions keep the Low overview within 200k triangles: the shadow
  pass draws what its 40 × 40 × 100 m box crosses, and a sun below about
  30° from the east sweeps the eastern forest. Morning's sun is therefore at
  about 40°.
- `Sky.tsx` draws a camera-centred dome aligned to world bearings and one
  instanced belt of low-poly cloud banks in explore mode. Its palette bands
  dither in the same pixel buffer as the scene. Cloud lobes depth-test near
  the end of the frustum, and the post pass treats them as background for
  foreground silhouettes. Cloud drift runs at one fifth speed with reduced
  motion. The look-spike lab still uses its original post-pass gradient.
- One directional sun casts hard shadows using a nearest-sampled shadow map.
  The lab uses a 1024² map covering 40 × 40 units. The shadow camera
  follows the camera rig's focus and snaps along the light's right and up
  axes in whole shadow texels (D25).
- Hemisphere ambient uses sky and ground colours.
- Night lighting (10.3, D117): every glowing window, lantern, lamp, fire
  and the lighthouse glass is a light source. `IslandScene` reads the
  emissive-row vertices of the merged cabin and outdoor meshes and clusters
  them within 1.2 m (`clusterLamps`); a source's reach grows with its glowing
  area, from 2.5 to 7 m *(tune)*. It registers them with the rig's focus.
  Each frame the focus moves a metre, the pipeline fills 16 lamp slots
  nearest first. In the post pass's night filter, the first 4 slots are point
  lights that light any face turned toward them, and every slot pools on
  up-facing ground up to 4 m below it. The light is stepped in three
  Bayer-dithered bands and brings back the surface's own colour, warmed 40%
  toward `emissive_1`, up to 85% (`lamps` in the preset, 1 at night, 0
  otherwise). World positions come from depth, the inverse projection and the
  camera's world matrix, so lamps cost no draws, triangles or recompiles.
- Stars (preset `stars`): the Explore dome holds at most one star per cell of
  a direction grid about 1.2° across, 12% of cells *(tune)*, fewer near the
  horizon. Each lights the single buffer pixel over its point, in `foam_3` or
  `emissive_3`, and writes a star marker that the night filter leaves bright.
  Fireflies (preset `fireflies`) come out only at night.
- Weather (10.4, D118): `weather.ts` is a pure cycle, `weatherAt(seconds,
  seed)` → `{ overcast, rain }`, each 0–1 with rain never above overcast.
  Spells last 240 s and blend into the next over their last 45 s *(tune)*.
  The first spell of a visit is clear; later ones are clear about two thirds
  of the time, otherwise overcast or rain in equal shares. `IslandScene`
  draws a random seed when it mounts, advances the cycle by frame delta
  only once the visitor has landed (the home overview's sea must match the
  page's `--mw-ocean`, so it and the flight stay clear) and writes one mutable `Weather` object that the sun, sky, ocean and sprites
  read each frame; `registerWeather` hands it to the pipeline. Overcast is a
  post-pass grade before the night filter: unlit, non-star pixels lose half
  their saturation, flatten toward mid grey, tint toward `metal_3` and drop
  10%. It stays compiled in at 0, so weather never recompiles. The sun dims
  by up to 65% and the hemisphere light gains 35%, so shadows fade, and the
  stars thin out. Rain (`sampleRain`) is a run of the `Ambience` batch,
  `rainDrops` per quality tier (Low 0, Medium 240, High 320): each fall
  picks a world spot wrapped into a 24 m column around the player and drops
  9 m at 0.8 m per sprite frame. The batch rewrites when the rain changes by
  a sixteenth, and held rain still re-wraps when the player walks 2 m. Rain
  stops inside the cabin and above `peak.snowLine`. Ripples are stepped rings
  in the ocean shader on 1.5 m cells, compiled only with `OCEAN_FOAM` (not
  Low), and their clock holds with reduced motion. A game's own stage keeps
  clear weather. The lab holds one weather with `?weather=`.
- `Ambience` batches five smoke puffs, three butterflies and eight spray
  billboards per waterfall into one depth-tested, palette-sampled draw.
  The puffs rise from the model's `fx_chimney` anchor and share the roof's
  cutaway fade. The butterfly paths orbit cabin-local points in the layout.
  Spray uses the smoke shape in foam shades: six puffs rise from each
  fall's foot and drift downstream, and two slow mist veils hang over the
  lower fall. Three flame tongues stand on the campfire's `fx_campfire`
  anchor, cycling six stepped shapes in `emissive` shades with a `mustard_2`
  edge, and four thinner puffs rise above them. Flames write normal-light
  alpha 1, so the glow pass picks them up like window panes. The 10 fps
  clock holds its current frame with reduced motion, which also holds the
  flames. Window panes use the existing emissive pass, with bloom on medium
  and high.
- The lighthouse beam is sprite kind 4, the only one fixed in the world
  rather than billboarded: two opposite beams, each a flat and an upright
  15 × 3.6 m quad from the lamp glass outward, read the full instance
  matrix. A wedge on a 48 × 12 grid fades along its length through the
  dither in `emissive_3` and `emissive_2`. It turns in 15° steps every half
  second (a turn every 12 s) on the shared 10 fps clock, so it stays
  pixel-stable between steps and holds with reduced motion. It skips the
  Explore distance fade and is not flagged for glow; the lamp glass glows.
- Summit weather (7c.6b, D90): `ambientLife.summit` holds the wind, five
  cloud anchors around the upper horn (bearing from the peak's centre,
  distance, height, width) and how many flakes fall from each. Snow falls
  only from the clouds. `ambientPlaces` gives each cloud its flake columns,
  spread on a sunflower spiral over a disc under it. Each column has its
  ground point, its `drop` from the cloud base (`cloudBase`) and its
  `reach` out from the middle; columns that would start inside the horn are
  dropped. Kind 5 is a summit cloud, a flat-bottomed lobe
  shape on a 40 × 12 grid. The integer part of its value picks one of three
  shapes and the fraction is its opacity. It drifts 2 m either way along
  the wind, so its snow still falls from under it. It is drawn 10 m nearer
  along its view ray at the same screen size, so the horn's slopes don't
  cut through the sprite, and it doesn't fade with distance in Explore. A
  scrolling snow shaft (kind 14) under each cloud was tried and removed:
  up close its dashes became dithered blocks (owner). Kind 6 flakes fall from the base at
  0.6–0.9 m/s, slanting downwind. A flake leaves only if its `reach` is
  within the cloud's growth at the moment it sets off, so a shrinking cloud
  stops snowing from its edge first. A minimum screen size keeps flakes
  visible in the wide diorama. Everything steps on the shared clock and
  holds with reduced motion. This replaced the spindrift plume, which read
  as smoke (D89), and the 7b.6 snowfall over the whole snow mantle.
- Small life (7b.10): each source is an emitter, a run of slots with one
  kind and a `write(frame, index, matrix)` that returns the sprite's value,
  0 to hide it. Places come from `ambientPlaces(field, placements)` in
  `layout/world.ts`: `ambientLife` lists the gull flocks, the flock's line,
  offshore fish spots and firefly swarms; the plunge-pool fish, dragonflies
  (calm river stations), surf (`seaStacks`) and the raptor (the peak) come
  from the island data; butterflies and leaves take the first meadow
  flower patches and grove broadleaf trees from the rank-sorted scatter, so
  they are the same on every tier. The cottage smoke rises from the keeper
  house's `fx_chimney` anchor. New kinds: 7 gull and 8 dark bird (one
  shape, wing tips raised by the value, a gull's crook at the wrist), 9
  fish (tilt from the leap's phase), 10 firefly and 13 spark (glowing
  dots), 11 dragonfly (wing pose) and 12 leaf (the value turns it edge-on
  and picks the face). Fish splashes and surf reuse the spray puff. Birds
  fade over 70–130 m in Explore instead of the usual 25–55 m. The batch's bounds cover
  the whole island once small life is on. 181 sprites join the draw.

## Terrain & water (`world/terrain`, `world/water`)

- The look spike uses a hand-shaped triangle mesh with a level cabin
  clearing, a path through the grass and a tidal shelf below the rock faces.
  The static `oceanV1.ts` mesh shares the shore's contour. It paints depth
  and foam with atlas bands and broken ripple strokes.
- **Procedural, defined in code** (`islandDef.ts`): coastline shape (radial
  SDF with direction radii and seeded noise), sea cliffs off the beach
  (`coast.cliff`: a 4 m deep face whose top wanders 8 ± 3 m along the coast
  and settles to 8 m within 24 m inland, so the variation never reaches the
  interior), seeded **sea stacks** (`stacks`: clusters of shoals off the
  rocky coast whose tops stay at −0.3 m, below the drawn terrain, so the
  ocean rings them with foam and the land stays one piece), a 64 m northwest peak, a
  shallow southern beach, and **flatten zones** for the cabin plateau, west
  campsite, east headland and the reserved ski lift base. **Paths**
  (polylines with widths) link the beach to the cabin and branch to the
  sites, and a `lift` trail climbs from the campfire clearing to the lift
  base. Fully deterministic from a seed.
- **Peak** (`islandDef.peak`, D68): a ridged dome with a steeper `spire` on
  top, whose seven narrow spurs leave broad gullies. The dome's `profile`
  exponent keeps the foot gentle and makes the upper cone concave. A lower
  `shoulder` summit beside the horn breaks the cone's symmetry. The terrain
  takes the higher of horn and shoulder, so a saddle joins them and the
  summit keeps `height` (7b.3). Noise-masked `crags`
  terrace the slope between two heights into ledges and steep risers.
  `cragStrength` (exported for scatter) gives the band's local strength.
  `snowLine` is shared by the terrain shader and scatter. The lift base
  zone is applied before the campsite, so its wide blend eases the trail's
  climb without tilting the campsite core.
- `heightField.ts` (pure) bakes the definition into a grid with **2 units**
  spacing *(tune)*. The first grid has 161 × 161 samples spanning −160 to
  +160 m in X and Z. It exposes `heightAt(x, z)` (bilinear),
  `normalAt(x, z)` (unit vector) and `slopeAt(x, z)` (radians), with queries
  clamped to the grid edges. `surfaceHeightAt(x, z)` follows the rendered
  triangles for geometry or ground contacts that need the exact surface.
- The terrain mesh is flat-shaded, with WorldMaterial biome colouring by height
  and slope in stepped bands (sand → grass → forest floor → alpine grass →
  rock → snow). From 12 m up, only risers steeper than an up of 0.6 are
  cliff, and slopes between that and 0.84 are scree. Alpine grass starts
  12 m below the snow line, and bare rock is a 4 m fringe under the streaked
  snow line (7b.4). Forest floor covers everything from 15 m and, from 5 m,
  the scatter's groves, from a per-vertex `terrainGrove` attribute holding
  `groveAt`, with a ragged edge in 2 × 2-texel blocks (7b.9).
  Slope comes from a `terrainUp` vertex attribute on the terrain and path
  meshes: the up component of smooth normals from central differences
  (`smoothTerrainUp`, pure), interpolated on the rendered triangles and
  ragged by the same world-space variation as the height bands. Ground edges
  follow the landform instead of the 2 m triangles, and lighting and cliff
  tile projection keep the flat face normal (7b.1).
  The snow line comes from `peak.snowLine` (30 m). Noise sampled on a circle
  around the summit streaks it by ±5 m without a seam. A `terrainRidge`
  vertex attribute (`terrainRidges`, pure: each sample's height above the
  mean of its neighbours 4 m away) keeps ridge crests bare up to 20 m above
  the line, against a bar that rises with height, so snow lies in the
  gullies and on the ledges while the ribs stay rock. Steep faces stay bare
  until 7 m above the line. The edge is a 2 × 2 Bayer dither on 2 × 2-texel
  world blocks over 2.5 m, which fades to a plain threshold where the tile
  footprint drops below a pixel. Flat shelves within 9 m below the line
  hold noise patches with the same dither. The snow tile's shade is pulled
  toward lilac `snow_1`. The outdoor merged props use their own material
  (`dustLine`): shingle faces above the snow line turn to snow (7b.5, D75).
  Cliff tiles are projected along each steep face, with rows running downhill.
  At grazing angles and in the overview, tile averages keep detail below
  screen resolution from aliasing. The mesh omits triangles fully below
  −0.15 m, under the lowest ocean swell. Paths share the terrain material in a
  separate draw. Their rounded strips are clipped together on a 0.5 m
  subdivision of the terrain triangles and lifted 0.012 m above the face.
  World-space noise (`pathRag`, ±0.22 m over about 2.6 m) wanders the clip
  distance, so the edges are ragged while the walkable width and colliders
  keep the trail's own width. Each path vertex carries its inset from the
  edge in `uv.y`: the shader paints a darker rim tile (`path_dirt_rim`,
  `path_sand_rim`) within about 0.42 m of the edge, ragged per 2 × 2-texel
  block, and discards blocks in the outer 0.2 m so the edge frays into the
  grass. The fray fades out with the tile footprint at distance (7b.7).
- **Scatter** (`scatter.ts`, pure + seeded): jittered cells and local noise
  put palms along the south beach, broadleaf trees in the lower hills, pines
  on the upper slopes up to 2 m above the snow line (a second offset grid
  thickens them, and within 10 m of the snow they are smaller and hold
  steeper ledges), and rock clusters around the shoreline and exposed
  slopes. Crags are boulder placements scaled 2–3.4× with an extra vertical
  `stretch`, set where the cliff bands are strong and through the snow,
  but never on the horn itself. Bushes and grass fill the understory.
  **Groves** (7b.9): `groveAt` is two octaves of 28 m noise. Above
  `groves.grove` the tree layer's chance rises by 1.3×, a 5.4 m infill grid
  adds broadleaf trees (pines above 16.5 m), and bushes and large ferns
  fill the understory. Below `groves.clearing` trees thin to 0.12× and the
  meadows keep sparse tufts and clumped `meadow_flowers` patches from their
  own 10 m noise. A 5.2 m grid lines the back of the beach with palms and
  red and gold flowering bushes. Trees from every layer keep their trunks
  at least half their two canopy radii apart. That check runs before the
  supplied colliders, so a collider never lets a different tree in. The
  grove infill ranks from 0.4, so Low keeps none of it. From
  12 m to the snow line a 2.6 m scree grid strews small rocks over the
  broken slopes, and a 4.2 m alpine grid adds boulders, squat dwarf pines
  (`tree_pine` with a `stretch` below 1) and tufts. Within 5 m of the snow
  line, boulders dominate and each gets a drift: a squat `rock_round`
  against its uphill side, above every rock's dusting line, so it reads as
  snow. The model footprints clear
  trails, flatten zone cores and supplied colliders. Each base samples the
  rendered height field. Low keeps placements ranked below 0.4 and Medium
  and High keep all of them, so the tiers share their transforms.
  Explore packs instances into each draw up to the fog plane, retaining any
  instance whose sway-padded bounds still touch the visible side of the plane.
- **Wind**: `InstancedMesh` batches share the palette material and a
  single wind clock. Gentle world-space gusts shear the foliage above its
  base in the colour and shadow shaders. Reduced motion holds the current
  phase. Trees cast shadows and use 88 m spatial batches to help the shadow
  frustum cull distant stands. The batch grid is offset to (−4, 32) so the
  peak's stands don't split across four corner cells.
- **Snow dusting**: the scatter material receives `peak.snowLine`. Within
  about 11 m of it, upward faces of the `pine` tile switch to `pine_snow`
  and flat rock tops (up above 0.85) to `snow_ground`. Each instance hashes its own threshold
  from its root position, so the dusted line is ragged. This needs no
  model variant and no extra draw (D68).
- **Ocean**: one large plane centred at sea level with an atlas shader that
  writes colour and outline normals to the existing scene pass. A 161 × 161
  RG float texture packs terrain heights and central-difference slopes. The
  shader interpolates on the same triangles as the terrain to find water depth
  and estimate distance to shore. Low draws four depth bands. Medium adds
  shoreline foam, a broken outer breaker and quantised glints using scrolling
  noise on a two-texel world grid. High also displaces the mesh by up to 0.12 m.
  Deep water and the dome below the horizon sample the same angular blend
  from distant blue to peach. Fully hazed water hands off to the dome at the
  far plane. Reduced motion runs the water animation at one fifth speed.
- **Surf break** (`surfBreak.ts`, pure, 9.1, D112): `islandDef.surf` places
  a chevron sandbar off the beach. Its tip is the peak, and each side's
  slope sets how fast the break peels that way. The height field bakes the
  bar into the seabed (`barHeight`). Sets come from a seeded schedule that
  is a function of time alone (`surfWaves`): 3–5 waves every 40–60 s, with
  small lull waves between them. Crests travel toward −Z at `speed`. A
  column of a set wave breaks once its crest crosses the bar line. Any wave
  breaks where the water is shallower than 1.25× its height, so small waves
  cross the bar and break on the sand, and the channel at the river mouth
  stays unbroken until the shallows. `crestAt` and `surfaceAt` give the
  lift, foam, face steepness, crest and flow at any point. Unbroken waves
  steepen toward the bar and most beside the breaking section, and broken
  ones become low bores trailing foam. Lift never exceeds a share of the
  local depth. `createSurfBreak` answers gameplay queries (height, slope,
  flow, whitewater), and `surfRoar` drives the sea's sound through
  `state/seaAudio`.
- **Surf patch** (`surfPatch.ts`, pure): the ocean mesh starts with a grid
  over the break's area, at 1.5 × 0.75 m on Medium and High and
  2.25 × 1.25 m on Low. The coarse plane follows, minus the cells inside the
  patch's inset edges, so the two overlap by 1 m. The patch stays flat
  there, so the seam never cracks, even under High's swell. Each frame
  `fillSurf` writes lift, foam, face and crest into a dynamic `surf`
  attribute, only for the patch's range. The vertex shader adds the lift. The
  fragment shader reads depth below the resting sea, darkens the lower
  face, turns the upper face `water_3`, and steps the whitewater on the
  two-texel grid. Inside the patch the sets replace Medium's static outer
  breaker. The break runs on every tier, with the ocean clock and its
  reduced-motion rule. In development `?surf=<seconds>` starts the clock at a
  chosen moment for screenshots.
- **Rivers** (`river.ts`, pure): a polyline per river in `islandDef.rivers`,
  each point with a water surface, bed width and depth. Queries use the
  nearest centreline point and interpolate along it. Reaches steeper than 1
  m per metre are waterfalls. The bake cuts a level bed, then banks that rise
  `freeboard` above the water across a level `crest` at least one grid cell
  wide, then blends back to the natural terrain. Below 2 m the banks only
  partly fill, and below sea level the river only cuts, so the mouth leaves
  no bar. Scatter bases stay outside the bank tops.
- **River banks** (`riverBanks.ts`, pure + seeded): stations every 2.4 m
  plant `reed_clump` where each bank rises out of the local surface, ferns
  (grass tufts and bushes) on the crests and small boulders in the
  shallows. Boulders flank each plunge pool a few metres below its fall,
  seated on the lowest ground under their base. Falls, banks below 0.8 m and
  the trails stay bare. The placements join the scatter batches, so only the
  reed model adds a draw, and boulders keep rank 0 so their colliders match
  on every tier.
- **Trail verges** (`pathEdges.ts`, pure + seeded): stations every 1.5 m
  along each side of every trail plant grass tufts leaning over the ragged
  edge, small `rock_round` pebbles whose colliders sit just off the walkable
  width, and `meadow_flowers` a step further out. Snow, steep ground, the
  beach sand, the river banks (with the bridge ends), other trails and the
  sites' colliders stay bare. The placements join the scatter batches, so
  only the flowers add a draw (D76). Pebbles keep rank 0.
- **River water** (`riverMesh.ts`, `River.tsx`): grid vertices raised to the
  river surface, triangulated on the terrain's own diagonal. A triangle is
  kept when a corner inside the bank tops is under water, so every outer
  edge lies on a bank crest that hides it, and the sea covers anything at or
  below sea level. Each vertex carries downstream velocity and plunge churn.
  The shader reads depth from the ocean's height texture for three bands.
  Faces steeper than about 63° draw vertical waterfall streaks. Medium and
  high add ripples that drift downstream, a broken foam line at the banks
  and white water below each fall and over the last metre above sea level
  at the mouth. The clock follows the ocean's reduced-motion rule on every
  tier.
- **Walking in water**: ground samples carry an optional `water` height from
  the river. The player wades while the ground is within 0.4 m of the higher
  of that height and sea level. The shallow edges are walkable, and the
  deep channel continues under the forest bridge. Explore clearance treats
  the river like the sea.

## Asset pipeline (`art/`, `scripts/`)

```
npm run gen   (= palette + assets --all; runs on predev and prebuild)
   │
   ├─ build-palette: art/palette → public/assets/gen/atlas.png + atlas.json
   │
   └─ build-assets: for each entry in art/models/manifest.ts
        import art/models/<module>.ts → build(params) → ModelNode tree (art/lib/mw)
        ▼
      mw → @gltf-transform Document (one material "world", uv + uv1, node names)
        ▼
      validate (scripts/validateGlb.ts)  ──fail──► error, build stops
        ▼
      dedup → weld → quantize → meshopt  (UV values preserved)
        ▼
      decode + validate the final GLB, then read it with world/assets/glb.ts
        ▼
      public/assets/gen/models/<name>.glb
```

- `art/models/manifest.ts` is typed: `{ name, module, category, params }[]`.
  Variants share one module with different params (e.g. `tree_pine_a` and
  `tree_pine_b`). `npm run assets -- <name>` rebuilds one model for fast
  iteration. Both the single-model and full builds refresh the atlas first.
- Generators are deterministic (seeded `rng`, stable node order), so the
  same source gives byte-identical GLBs. If a full `gen` gets slow, skip
  models whose source hash hasn't changed (cache in `art/build/`).
- `art/` is part of the TypeScript project (`tsconfig` include), so
  generators are type-checked and linted like the app.
- **Validation** (runs on every model in every `gen`):
  exactly one material named `world`; every mesh has `TEXCOORD_0` and
  `TEXCOORD_1`; every `uv1` is a whole-number cell in `atlas.json`; no
  embedded textures; triangle count within the category budget; bounding box
  within category limits; unique snake_case node names parse (below); anchors
  carry no mesh; joints are limited to the character category. Bounds use the
  transformed visual geometry in the default scene, with a 0.001-unit tolerance
  for dimensions and ground origin (`min.y = 0`, except `category: "decal"`).
- The world reads GLBs with its own reader (`world/assets/glb.ts`, D71), not
  three's GLTFLoader. It supports exactly what this pipeline writes: one
  scene, nodes with TRS and extras, one triangle primitive per mesh,
  quantised attributes and meshopt buffers without filters. `gen` runs it on
  every model, so a pipeline change it can't read fails there. Quantisation adjusts mesh
  transforms to decode positions, so a mesh node with children puts the
  geometry in a named leaf, preserving the authored child transforms.
- **Node names → runtime meaning** (`world/assets/nodeNames.ts`, pure). The
  GLB reader keeps names verbatim, and validation requires unique snake_case
  names, so use `prefix_name`.
  A trailing 3-digit suffix (`001` or `_001`) is ignored when interpreting a
  special name. Helpers add suffixes to repeated collider or cutaway names.

| Prefix | Meaning at runtime |
|---|---|
| `ix_<id>` | Interactable anchor (Empty). Location config maps `<id>` → section id or action. Optional `extras.radius`. |
| `pick_<id>` | Outdoor pickup group (Empty). The merged mesh records its descendant vertex ranges. Its collider is omitted while the item is carried. |
| `col_box`, `col_circle` | Collider (Empty). Box: half-extents = scale x/z. Circle: radius = scale x. Rotation around Y respected. |
| `cut_<group>` | Cutaway part, faded when the player is inside the matching zone. `cut_roof` (and anything above the interior) always fades. Walls are named by their **outward side in model space**: `cut_wall_px`, `cut_wall_nx`, `cut_wall_pz`, `cut_wall_nz`. A wall fades when its outward direction (after the location's `rotationY`) faces the current camera view, so the two walls nearest the camera are always the ones removed. Each wall's bottom course sits in an uncut `wall_base_<side>` group and stays visible (D52). |
| `zone_<id>` | Trigger volume (Empty, cube display, scale = half-extents), e.g. `zone_interior`. |
| `j_<joint>` | Character joint (Empty). See MODEL_BRIEF.md → Character. |
| `fx_<id>` | Anchor for VFX sprites or lights (`fx_chimney`, `fx_lamp`). |
| `spawn_<id>` | Player placement and facing: door spawns, and on seats `spawn_seat` (feet below the seated hips, facing the seat's front) with `spawn_seat_stand` (where the player stands before sitting and after leaving). |
| anything else | Visual geometry (merged when static) |

## World layout & locations (`world/layout`, `world/locations`)

- `layout/world.ts` places the cabin on its level plateau, the beach gear
  beside the trail spawn and the bridge across the forest trail crossing
  from `islandDef.ts`. A short trail extension leads to the porch steps.
  The rain barrel is a porch decoration with a circular collider and
  joins the cabin's merged draw.
  The campsite lists its props (van, tent, campfire, log seats, crates and
  flowers) by position and yaw on the campsite flat. A wide `campfire` path
  treads a dirt clearing around the fire where the forest trail ends, and
  landmark trees, bushes and tufts frame the flat that scatter leaves
  empty.
- The headland raises a 17 m knoll 5 m above the end of the headland trail
  (D67). Stone steps climb from the trail to its top. A `lighthouse` path
  runs from the steps to the lighthouse door, and a `keeper` branch leads
  to the cottage. The layout places the lighthouse near the sea cliff with
  its door turned to the path, the cottage facing the path and flowers on
  the top. Rail fence segments follow the seaward rim at one 3 m chord each,
  derived from the knoll's flatten zone. `locations/site.ts` places both the
  campsite and the headland props, and `locations/headland.ts` the lamp
  anchor. The steps are the headland trail's flight (below).
- **Trail structures** are data on each trail in `islandDef.ts` (7b.8,
  D77). `steps` declares a flight from a foot toward a head, `fenceDrop`
  fences the trail's drops, and top-level `signposts` stand at junctions.
  `locations/trails.ts` places all three, and they join the outdoor merged
  draw.
- `trailSteps.ts` derives each flight from the baked terrain: it splits
  the climb to the head's ground height into risers of at most 0.18 m.
  Each tread starts where the ground across the flight's width has risen one
  riser, and its block reaches 0.3 m into the lowest ground beneath it. Treads
  are at least 0.22 m deep, so a flight runs up the fall line where the
  slope is under about 39°. The manifest generates one `steps_<trail>_<n>`
  model per flight from the same profile, `withTrailSteps` stands the player
  on the treads, and scatter keeps clear of a box over each flight.
- `trailFences.ts` walks both sides of each trail with `fenceDrop` every
  0.25 m. Where the ground 2.5 m beyond the fence line, 0.52 m outside the
  walkable edge, lies at least `fenceDrop` below it, the station joins a
  run. Runs break at other trails, rivers and flights, runs under 3 m are
  dropped, and posts stand about 2.4 m apart on the ground. Each fenced
  trail is one `fence_<trail>` model, so its name is known before the
  terrain is baked. `fenceFrame` gives the generator and the placement the
  same origin, at the lowest post's foot sunk 0.15 m.
- `signposts.ts` aims one board per named trail along it, toward a point 6
  m from the trail's end nearest the post, and sizes it to its label: the
  pixel font's widths and the board's geometry live here so the generator
  and the keep-clears agree (D106). Each signpost is its own model with its
  index as the only param; the generator reads its boards from the same
  layout. Its collider is the post. Scatter and verge plants keep 1.1 m
  clear of the post and 0.7 m clear along each board.
- The `liftBase` flatten zone on the peak's south-west flank holds the ski
  lift's base station. The `lift` trail reaches it from the campfire
  clearing by one switchback across the scarp below the flat, at grades of
  15° and 20°, with a rope fence on the upper leg's drop, then a flight of
  eight steps straight up the scarp's top. The flight turns 6° east of south
  to follow the fall line. A small `liftTop` shelf at 39 m below the summit
  holds the top station.
- `skiLift.ts` derives the lift from the baked terrain (D69). The line runs
  from the `liftBase` centre to the `liftTop` centre. Pylons stand at fixed
  fractions along it on their lowest ground. They are raised until every
  chair clears the ground by `clearance` away from the stations, then rounded
  up to half a metre. Each span sags by the same fraction of its length, and
  eleven chairs are spaced evenly by length around one closed loop. The
  straight runs follow the sagging cable segments. A semicircle at each
  bullwheel turns the chairs to face the return line. The manifest reads the
  same layout to generate one pylon variant per computed height.
  `skiLiftSite.ts` places the stations, pylons and scaled cable pieces into
  the outdoor merge, adds station and pylon colliders, and gives scatter a
  keep-clear box along the line. It updates the repeated chair vertices at
  the end of the same mesh (D110). Reduced motion holds their current pose.
  The base station's `ix_ski_lift` anchor opens the Phase 8 game.
- `IslandScene` loads the locations and reads their authored GLB colliders.
  The bridge, the campsite and the headland share the static beach gear draw in the colour
  pass and, when any placed model intersects the sun's shadow frustum, in
  the shadow pass (D65). The van, tent, lighthouse and cottage bound the
  Explore camera.
  Solid scatter footprints follow the visible quality tier. The cabin deck
  and stairs share ground sampling with the
  lab diorama. Explore uses the cabin's doorway-aware camera bounds and
  fades the scatter instances that cross the camera arm.
- The bridge model and walkable deck use the same height profile. Two GLB
  footprints block the rails, and Explore tests the deck, stringers,
  railings and abutments while leaving the space below the crown open (D63).
- `layout/cabinInterior.ts` places the furniture relative to the cabin
  model origin and identifies wall-mounted objects. The playable location
  uses the transformed `zone_interior` to frame the camera and enable the
  cutaway as the player walks through the open doorway. It reads both door spawns from
  the GLB for repeatable starts. Furniture uses its authored colliders and
  mounted items fade with their walls. Scatter fades along the wider room
  sightline so trees clear the rear views. The art preview shares the
  layout, room centre and wall selection.
- Cabin interaction mappings, local menu arrival positions and optional
  camera views live in `layout/world.ts`. Travel resolves those points
  against the same floor sampler and `ix_*` anchors used during play.
- **A new location = a model + a layout entry (+ a small component only if
  it has unique behaviour).** No engine changes.

## Fauna (`world/fauna`)

`layout/world.ts` declares the poses, motion and zones for each species.
Each animal has its own zone, a disc over the rendered terrain or at a fixed
height for swimmers. The zones are separated so animals can rest, wander
and flee without clustering. The motion supplies speed, optional flee
radius and speed, a heading offset and an optional arc.
`stops` places resting points on navigable ground, ledges or an offshore
circuit. `refuge` gives a startled animal a spot to run to if the route
leads away from the player (D79). `behaviour.ts` advances seeded animals on
the ambient 10 fps clock. Each rests and wanders within its zone, or runs
from the player and returns when its home is clear. Dolphins travel around
their circuits without an alert radius. A pose name may repeat in the list
to hold that pose for several sprite frames: the sea turtle strokes about
once a second, and the ray beats its wings at half the frame rate (10.6).

`seaTraffic` (7d.4) uses the same shape for life the overview should catch:
a sailboat on an out-and-back route in the south-east sea, which faces the
overview camera, and a whale off the east coast. Its zones sit apart from
the animals' ranges, so the land and dolphin separation rules don't apply.
An arc with `phased` shows its moving poses in turn over each rise instead
of cycling them every frame. The whale's 4 s arc rises, spouts at the top
and dives flukes-up, and it rests out of sight at each stop.

More sea life (10.6) joins `faunaPopulations`. A sea turtle cruises the bay
east of the beach at a fixed height that leaves its shell, head and flipper
tops above the water. An eagle ray rests out of sight off the western beach
and leaps once on each leg between its stops. The sea is opaque, so a
swimmer shows only where it breaks the surface. Both stay out of the surf
break, whose waves would wash over a swimmer held at a fixed height, and
every swimmer's route keeps a metre clear of the seabed.

`Fauna.tsx` combines the pose geometries in one `BatchedMesh` that uses the
shared WorldMaterial (D78). It sets instance matrices and selects the
geometry for each pose on the frame clock. Reduced motion freezes that
clock. Low renders the first zone for each land species and the first two
dolphin zones, one circuit on each coast, plus the boat, the whale, the
turtle and the ray.

## Player (`world/player`)

- **Input** (`engine/input.ts`) reads keyboard and touch into
  `{ move: { x, z }, run, interact, cancel }`. It adds keyboard and
  joystick axes, caps the combined vector at unit length, and maps it to
  world X/Z using the camera's horizontal heading. Interact (Enter, Space
  or touch) and Esc are consumed on read. A short click or tap on the
  canvas selects an object. Drags and multi-touch gestures control the camera.
- **Controller** (`controller.ts`, pure): acceleration and friction, walk ~3.5
  u/s and run ~6.5 u/s *(tune)*, turn smoothing and ground sampling for Y.
  Blocks slopes steeper than 50°, water deeper than 0.4 m, and upward steps
  over 0.2 m *(tune)*. The lab samples its mesh triangles, deck and stair
  tops. Click-to-walk uses the same controller and footprint as manual movement.
- **Collision** (`collision/`, pure): circle player (r ≈ 0.35) vs circles and
  oriented boxes on the XZ plane, resolved by penetration push-out with
  sliding, against a spatial hash of static colliders. Each movement substep
  is at most half the player's radius. `modelColliders.ts` reads collider
  transforms from placed GLBs.
- **Character** (`character.ts`): takes the decoded `character.glb` scene,
  builds a bone hierarchy from `j_*` nodes and merges the rigid parts into
  one `SkinnedMesh` with both atlas UV sets. Each vertex is weighted 1.0 to
  its nearest parent joint. The `face_*` meshes bind to the head joint. On
  expression changes the runtime replaces the face indices at the end of the
  body index buffer and sets the draw range to cover the active face (D94).
  The character takes one draw per pass.
- **Poses** (`poses/*.ts`): looping keyframes are indexed by frame and carry
  local Euler angles in degrees and an optional vertical root offset.
  `poseSampler.ts` interpolates the authored keys and holds each sample for
  a **12 fps** step. `once` clips (interact, sit) hold their last key, and
  standing up plays sit backwards. The player selects idle, walk or run from
  its resolved speed. A clip change blends from the displayed pose over two
  frames. Reduced motion holds idle and typing, turns the player instantly
  and cuts between clips.
  The snowboard outfit uses the same joint names, hierarchy and rest
  transforms. Its pose targets give the rider's joint angles and root
  height, plus a shared tilt and height for the rider and board. The board
  is a sibling of the skinned mesh so it follows the assembly while the
  root lift bends the rider's legs over fixed bindings.
- **Actions** (`action.ts`, pure): a scripted pose that replaces the
  controller and reports when the panel should open. `interact` turns toward
  the anchor over two frames and opens on the touch (frame 5). `sit` crouches
  in place, hops onto the seat while turning, then becomes a `type` loop that
  opens after three frames. Moving or Esc stands up to the stand point; a
  reach can be left only after its panel opened. Reduced motion lands each
  action on its final frame. The sit pose assumes the cabin chair's 0.78 m
  seat (D54).

## Interaction (`world/interaction`)

- Location models declare `ix_*` anchors with authored reach radii. The
  layout binds an anchor id to a panel or to a game and its prompt label.
  The notebook on the coffee table opens About (D91). The ski lift's base
  anchor shows “Ride the lift” and plays the reach pose, which starts the
  game (8.3). The photo frames and world map are decoration (D88).
- Distance is measured on the ground plane. Focus favours
  reachable objects in front of the player, then falls back to the closest
  reachable object. Tab cycles while playing, and Shift+Tab uses native
  browser focus navigation. The HTML prompt follows the selected object
  above the scene. The touch Interact button appears in range on home.
- Enter, Space or the Interact button activates the focused anchor. Clicking
  or tapping a model picks its triangles in the merged cabin or outdoor mesh.
  If a model has several bindings, the nearest anchor to the hit wins. Cut
  walls are skipped when sufficiently faded. The player walks straight when
  clear and routes around solid footprints otherwise. Outdoor picking is
  local to the player, with an approach search bounded to 12 m from the
  anchor and checked against the controller's terrain rules. Manual movement
  or Esc cancels the walk.
- Opening plays an action first (D54). Interactables listed in the
  layout's `seats` walk to the seat's stand point, sit and type; the others
  reach toward their anchor. The section opens at the action's moment.
  Asking again while seated reopens it without standing. Picking another
  object while seated stands up first, then walks there.
- `uiStore.open(target)` opens the shared panel. Manual player and camera input
  stop, and the canvas holds its last frame once any menu travel settles.
  Ambient and seated typing animation resume when the panel closes.
- Easter eggs (10.8, D119) are a third kind of binding: a label, an optional
  note id and an optional effect. They play the reach pose like the others.
  The note's text lives in `content/easterEggs.ts`, and `ui/EggNote` shows it
  as an HTML card while the player stays within the anchor's radius plus
  2 m. Esc or its close button closes it. `interaction/eggs.ts` keeps the
  effects' state outside React: the lighthouse signal's start time, read by
  the ambient batch to blink the beam in Morse (not with reduced motion),
  and the sandcastle's knock time. The scene knocks the castle as the player
  steps within 0.55 m of it and shows its stage through `pick_castle`,
  `pick_castle_half` and `pick_castle_ruin`. While it rebuilds, “Knock it
  over” shows a note instead. No egg holds portfolio content.

## Mini-games (`games/`, after v1)

`games/core` runs the session `intro → countdown → playing → result`. The
three-second countdown advances with elapsed time from the host. A pause
holds either the countdown or the run and resumes the same state. Retry
clears the score and starts the countdown again. A trick increments the
combo before awarding points, capped at a 5× multiplier. Ordinary points
keep their face value, and a combo break preserves points already earned.
Each game has its own versioned localStorage record. The store reads the
latest best before finishing a run and keeps a per-visit best if storage
is unavailable. A free ride (surfing, D111) opens straight into `playing`
and has no finish or result. Its `endWave` event banks the current score
as one wave, keeps the session's best wave and starts the next wave from
zero. Each banked wave competes for the stored record like a finished run.

`ui/GameOverlay` uses the 7d.6 dialog styling for its intro, pause and
result cards. The cards move focus into the game and return it to the
opener on exit. The portfolio menu stays available during each phase, and
the result updates a persistent live region. Space jumps, X triggers a
trick, A/D or the horizontal arrows steer, and S or Down brakes. Touch
buttons send the same actions. The game loop can read held actions and
consume buffered presses independently of React.

The host starts when a world interactable names a game (`ix_ski_lift` or
`ix_surfboard`) and calls `worldStore.startGame(id)`.
Only then does `IslandScene` import `games/GameScene` and the page import
`ui/GameOverlay` through `LazyGameOverlay`, so nothing from `src/games`
downloads before a game starts (the budget script fails the build if game
code reaches the page's or the world's scripts).

- **One canvas, one pipeline.** For snowboarding, `GameScene` builds a `Scene`
  and perspective camera and mounts the course in them as an invisible
  child of the island's scene. Once the game's assets have loaded it shows
  that stage (`engine/stage.ts`). `PixelPipeline` then draws the stage's
  scene and camera instead of R3F's, in the same buffers and passes, and
  treats the swap as a view change, so the 4×4 dither dissolve covers it
  both ways. Reduced motion cuts.
- **The island pauses for a staged game.** Island components use `useSceneFrame`,
  which holds their callbacks while another stage is shown. Content inside
  the stage's `StageScope` runs only while its stage is shown and sees the
  stage's scene and camera, so the game reuses `Sky` and `Sun` unchanged.
  Island input, menu travel and the island's controls, prompt, marker and
  hint wait during a game. On exit from a staged game the player stands where the reach
  started, under the same camera, and focus returns to the control that
  started the game.
- **The session follows the host.** The host opens the session when the game's assets are ready, ticks the
  countdown with frame time and pauses a countdown or run when a panel,
  Settings or a hidden tab covers it. The overlay then offers Resume.
  Leaving the session ends the game and swaps back. Unmounting the host
  (Lite mode, context loss) leaves the session.
- **World code reaches games through `gameKit`** (D107). Each game is a
  lazy chunk of its own. Snowboarding receives the kit, its stage camera,
  the quality tier and reduced motion. Surfing receives the kit and the island's
  material, water and collision queries, and rack placement.
- **Surfing on the island (9.3, D114).** Interact at the beach, then hold
  W or Up to walk and paddle. Shift, or the touch Run toggle shown on foot,
  runs at 4.4 m/s with the board on the sand. Water slows a runner like a
  walker. A/D or the horizontal arrows turn, and the
  touch buttons send the same actions. The surf chunk replaces the explorer
  with the surf outfit, and the Explore camera follows the board's heading.
  The ocean advances one shared clock, with reduced motion at one fifth speed.
  The pure paddle physics uses the break's flow and the rendered wave height.
  Sand, wading and paddling use still-water depths with separate thresholds for
  entering and leaving the water. Strokes alternate with glide, and steering
  turns faster at rest. The free ride starts without a countdown. Back to the
  beach or walking the board back to the rack after getting wet returns the
  board and restores the player's camera mode in one cut. The beach's Map pin
  points out where to pick up the board.
- **Paddle-out (9.4).** The surfer starts facing the lineup. Each moving
  whitewater front carries a hit based on the wave's height and age in the
  break model. Each front can hit once, even if it catches the surfer again.
  Smaller fronts push the surfer back, and strong fronts can
  wash them off the board. Hold C or Duck-dive as the front approaches.
  The surfer can pass under a front that arrives 0.35–1.2 s after starting
  the dive and keeps most of their speed. A dive that starts too early
  runs out of breath, while a late dive takes the hit and recovers. The
  longer route through the river-mouth channel has fewer breaking fronts.
  The surfer slows to a sit on reaching the lineup. Releasing Paddle and
  pressing it again resumes paddling.
- **Lineup and take-off (9.5).** Sitting allows steering and a little
  shoreward drift. The lineup's center moved 3 m seaward to leave enough
  runway before breaking. The sea exposes set crests, their break state
  and the face slope at the board using the same clock and model as the
  ocean. Facing shore, paddle as the set approaches and tap Space or
  Pop up when the board gains speed on a steep, unbroken face. An early
  press misses. Too little speed on the face buries the nose, and a late
  press goes over the falls. Once caught, the surfer pops to their feet.
  Explore raises the camera during the take-off to keep the board visible.
  Tuning (owner feedback, 2026-12-15): the Paddle cue shows 5 m out (about
  2 s of warning) and only while the wave can still be caught. A paddler
  can't outrun a set: until the crest is within the window it closes on the
  board at 0.2 of its speed or more. The face lifts a board from 0.5 m/s,
  the window runs 0.45–2.8 m behind the crest on a face that is steep enough,
  and the Pop up cue outranks an earlier miss. A scripted surfer anywhere
  in the lineup, up to 17° off the shoreward heading and up to 0.6 s late
  to paddle, catches 97–100% of set waves (23% before).
- **Riding the face (9.6).** The board rides the same crest it caught. The
  crest supplies the moving lip, the width of the face and the slope under
  the board. The surfer drops and turns along the face, taking the side
  chosen with Left or Right or the side of the peak where they took off.
  Holding W, Up or Pump climbs the face. Letting go drops the board and
  trades height for speed. Changing sides makes a slower turn back toward
  the breaking section. Both the ride and the wave follow the slower clock
  with reduced motion. A broken section washes the surfer off the board.
  At the flat shoulder or in the shallows they lie down to paddle again.
  Cutbacks rebound (owner feedback, 2026-12-15): a board that meets the
  curl's foam while heading into the section bounces off it, keeping 90%
  of its speed and 85% of its speed across the face, mirrored. The
  rebound lasts 1.2 s: the whitewater pushes the board at 6 m/s², and it
  may run along the curl's leading edge (clean water 0.5 m further along),
  but no more than 0.5 s deeper in the foam. For its first 0.5 s it
  carries the board away from the section whatever the steer. A board the
  section overruns from behind, outside a rebound, still goes down at once,
  so coasting is still caught. The direction change scores as a turn after
  the cutback. Over 16 scripted rides, riders who cut back every 1.5–3 s
  and then ride away score 350–690 a wave with few wipeouts, against 233
  for riding one way, and pumping still scores more. Cutting straight back
  into the section every second still wipes out. Every cutback used to
  end in the whitewater.
  Paddling's pull on an approaching wave lasts 0.5 s after the last stroke,
  so a touch player can move a thumb from Paddle to Pop up. Lifting off
  Paddle 0.25 s before the pop-up caught 2% of set waves before, 99% now.
- **Wave scoring (9.7).** `games/surf/scoring.ts` scores each ride from the
  board's movement. Distance, speed above 4 m/s and time beside the
  breaking section (the crest's `pocket`) add points as the board moves.
  These points are sent with the next turn or when the wave ends, so the
  store updates only a few times per wave. A top turn after a bottom turn, a
  turn away from the breaking section and a cutback back toward it are
  tricks, so the core's combo multiplies them. Three wave seconds without
  a turn breaks the combo. Scoring uses wave time, so reduced motion
  scores a ride the same. Ending in a wipeout keeps the points already
  earned. The ride's end banks the wave. The HUD shows the session's best
  wave and the stored record, a card shows the wave's score for 3.5 s, and
  a live region announces it.
- **Surf polish (9.8).** `games/core/spray.ts` is the snowboard's 8.8 puff
  batch, generalised: three swatches, a capacity, `tick` on the 12 fps
  clock, `emit` and `draw`, which rewrites the buffers only when something
  changed. The pure `games/surf/effects.ts` turns a surfer step into puffs.
  The rail sprays outside a carve and off a top turn on each step. A dive
  start, a pass under whitewater, a hit and a wipeout each burst once, and a
  wipeout churns until the surfer comes up. Reduced motion clears them.
  `rideAudio.surf` carries how close broken set waves, the pocket or a
  wipeout are. With Sound on, the sound engine makes the sea louder and
  brighter by that much and gives the rail a lower hiss than the snowboard
  edge. Games now duck the sound under Settings as well as under panels.
  The first surf session shows a tip under the HUD until it is dismissed or
  a wave is caught. The wave card sits in the same column under the HUD,
  so it never covers the HUD when the HUD wraps.
- **Snowboard course (8.5).** `games/snowboard/course.ts` generates a
  repeatable run from a 32-bit seed. Distance increases along −Z, with a
  smooth winding center and raised snow banks on both sides. Seven to ten
  64 m sections target 9 m/s. `sampleCourse` returns world coordinates for
  any distance and lateral offset, including the start and finish at zero
  offset. Features are ordered downhill. Their ground footprints fit in
  staggered rows to keep a 1.25 m radius clear along the center line.
- **Snowboard riding (8.6).** The lift samples a new seed on entry and Retry
  uses the same course. The chase camera and articulated rider reuse the
  island's pixel pipeline. The scene keeps one 32 m chunk behind the rider,
  the current chunk and three to five ahead, according to quality. Each chunk
  has one snow mesh with the island terrain shader and one merged prop mesh
  where there are props. The physics advances in steps of at most 1/120 s,
  sharing the kicker top profile with the asset generator. A crash holds the
  rider for 1.15 s and returns them to the clear line at the same distance.
  The finish plane triggers the existing result and retry flow.
- **Snowboard scoring (8.7, 8.7a).** Hold Trick in the air for a grab or tap
  for a short grab. Press it while steering for a spin in that direction.
  A grab earns points by the time spent grabbing. A spin needs a full 360°
  and adds a hang-time bonus. The physics checks the held action when the
  board touches down. Holding it causes a crash, which drops the pending
  trick and clears the multiplier. Each clean trick landing banks its points
  and advances the combo. The chase camera centers on the fall during
  recovery. Crossing the painted lane on the inside of a gate earns 40
  points. Each gold pickup earns 25 once per run and reappears on Retry.
  The result shows the score, active riding time and the saved best score.
  Time includes recovery and excludes paused time and the countdown.
- **Snowboard polish (8.8).** A single batch of up to 16 palette sprites
  draws carve spray and a four-puff burst on landing at 12 fps. Reduced
  motion clears the batch and cuts the crash camera recoil. The optional
  sound engine reads two ride levels to mix wind and edge hiss in place
  of the island ambience. The intro stores whether the visitor has
  started a run so the first-run tip stays hidden on later visits.

## Performance budgets

| Budget | Limit |
|---|---|
| JS on content pages | ≤ 100 KB gz |
| World chunk (three + R3F + world code) | ≤ 300 KB gz (300,000 bytes at gzip level 9, D111). A tripwire: raise it in the step that needs more and record the size |
| MVP assets (GLB + atlas + sprites + fonts) | ≤ 3 MB |
| Sound engine chunk, loaded only with Sound on (D105) | ≤ 6 KB gz |
| Game scripts, per game: game core, overlay, host and the game's own chunks (8.3) | ≤ 40 KB gz |
| Draw calls (island) | Medium and High: ≤ 120. Low: ≤ 60. Measured in the worst case: zoomed-out diorama or explore looking across the island (D72) |
| Triangles in view | Medium and High: ≤ 500k. Low: ≤ 200k. Same worst case (explore relies on fog distance and distance culling of scatter) |
| Frame rate | 60 fps on a mid-range laptop iGPU (medium). ≥ 30 fps on a mid-range phone (low). |
| Hero visible | before any world JS executes |

The byte budgets (world scripts, the sound chunk, game scripts, content page JS, assets) are checked after
every export by `scripts/check-budgets.ts` (`npm run budgets`, run by
`postbuild`), so `npm run build` and `check` fail when one is exceeded. The
world scripts are every chunk of the `WorldCanvas` dynamic import, found
through `.next/server/app/page/react-loadable-manifest.json`. The game core
is every other chunk with the records key or the overlay's exit button,
and each game is a chunk list those chunks load on demand. The line shows
the core plus the largest game. Draw calls,
triangles and frame rate need a browser: read them from the lab's overlay in
development, or from `/?stats` on the production export (`npm run preview`,
which prints a LAN address to open on a phone). Both readouts count the
whole frame, shadow pass included. The Low limits stay at the original 60
draws and 200k triangles until a phone has been measured (7.12).

Scaffold baseline (0.2, Next.js 16.5.0): the modern-browser scripts on `/`
total about 137 KB gzipped.

Content pages (4.3): the Next.js runtime alone is about 138 KB gzipped, so the
100 KB budget is met by shipping none (D45). Exported content pages contain
0 KB of JavaScript, and a page is 2–7 KB of HTML.

Panels (4.4): the initial modern scripts on `/` total 149 KB gzipped, 2.5 KB
more than in 4.3. The section components and content (about 8 KB gzipped)
load as a separate chunk with the first panel.

Home launch (4.5): the initial modern scripts on `/` total about 150 KB
gzipped and the deferred world scripts total about 244 KB gzipped. The hero
painted before the world scripts were requested in the production export.
A fresh visit with saved Lite mode made zero WebGL probes and downloaded no
world scripts or assets. The four wide medium island views measured 57
draw calls and 145,106 triangles each.

World mount baseline (1.1): the deferred scripts on the production home
page total 243 KB gzipped, including Three.js and R3F. The initial scripts
contain no Three.js. The dev lab bench uses 4 draw calls (5 with its grid)
and 38 triangles including the ground plane.

Pixel pipeline (1.2): the deferred world scripts total 243.3 KB gzipped.
The lab bench uses 5 draw calls (6 with its grid) and 40 triangles, including
the fullscreen blit.

WorldMaterial (1.3): the lab bench still uses 5 draw calls and 40 triangles.
The production home page's deferred world scripts total 244.2 KB gzipped.

Sun and shadows (1.4): the lab bench uses 8 draw calls and 76 triangles,
including the shadow pass. Deferred world scripts total 244.2 KB gzipped.

Post pass (1.5): the lab bench uses 9 draw calls and 78 triangles. Four
scene draws write colour and normals through MRT, and the post pass adds
one fullscreen quad at buffer resolution. Deferred world scripts total
246.8 KB gzipped.

Cabin preview (1.6): 33 draw calls and 6,014 triangles on medium, including
the shadow map and both fullscreen draws. The model itself is 3,004
triangles and 78,740 bytes as an optimised GLB.

Lab diorama (1.7): at most 37 draw calls and 13,320 triangles across the
reviewed medium zoomed-out and orbit views, including shadows and both
fullscreen draws. The generated GLBs and atlas total about 139 KB. On this
host, Chromium with SwiftShader reached 60 FPS in the 1280 × 720 medium
captures and 32 FPS in the 390 × 844 low test. The desktop iGPU and phone
hardware measurements are scheduled for 6.2. The deferred production world
scripts total 246.2 KB gzipped and the static export omits the lab.

Mix look (1.7d–e): 42 draw calls and 16,926 triangles in the medium
close-up, including shadows, the 5 glow passes and both fullscreen draws.
Low uses 37 draw calls. Medium and high fill four times the buffer pixels of
the old look (half-size pixels), plus a device/6 glow target. Re-measure frame
rate on hardware in 6.2.

Diorama density and shoreline (1.7f): the lab overlay shows 42 draw calls
and 34,518 triangles on medium, including shadows and post, across the
close-up, zoomed-out and perspective views. Low shows 37 draw calls and
34,508 triangles. The generated GLBs and atlas total 223,169 bytes.

Bolder outlines (1.7g): the deferred production world scripts total 247.4 KB
gzipped. Low adds the depth texture and normal-light attachment to its
existing scene pass. The lab draw and triangle counts match 1.7f.

Character likeness (1.7h): the diorama uses 42 draw calls and 36,230
triangles on medium across the reviewed views, and 37 draw calls and 36,220
triangles on low. The character is 1,192 triangles and 51,936 bytes. The
atlas and generated models total 255,257 bytes.

Character joint review (2.1): the single-model lab shows 38 draw calls and
2,400 triangles on medium, and 33 draw calls and 2,390 triangles on low,
including shadows and post. The diorama totals match 1.7h. The character is
1,192 triangles and 45,300 bytes, and generated models and atlas total
248,621 bytes.

Character runtime (2.2): the single-model lab uses 10 draw calls and 2,400
triangles on medium, and 5 draw calls and 2,390 triangles on low, including
shadows and post. The character takes one scene draw and one shadow draw.
The source model is 1,192 triangles against its 1,200-triangle budget.

Playable diorama (2.4): 44 draw calls and 36,230 triangles across the
reviewed medium views, including zoom-out and perspective. Low uses 39 draw
calls and 36,220 triangles. The animated player adds one scene draw and one
shadow draw after moving out of the merged static props.

Diorama rotation and zoom (2.6): the reviewed medium views and live zoom
dissolve use up to 44 draw calls and 36,230 triangles. Low uses 39 draw calls
and 36,220 triangles at 1280 × 720. The deferred production world scripts
total 249.1 KB gzipped.

Explore camera (2.7): the reviewed diorama views, explore distances and live
mode dissolves use up to 44 draw calls and 36,230 triangles on medium. Both
camera modes use up to 39 draw calls and 36,220 triangles on low. Deferred
production world scripts total 249.2 KB gzipped, and generated models and
atlas files total 250,365 bytes with tile averages.

Island height field (3.1): the lab's 161 × 161 heightmap uses a 2D canvas
with zero WebGL draw calls and triangles.

Terrain preview (3.2): the island uses 51,200 terrain triangles and 8,059
path triangles. The lab overlay reports 11 draw calls and 110,475 triangles
on medium, including a terrain shadow draw, the sea-level plane and post
processing. Low uses 6 draw calls and 110,465 triangles. The atlas and
generated models total 250,948 bytes. Deferred production world scripts
total 249.3 KB gzipped.

Ocean preview (3.3): medium uses 11 draw calls and 110,475 triangles in
the overview and shoreline views. Low uses 6 draw calls and 110,465 triangles.
High uses 11 draw calls and 128,905 triangles, including the 18,432-triangle
swell mesh. The ocean draws once and uses two triangles on low and medium.
The runtime height texture is 207,368 bytes and the deferred production
world scripts total 249.3 KB gzipped.

Vegetation preview (3.4): medium uses 53 draw calls and 186,209 triangles
in the four wide views and 43 draw calls and 177,585 triangles from the
beach path in perspective. The default wide view uses 46 draw calls and
152,963 triangles on low, and 55 draw calls and 239,043 triangles on high
with full scatter and ocean swell. The low, medium and high tiers use 268,
487 and 702 placements respectively. Generated models and atlas files total
291,620 bytes. The deferred production world scripts total 249.3 KB gzipped.

Playable island (3.5), 1280 × 720, with shadows and post processing:

| View | Tier | Draw calls | Triangles |
|---|---|---:|---:|
| Wide island, each of the four dimetric views | Medium | 57 | 145,106 |
| Explore from the beach, looking inland | Medium | 43 | 124,574 |
| Explore from the cabin approach, near and far camera | Medium | 45 | 139,722 |
| Wide island | Low | 50 | 111,860 |
| Explore from the beach | Low | 37 | 99,968 |
| Wide island | High | 59 | 197,940 |
| Explore from the beach | High | 45 | 169,916 |

The terrain submits 24,447 triangles above the ocean cutoff, and the paths
submit 8,194. The new beach gear uses 208 of its 1,500-triangle allowance.
The generated assets and exported fonts total 545,996 bytes. The deferred
production world scripts total about 241 KB gzipped. Chromium on Intel
Iris Xe measured 60 fps in all sampled medium views and both low-tier phone
viewport samples. A keyboard run from the beach trail to the north cliff rim
took 36 seconds. Physical phone profiling is part of 6.2.

Sky, horizon and distance (3.6), 1280 × 720, with shadows and post processing:

| View | Tier | Draw calls | Triangles |
|---|---|---:|---:|
| Wide island, each dimetric view | Medium | 57 | 145,106 |
| Explore out to sea from the beach | Medium | 25 | 98,990 |
| Explore up at the summit from the west trail | Medium | 41 | 109,460 |
| Explore across the island from the beach | Medium | 35 | 97,104 |
| Explore orbit across the beach, porch approach and west trail (separate maxima) | Medium | 47 | 133,844 |
| Explore out to sea from the beach | Low | 20 | 85,680 |
| Explore out to sea from the beach | High | 25 | 132,688 |

The dome and 17 cloud banks add two draws and 5,120 triangles in explore.
The cloud model uses 288 of its 1,500-triangle allowance. The generated
assets and exported fonts total 557,737 bytes. The deferred production world
scripts total 243,495 bytes gzipped. Chromium on Intel Iris Xe sustained
60 fps in the fixed medium review angles and the 390 × 844 low sea view.

Cabin furniture (5.1), lab captures at 1280 × 720 with shadows and post
processing. The four medium views, the wide view and the perspective view
peak at 9 draw calls and 8,158 triangles. Low wide uses 4 draw calls and
8,148 triangles. The 17 furniture GLBs total 98,240 bytes, bringing
generated assets and exported fonts to 656,505 bytes.

Playable cabin (5.2), lab at 1280 × 720 with shadows and post processing:

| View | Tier | Draw calls | Triangles |
|---|---|---:|---:|
| Wide island, each dimetric view | Medium | 57 | 148,298 |
| Explore from the porch approach | Medium | 41 | 138,346 |
| Explore across the island from the beach | Medium | 35 | 100,296 |
| Cabin interior, peak of four views | Medium | 36 | 136,894 |
| Cabin interior with outdoor wide zoom | Medium | 34 | 130,318 |
| Cabin interior, default view | Low | 28 | 107,144 |

The cabin and its furnishings retain one scene draw and one shadow draw,
adding 3,192 submitted triangles in the wide island view. Generated assets
and exported fonts total 656,505 bytes. The two deferred world scripts
total 246,065 bytes gzipped. Chromium on Intel Iris Xe reached 60 FPS in the
sampled island views and the 390 × 844 medium touch emulation. Physical
phone profiling remains part of 6.2.

After the 5.2 zoom fix, High at 1920 × 1080 renders the cabin and its
approach in the same 962 × 542 scene buffer. The measured draw and triangle
counts in the table stayed the same, and the sampled Medium views reached
60 FPS on Intel Iris Xe at both 1280 × 720 and 1920 × 1080. The deferred
world scripts total 246,096 bytes gzipped.

With Explore enabled indoors, the sampled 1280 × 720 Medium orbits peak at
42 draw calls and 140,286 triangles (separate maxima). The 390 × 844 Low
touch preview uses 32 draws and 105,738 triangles. The full island overview
stays at 57 draws and 148,298 triangles on Medium. The deferred world
scripts total 246,268 bytes gzipped.

Bigger cabin (5.2b), lab at 1280 × 720 Medium: the cabin is 3,720 triangles
against its 4,000 budget. The four interior views peak at 36 draws and
138,326 triangles, indoor explore at 45 draws and 141,334, and the wide island
overview at 57 draws and 149,014. The lab diorama uses 44 draws and 37,662
triangles. The deferred world scripts measure 251,972 bytes gzipped, which
was over the 250,000-byte budget at this step. The previous commit measured
251,873 bytes with the same method.

Cabin interactions (5.3), lab at 1280 × 720: the widest Medium island
views measure 57 draws and 149,026 triangles. The four cabin views peak at
36 draws and 138,350 triangles. The Explore view across the island uses
35 draws and 101,024 triangles. The diorama uses 52 draws and 37,686
triangles on Medium and 47 draws and 37,676 triangles on Low. The HTML
prompt and object picking add zero render passes. The generated cabin
measures 3,732 of its 4,000 triangles after D52. The deferred production
world scripts measure 248,312 bytes gzipped.

Menu travel (5.5), 1280 × 720 Medium: the wide island lab reports 57 draw
calls and 149,026 triangles. The Explore view across the island reports 35
draws and 101,024 triangles. The six menu arrival frames peak at 34 draws
and 132,022 triangles. The two deferred production world scripts total
249,852 bytes with gzip level 9. The generated atlas, models and exported
fonts total 672,037 bytes.

Player occlusion (5.6), 1280 × 720 Medium, including shadows and post processing:

| View | Draw calls | Triangles |
|---|---:|---:|
| Wide island, each dimetric view | 58 | 150,218 |
| Explore across the island from the beach | 36 | 102,216 |
| Explore orbit near the cabin-side tree (separate maxima) | 44 | 144,116 |
| Cabin approach, fully occluded by the roof | 35 | 132,966 |
| Behind the cabin-side tree | 36 | 135,942 |
| Cabin doorway, partly occluded in Explore | 36 | 137,094 |
| Lab diorama, all fixed views | 53 | 38,878 |

The silhouette adds one draw of the existing 1,192-triangle player. The
low-tier diorama uses 48 draws and 38,868 triangles. Deferred production
world scripts total 249,957 bytes with gzip level 9. Generated assets and
exported fonts total 672,037 bytes. Chromium on Intel Iris Xe sustained
60 FPS in the sampled fixed Medium views and both Low phone-size previews.

Explore doorway clearance (5.2c): the widest Medium island view measured
58 draws and 150,218 triangles. Sampled Medium Explore doorway views used
up to 44 draws and 141,948 triangles. The production world scripts total
249,993 bytes with gzip level 9.

Ambient life (6.1), lab at 1280 × 720, with shadows and post processing:

| View | Tier | Draw calls | Triangles |
|---|---|---:|---:|
| Wide island, each dimetric view | Medium | 59 | 150,234 |
| Explore across the island from the beach | Medium | 37 | 102,232 |
| Explore at the cabin approach | Medium | 43 | 138,914 |
| Explore orbit at the cabin approach (separate maxima) | Medium | 47 | 142,246 |
| Cabin approach, wide diorama | Medium | 37 | 133,974 |
| Cabin cutaway | Medium | 35 | 131,990 |
| Look-spike diorama, peak | Medium | 54 | 38,894 |
| Look-spike diorama | Low | 49 | 38,884 |

The sprite batch adds one draw and 16 triangles when in view. Chromium on
Intel Iris Xe reached 60 FPS in the sampled Medium views and the emulated
390 × 844 Low cabin view. Deferred production world scripts total 249,568
bytes with gzip level 9. Generated assets and exported fonts total 672,037
bytes.

Performance pass (6.2) used Chromium with ANGLE on Intel Iris Xe
(Raptor Lake-P). Desktop was 1280 × 720 at DPR 1. The phone viewport was
390 × 844 at DPR 3 with touch and a coarse pointer on the same GPU. Frame
rates came from the lab overlay after warm-up. Orbit counts are independently
sampled peaks, including shadows and post processing.

| Device profile | Tier | View | FPS | Draw calls | Triangles |
|---|---|---|---:|---:|---:|
| Desktop | Medium | Wide island, each dimetric view | 60 | 59 | 150,234 |
| Desktop | Medium | Explore across the island from the beach | 60 | 37 | 102,232 |
| Desktop | Medium | Explore orbit at the cabin approach | 60 | 47 | 142,246 |
| Desktop | Medium | Cabin cutaway | 60 | 35 | 131,990 |
| Phone emulation | Medium | Wide island | 60 | 59 | 150,234 |
| Phone emulation | Medium | Explore orbit at the cabin approach | 60 | 44 | 138,102 |
| Phone emulation | Low | Wide island | 60 | 52 | 116,988 |
| Phone emulation | Low | Explore across the island from the beach | 60 | 24 | 85,854 |
| Phone emulation | Low | Explore orbit at the cabin approach | 60 | 35 | 115,160 |

The static export has 0 bytes of JavaScript on its 17 content HTML pages.
The two deferred world scripts total 249,531 bytes at gzip level 9.
Generated GLBs, atlas and exported fonts total 672,037 bytes. In a cold
local export load, the first contentful paint was at 180 ms and the first
deferred world request started at 229 ms. Production browser checks measured
zero steady-state WebGL draws behind the hero, behind dialogs after menu
travel, and with simulated tab visibility set to hidden. Two forced context
losses left portfolio navigation usable and the same canvas rendered again
after each restoration. On-device Low frame rate still needs verification on
a mid-range phone in both camera modes.

River (7.1), 1280 × 720 in headless Chromium (SwiftShader, so frame rates
are not meaningful): the river mesh has 668 triangles and 425 vertices and
builds in about 27 ms beside the 22 ms bake. Medium wide island views measure
59 draws and 144,738 triangles in all four views, because scatter leaves the
channel. Low wide measures 52 draws and 114,144 triangles, High wide 61 draws
and 197,856 triangles, and Medium Explore across the island 38 draws and
99,360 triangles. The production world chunk grew from 246,934 to 249,184
bytes at gzip level 9. With the 2,791-byte scheduler chunk, the deferred
world scripts total 251,975 bytes, within the 260 KB budget (D61).

River detail (7.2), same setup: the four Medium wide views measure 60 draws
and 159,780 triangles. The reed model is the one extra draw, so the island
is now at its draw budget and later locations must merge into existing
draws or free one. Low wide measures 53 draws and 125,210 triangles, and
Medium Explore across the island 39 draws and 111,108 triangles. The
`reed_clump` model has 266 triangles. The world chunk is 250,547 bytes, and
with the scheduler the deferred world scripts total 253,338 bytes.

Wooden bridge (7.3), same setup: all four Medium island overviews measure
60 draws and 160,267 triangles. Low wide measures 53 draws and 125,697
triangles. Medium Explore across the island measures 39 draws and 112,071
triangles. The bridge uses 476 of its 4,000 building triangles and its
optimised GLB is 11,096 bytes. The deferred world scripts total 253,996
bytes at gzip level 9, and generated assets plus exported fonts total
690,089 bytes. Chromium on Intel Iris Xe sustained 60 fps in the Medium
overview and at the bridge in both camera modes.

Life and Travel (7.5): both exported pages ship zero JavaScript. The
Travel basemap is 25,131 bytes as SVG (9,468 bytes gzipped) and loads
locally. All four Medium island overviews still measure 60 draws and
160,267 triangles. Medium Explore across the island measures 39 draws
and 112,071 triangles. The deferred world scripts total 253,996 bytes
at gzip level 9.

Campsite (7.6), same setup: all four Medium island overviews measure 60
draws and 166,779 triangles. Low wide measures 54 draws and 132,209
triangles. Medium Explore across the island measures 39 draws and
120,773 triangles. At the campsite the default view measures 40 draws and
Explore 48. The new models use 1,000 of 3,000 vehicle triangles
(campervan), 158 (tent), 632 (campfire), 68 (log seat) and 288 (crates)
of 1,500 prop triangles, and add 59,056 bytes of GLB. The deferred world
scripts total 255,388 bytes at gzip level 9. Generated assets plus
exported fonts total 749,145 bytes.

Lighthouse (7.8), same setup: all four Medium island overviews measure 60
draws and up to 169,505 triangles. Low wide measures 54 draws and 135,147
triangles. On the knoll the default view measures 31 draws, and Explore at
the foot of the steps measures 35 draws and 128,052 triangles. The new
models use 1,324 (lighthouse), 428 (keeper's cottage) and 696 (steps) of
4,000 building triangles and 60 (fence segment) of 1,500 prop triangles,
and add 62,100 bytes of GLB. The deferred world scripts total 257,046
bytes at gzip level 9. Generated assets plus exported fonts total 809,689
bytes.

Peak detail (7.9), same setup: all four Medium island overviews measure 58
draws and 187,891 triangles, two fewer draws than 7.8 after the tree batch
grid offset. Low wide measures 50 draws and 144,801 triangles. Medium
Explore measures 41 draws and 134,263 triangles toward the summit from the
beach, 48 draws and 140,171 triangles from the forest trail, 49 draws and
146,627 triangles up the lift trail from the campsite, and 40 draws and
133,187 triangles across the island. The lift trail's diorama view measures
42 draws and 154,407 triangles. The deferred world scripts total 258,189
bytes at gzip level 9. Generated assets plus exported fonts total 810,253
bytes.

Ski lift (7.10), same setup: all four Medium island overviews measure 58
draws and 190,021 triangles. Low wide measures 50 draws and 147,413
triangles. Medium Explore measures 49 draws and 160,593 triangles up the
lift trail and 49 draws and 151,873 triangles toward the lift from the
campsite. The base station's zoomed-out diorama view measures 42 draws. The
new models use 360 (each station) and 132 (each pylon) of 4,000 building
triangles, 144 (chair) of 1,500 furniture triangles and 12 (cable piece),
about 3,000 placed triangles in all, and add 97,368 bytes of GLB. The
deferred world scripts total 259,856 bytes at gzip level 9, 144 bytes under
the budget. Generated assets plus exported fonts total 907,621 bytes.

Explore placement (D70): the deferred world scripts total 259,998 bytes at
gzip level 9, 2 bytes under the budget after trimming two unreachable error
messages and test-only lift output. The next world change needs compaction
or a budget decision.

World script headroom (7.11): source maps attributed the 257,207-byte world
chunk (gzip level 9, each module compressed alone) to three.js core (143 KB),
React Three Fiber (50 KB), GLTFLoader (12.8 KB), the meshopt decoder (7.2 KB)
and world code (about 50 KB, of which shaders are 9.5 KB). Turbopack already
removes unused exports. Minifying whole chunks instead of modules
(`turbopackMinifyBeforeChunking: false`) saved only 1 KB, and a webpack
build was 316 KB, so neither was adopted. Replacing GLTFLoader with the
GLB reader (D71) also let three's animation, skinning and texture-loader
classes drop out: the deferred world scripts went from 259,998 to 244,328
bytes. The `?stats` readout adds about 500 bytes, for 244,830 bytes and
15,170 bytes of headroom. A lazy `import()` inside world code made Turbopack
split three.js into a shared chunk and added 3.8 KB, so measure before adding
one. Phase 8's games must load as their own dynamic import. The four Medium
island overviews still measure 58 draws and 190,021 triangles.

World script room (7c.0): source maps attribute about 141 KB to Three.js,
50 KB to React Three Fiber and 7 KB to the mesh decoder when each module is
gzipped on its own. Excluding lab-only camera, render and input branches
and letting the existing compactor strip terrain shader comments saved 547
bytes. The export measures 258,715 bytes gzipped, leaving 1,285 bytes under
the old cap, 2,715 bytes short of the 4,000-byte target. The D83 fallback
raises the cap to 265,000 bytes, leaving 6,285 bytes of headroom.

In headless Chromium with SwiftShader, the four Medium lab overviews
still measure 72 draws and 453,213 triangles each. Explore from the beach
looking across the island measures 48 draws and 199,613 triangles. Before
and after captures match pixel for pixel at fixed scene time. This
includes the default lab overview and the production Explore canvas at
1920 × 1080, 1280 × 720 and 390 × 844, with reduced motion on and off.

Home overview (7c.1), measured in the lab with headless Chromium and
SwiftShader. Each tier gives draws with multi-draw available, draws with
it disabled, and triangles. The production export uses 259,266 gzipped
bytes for world scripts, leaving 5,734 under D83.

| Viewport and lab inset | Low | Medium |
|---|---:|---:|
| 1920 × 1080 | 55 / 60 draws, 187,749 tris | 72 / 86 draws, 453,213 tris |
| 1280 × 720, left 385 px | 55 / 60 draws, 187,749 tris | 72 / 86 draws, 453,213 tris |
| 390 × 844, bottom 350 px | 55 / 60 draws, 187,749 tris | 72 / 86 draws, 453,213 tris |

Production captures at all three sizes with reduced motion on and off
show the whole island alongside or below the current hero. The landmarks
are smaller and the clearings broader than in the island reference. The
surrounding deep water replaces the painted sunset background of the concept.

Hero on the map (7c.2): Chromium on the D72 laptop with ANGLE OpenGL and
Intel Iris Xe measured 30 fps on both Medium and High behind the hero at
1280 × 720, with a 33 ms worst frame in the sampled window. Medium drew
72 calls and 453,213 triangles, and High drew 72 calls and 471,643
triangles. With multi-draw disabled, both 1280 × 720 and 390 × 844
measured 60 draws and 187,749 triangles on Low, and 86 draws and
453,213 triangles on Medium. WebGL draw counts held at zero during the
steady-state checks under Projects and Settings, in a hidden tab, on Low,
and with reduced motion. Auto stayed on Medium after more than 10 seconds
behind the hero. The world scripts are 259,471 gzipped bytes, leaving
5,529 under D83.

Arrival flight (7c.3): the Medium production flight averaged 60 fps in
Chromium on the same laptop with Intel Iris Xe and ANGLE OpenGL. The
worst sampled flight frame was 16.8 ms at 1280 × 720 and 1920 × 1080 in
Diorama, and at 1280 × 720 with Explore saved. The fixed lab endpoint at
`flight=1` matched the beach play frame pixel for pixel at fixed scene time.
Keyboard, pointer, wheel and touch skips kept the character at the beach
spawn. Menu travel started after the first landed frame, and forced
WebGL loss during flight restored the hero and overview.

The production overviews at 1280 × 720 and 390 × 844 still measure 60
draws and 187,749 triangles on Low, and 86 draws and 453,213 triangles on
Medium with multi-draw disabled. Captures covered all three viewport
sizes with reduced motion on and off. The descent holds the dimetric
angle down to the beach. Landmarks are smaller and the beach
broader than in the painted landing concept. World scripts total 259,977
gzipped bytes, leaving 5,023 under D83.

Budget stress test (D72), dev build at 1920 × 1080 in headless Chromium on
the target laptop iGPU (Intel Iris Xe, i7-1355U, ANGLE on Mesa), vsync off
unless noted. A temporary hook duplicated the scatter (triangles without new
draws) and added loose meshes sharing WorldMaterial (draws). Medium overview:
today's 58 draws and 190,021 triangles take 2.5 ms per frame. Scatter ×2, ×3,
×5 and ×9 give 296k, 403k, 616k and 1.04M triangles at 2.8, 3.3, 4.1 and
5.6 ms. Extra meshes giving 80, 113, 167 and 330 draws take 2.5, 2.7, 3.0
and 3.0 ms. Scatter ×5 plus 100 meshes (167 draws, 635k triangles) takes
4.6 ms. Medium Explore across the island takes 2.4 ms today and 3.1 ms at
111 draws and 322k triangles. The High overview takes 3.0 ms today (62
draws, 255k triangles) and 5.5 ms at 171 draws and 889k triangles. With
vsync on, today's island, ×5 with 100 meshes, and ×9 all held 60 fps with no
frame over 20 ms. The occasional long frames in uncapped runs come from a
full GPU queue and don't appear with vsync on. Low with 4× CPU throttling (a
CPU-only stand-in for a phone) takes 3.1 ms today, 4.6 ms at 322 draws and
4.1 ms at 403k triangles. Phone GPUs were not measured.

**Phase 7b review (7b.13).**

Measured in `/lab?scene=island` at 1920 × 1080 on the D72 laptop (Intel
Iris Xe, headless Chromium with ANGLE OpenGL and vsync). Each entry gives
draws with `WEBGL_multi_draw` available, draws with it disabled, and the
highest sampled triangle count across both runs. The wide diorama used
`overview=1&zoom=out` and matched in all four camera rotations.

| View | Low | Medium | High |
|---|---:|---:|---:|
| Wide diorama, views 0–3 | 55 / 60 draws, 185,961 tris | 72 / 86 draws, 451,425 tris | 72 / 86 draws, 469,855 tris |
| Explore, beach across the island (far) | 34 / 35 draws, 126,245 tris | 48 / 53 draws, 197,237 tris | 51 / 56 draws, 288,695 tris |
| Explore, campsite | 40 / 40 draws, 145,933 tris | 54 / 54 draws, 279,183 tris | 55 / 55 draws, 352,551 tris |
| Explore, top station looking downhill (far) | 40 / 40 draws, 155,765 tris | 52 / 53 draws, 324,149 tris | 55 / 56 draws, 359,965 tris |
| Explore, inside the cabin | 41 / 42 draws, 184,771 tris | 48 / 53 draws, 348,249 tris | 48 / 53 draws, 366,679 tris |
| Explore, lighthouse | 29 / 29 draws, 149,288 tris | 43 / 43 draws, 321,280 tris | 43 / 43 draws, 340,052 tris |

The measured views fit all three tiers' draw and triangle budgets. Low
reaches its 60-draw limit in the wide diorama without multi-draw and has
14,039 triangles to spare in that view. With multi-draw disabled, additional
Low Explore orbits at the beach, trailhead, cabin, east grove and top
station peaked at 47 draws and 185,009 triangles.

On the same laptop, Medium held 60 fps in the production export with a
17 ms worst frame over a 10-second sample in each camera. The beach's
zoomed-out diorama measured 39 draws and 275,673 triangles. Explore from
the beach measured 47 draws and 205,693 triangles.

The static export uses 258,986 gzipped bytes for the deferred world scripts.
Of the 15,170 bytes of script headroom available after 7.11, 1,014 remain.
The assets and fonts total 1,089,085 bytes, and the content pages ship zero
JavaScript.

The owner's earlier 7.12 reading (2026-12-08) came from a high-end phone
(model to confirm), with a 1206 × 2052 render canvas at 3×. The production
export held 60 fps, the browser's cap, in both cameras on High at 42 draws
and 219k triangles. The current review covers the laptop. The zoomed-out,
Low and Auto readings and the mid-range phone check remain part of 7.12.

The four diorama views and ground-level Explore screenshots show continuous
terrain from beach to snowy summit, clear paths, warm shadows and crisp
pixel edges. The largest differences are visible in the wide view.
[Island reference](art-references/island-overview.webp) · [Art direction checklist](ART_DIRECTION.md#review-checklist-visual-steps)

- The island has a rounder, broader footprint and a narrower summit closer
  to the centre of the frame. The cabin, bridge, campsite and lighthouse
  take up less of the composition.
- The clearings and trail verges are more open, especially on Low, and the
  groves have less undergrowth and fewer visible flowers around landmarks.
- The coast has longer runs of low, continuous cliff, fewer large boulders
  in the foreground surf and thinner foam bands. The waterfall reads as a
  smaller part of a longer, more exposed river.
- The diorama frames the island against open water. The pink-violet sky
  and clouds are visible in Explore, where distant landforms soften into
  peach haze.

Board artwork (7b.19), same viewport. Deck art adds merged one-texel
cells just above the deck. The cabin rack grows from 444 to 608 triangles
and the beach gear from 328 to 440, both inside the boards' existing
draws. The four Medium overviews measure 72 draws and 453,351 triangles.

Workstation details (7b.18), same viewport. The computer grows from 192
to 300 triangles, the `small` limit, inside the cabin's merged draw. The
four Medium overviews measure 72 draws and 453,075 triangles.

Board silhouettes (7b.17), same laptop and viewport. The cabin rack uses
444 triangles and the beach gear uses 328, each under the 1,500-triangle
prop budget. The four overviews measure 72 draws on Medium and High
and 55 on Low, or 86 and 60 without multi-draw. Medium draws 452,967
triangles, High 471,397, and Low 187,503. Medium Explore across the
island from the beach measures 48 draws and 199,255 triangles. The
deferred world scripts total 259,295 gzipped bytes.

Porch barrel (7b.16), same laptop and viewport. The 252-triangle barrel
replaces 72 triangles of leaning boards in the cabin's merged draw.
The four overviews measure 72 draws on Medium and High and 55 on Low,
or 86 and 60 without multi-draw. Medium draws 452,631 triangles, High
471,061, and Low 187,167. Medium Explore across the island from the beach
measures 48 draws and 198,799 triangles. World scripts are 259,295 bytes
gzipped and assets plus fonts are 1,106,157 bytes.

Mountain snowfall (7b.15), same laptop and viewport. The 541 flakes share
the existing ambient draw. The four overviews measure 72 draws on
Medium and High and 55 on Low, or 86 and 60 without multi-draw. Medium
draws 452,451 triangles, High 470,881, and Low 186,987. Medium Explore
across the island from the beach measures 48 draws and 198,619 triangles.
World scripts are 259,279 bytes gzipped, leaving 721 bytes under the cap.
7c.6b replaced these flakes with 166 falling from five summit clouds, plus
five cloud sprites in the same draw (D90).

Wildlife ranges (7b.14), same laptop and viewport. The four overviews all
measure 72 draws on Medium and High, or 86 without multi-draw. Medium
draws 451,425 triangles and High 469,855. Low draws 185,961 triangles in
55 draws, or 60 without multi-draw. Medium Explore across the island from
the beach measures 48 draws and 197,593 triangles. World scripts are
259,202 bytes gzipped, leaving 798 bytes under the cap.

Wildlife (7b.12), same laptop and viewport: the four Medium overviews
measure 72 draws and 451,425 triangles. High measures 72 draws and
469,855 triangles, and Low measures 55 draws and 185,961 triangles. Medium
Explore from the beach across the island measures 48 draws and 201,559
triangles. Without `WEBGL_multi_draw`, Medium and High overviews measure
86 draws and Low measures 60, with the same triangle counts. The 15 pose
GLBs total 140,972 bytes. World scripts are 258,986 bytes gzipped, leaving
1,014 bytes under the cap.

Fauna (7b.11), same laptop and viewport: all four Medium overviews measure
72 draws and 447,925 triangles. The High overview measures 72 draws and
466,355 triangles, and Low measures 55 draws and 184,613 triangles. Medium
Explore from the beach looking across the island measures 48 draws and
201,391 triangles. When `WEBGL_multi_draw` is unavailable, the overviews
are 75 draws on Medium and High and 56 on Low, with the same triangle
counts. The world scripts are 258,471 bytes gzipped, leaving 1,529 bytes
under the cap. The three crab poses add 28,380 bytes of model assets.

Small life (7b.10), same setup: all four Medium overviews measure 71 draws
and 446,741 triangles, Low wide 54 draws and 184,021 triangles, and Medium
Explore across the island 47 draws and 200,207 triangles. The 181 new
sprites join the ambient batch's draw and add 362 triangles. The world
scripts grow by 2.2 KB to 252,691 bytes gzipped, 7,309 under the budget.

Groves (7b.9), same setup, now with Medium drawing the full scatter: all
four Medium overviews measure 71 draws and 446,379 triangles, Low wide 54
draws and 183,659 triangles, and Medium Explore across the island 47 draws
and 199,845 triangles. Medium rose from 60 draws and 233,003 triangles,
about half of that from the full density and half from the groves: 304
broadleaf trees (was 123), 22 palms, 100 flower clumps and 19 flowering
bushes. More trees fill more of the 88 m tree batches, and the two
flowering bushes are one draw each. `meadow_flowers` dropped to 224
triangles (four-sided stems and pollen). That leaves Medium about 54k
triangles and Low about 16k for the rest of the phase.

Trail structure (7b.8), same setup: all four Medium overviews measure 60
draws and 233,003 triangles, Low wide 52 draws and 173,523 triangles, and
Medium Explore across the island 42 draws and 155,779 triangles. The lift
flight, the fence and three signposts join the outdoor merged draw and add
about 1,400 triangles.

Path surface (7b.7), same setup: all four Medium overviews measure 60 draws
and 231,585 triangles, Low wide 52 draws and 172,221 triangles, and Medium
Explore across the island 42 draws and 153,521 triangles. The verge adds
136 tufts, 27 pebbles and 26 flower clumps. The flowers are one new scatter
draw, and the ragged path mesh adds a few hundred triangles.

Snow effects (7b.6), same setup: all four Medium overviews measure 59 draws
and 222,369 triangles, Low wide 51 draws and 166,901 triangles, and Medium
Explore across the island 41 draws and 146,121 triangles. The 36 snow
sprites join the ambient batch's draw and add 72 triangles.

Snow cover (7b.5), same setup: all four Medium overviews measure 59 draws
and 222,297 triangles, Low wide 51 draws and 166,829 triangles, and Medium
Explore across the island 41 draws and 146,049 triangles. The lower snow
line removes some scatter above it. The outdoor props' own material adds a
shader program, not a draw.

Mountain ground (7b.4), same setup: all four Medium overviews measure 59
draws and 228,947 triangles, Low wide 51 draws and 170,215 triangles, and
Medium Explore across the island 41 draws and 145,977 triangles. The scree
and alpine layers add about 450 instances, mostly 36-triangle rocks, and
the dwarf pines fill one more tree batch.

Peak shape (7b.3), same setup: all four Medium overviews measure 58 draws
and 190,889 triangles, Low wide 50 draws and 149,223 triangles, and Medium
Explore across the island 40 draws and 142,239 triangles. The taller peak
leaves more bare rock and snow, so scatter places slightly fewer instances.

Coastline (7b.2), same setup: all four Medium overviews measure 58 draws and
193,099 triangles, Low wide 50 draws and 150,301 triangles, and Medium
Explore across the island 40 draws and 141,601 triangles. The 18 sea stacks
add about 3,000 triangles to the existing rock batches and no draws.

Smooth biome edges (7b.1), lab at 1280 × 720 on Intel Iris Xe: all four
Medium overviews still measure 58 draws and 190,021 triangles, Low wide 50
draws and 147,413 triangles, and Medium Explore across the island 40 draws
and 140,533 triangles. The `terrainUp` attribute adds 4 bytes per terrain
and path vertex.

Techniques: low-res rendering, one material, merged static geometry per
location, `InstancedMesh` for scatter, frustum culling, lazy model loading per
location, idle-time world import, `frameloop="demand"` when hidden or covered,
and pausing when the tab is hidden.

Landing and exploration UI (7c.7a): at 1920 × 1080, 1280 × 720 and
390 × 844, the home overview uses 55 draws and 187,455 triangles on Low,
72 and 452,919 on Medium, and 72 and 471,349 on High. The deferred world
scripts use 261,618 gzipped bytes, leaving 3,382. Content routes ship no
JavaScript and generated assets plus fonts use 1,131,989 bytes. The browser
review used software WebGL. Physical phone measurements belong to 7.12.

More sound (10.7): birds, crickets and the campfire bring the sound chunk
to 2,305 gzipped bytes of its 6,000. The island passes the engine its
campfire anchor and a rain getter through `Soundscape`, so the engine
imports no layout or weather module and the world scripts stay in three
chunks (29 bytes more). With Sound off the page downloads the same scripts
as before and creates no audio nodes.

Ambient sound (7d.10): the sound engine is its own 1,054-byte gzipped
chunk, outside the world scripts and fetched only after Sound is turned on;
the budget script finds it by its Web Audio calls. With Sound off the
browser makes no audio context and fetches no sound code. The world scripts
use 263,207 gzipped bytes (274 more, leaving 1,793), in three chunks
because the stores the sound chunk reads are now split into a small shared
chunk. Measured in headless Chromium at volume 0.8, the output peaks at 0.35
of full scale on the beach. Assets are unchanged.

Location interactables (8.1): the deferred world scripts use 263,747
gzipped bytes, 340 more than before and 1,253 below the cap. The prompt
is HTML, and picking uses the existing merged geometry with no new draws.
Assets and fonts use 1,187,710 bytes.

Game host (8.3): the deferred world scripts use 263,785 gzipped bytes, 38
more than 8.1, leaving 1,215. The host's world side costs about 520 bytes,
and moving the `?stats` readout into its own 927-byte chunk freed about
480. A first build whose game chunk imported three, R3F and world modules
made Turbopack split the world chunk into five and grow it by 5,952 bytes,
which led to D107. A game downloads 7,052 gzipped bytes: the game core in
2 chunks (the overlay with the store, and the host with the store) plus
the stub's 1,770. In the production export at 1280 × 720 on Medium the
stub draws 12 calls and 5,934 triangles, shadow pass included; Low has no
glow pass. Back on the island the view, draws and triangles match those
before the run. Assets are unchanged.

Snowboard riding (8.6): the deferred world scripts use 263,998 gzipped
bytes, 213 more than 8.5, leaving 1,002. The largest game download is
10,344 gzipped bytes including the shared host and overlay. The kicker
GLBs are byte-identical to 8.4b, and generated assets plus fonts still
use 1,272,978 bytes. The snowboard models and scene load at the lift.
Full Low-tier runs on the Iris Xe laptop measured 53–60 fps at
1280 × 720 with keyboard and 59–60 fps in 390 × 844 touch emulation
at 2× DPR. The worst sampled views used 22 draws and 26,064 triangles
on desktop and 22 draws and 25,956 triangles in the touch layout.

Snowboard scoring (8.7): world scripts use 263,999 gzipped bytes, leaving
1,001. The game download uses 11,717 gzipped bytes. The eight-triangle
pickup adds 2,756 bytes and brings generated assets plus fonts to
1,275,734 bytes. Low-tier keyboard and touch runs on the Iris Xe laptop
sampled 59–60 fps at 1280 × 720 and 60 fps in 390 × 844 touch emulation.
The recorded runs peaked at 26 draws and 26,258 triangles.

Snowboard polish (8.8): world scripts use 263,996 gzipped bytes, leaving
1,004. The stage takes the shader material through `gameKit`. Simplifying
the overview timer and the render-mode selection recovered the bytes it
needed. The game downloads 13,295 gzipped bytes and the opt-in sound
engine uses 1,232. Assets are unchanged. Spray adds at most one draw and
32 triangles. Low-tier samples at 1280 × 720 with keyboard and during a
complete 390 × 844 emulated touch run held 60 fps. The sampled gameplay
views peaked at 26 draws and 26,222 triangles.

Trick pose and landing timing (8.7a): the game download uses 13,602 gzipped
bytes, and world scripts use 264,788 of 265,000.

Map mode (8.9) adds 413 gzipped bytes to the world scripts, which now use
264,409 of 265,000 bytes. It reuses the island scene and adds no art assets.
The Low overview uses 55 draws at 1280 × 720 and 390 × 844, with
188,755 and 188,675 triangles respectively. The High overview uses
72 draws and 472,569 triangles at 1920 × 1080.

Surf break (9.1) adds 2,682 gzipped bytes, bringing world scripts to
267,470 of 300,000 (D111), and 18 to the sound engine. The patch joins
the ocean's draw. The overviews keep their draw counts: Low has 55 draws
and 197,245 triangles at 1280 × 720, Medium has 72 and 475,097, and
High has 72 and 494,125 at 1920 × 1080. Low and High now sit about 3k
and 6k triangles under their limits, so later steps that add to the
overview need room first. Explore from the beach on Low uses 30 draws
and 164,305 triangles.

Board pickup and paddling (9.3) use 268,657 gzipped world bytes, 1,187 more
than 9.1. Surfing loads 10,897 gzipped bytes on pickup, including the shared
host and overlay. Assets and fonts use 1,337,258 bytes. Measured in the static
export on Chromium with Intel Iris Xe, including the shadow pass:

| Viewport and tier | Overview draws / triangles | Peak surfing draws / triangles |
|---|---:|---:|
| 1280 × 720, Low | 55 / 197,269 | 37 / 180,219 |
| 390 × 844, Low (touch emulation) | 55 / 197,269 | 34 / 182,011 |
| 1280 × 720, Medium | 72 / 475,041 | 51 / 307,653 |
| 1920 × 1080, High | 72 / 494,149 | 53 / 330,261 |

Steady paddling measured 60 fps in all four runs.

Paddle-out and duck-dives (9.4) use 268,731 gzipped world bytes, 74 more
than 9.3. Surfing loads 11,643 gzipped bytes including the host and overlay.
Chromium on Intel Iris Xe measured 60 fps in sampled paddle and recovery
views. Gameplay peaked at 33 draws and 180,931 triangles on Low in the
390 × 844 touch layout, 51 draws and 303,119 triangles on Medium at
1280 × 720, and 53 draws and 334,039 triangles on High at 1920 × 1080.

Lineup and take-off (9.5) use 268,940 gzipped world bytes, 209 more
than 9.4. Surfing loads 12,796 gzipped bytes including the host and overlay.
The offshore stripes use the existing ocean mesh and palette atlas. Static
export samples on Chromium with Intel Iris Xe held 60 fps. Peak surfing
frames used 34 draws and 182,011 triangles on Low at 390 × 844, and
51 draws and 306,827 triangles on Medium at 1280 × 720.

Face riding (9.6) uses 268,978 gzipped world bytes, 38 more than 9.5.
Surfing loads 13,743 gzipped bytes including the host and overlay.
The ride uses the existing surfboard, character and ocean mesh. Low samples
held 60 fps in Chromium on Intel Iris Xe, peaking at 37 draws and 179,987
triangles in the 1280 × 720 keyboard loop and 34 draws and 182,011
triangles in the 390 × 844 touch run.

Chairlift motion (10.5) adds 377 gzipped bytes, bringing world scripts to
264,786 of 265,000. At 1280 × 720, the Low overview still uses 55 draws
and now has 188,867 triangles. The Low lift-base view in Explore still uses
37 draws and now has 167,985 triangles. The turnaround rope adds 192
triangles per pass. Generated assets plus fonts use 1,275,926 bytes.

Footsteps (7d.8): 12 prints and 4 dust puffs join the ambient sprite
batch, so draws are unchanged. Running across the beach in Explore on
Medium at 960 × 600 shows 50 draws and 212,419 triangles; the diorama
shows 38 draws and 287,683. World scripts use 262,933 gzipped bytes (787
more, leaving 2,067). Assets are unchanged.

Life at sea (7d.4): the boat and whale join the fauna batch, so draws are
unchanged. At 1280 × 720 and 390 × 844 the overview uses 55 draws and
187,843 triangles on Low and 72 draws and 453,307 triangles on Medium, 388
more than before. World scripts use 262,146 gzipped bytes (145 more,
leaving 2,854). Generated assets plus fonts use 1,177,062 bytes.

More sea life (10.6): the turtle (192 triangles) and the ray (64) join the
fauna batch, so draws are unchanged. At 1280 × 720 the Low overview uses 55
draws and 197,525 triangles at golden hour (256 more, leaving 2,475), the
Medium overview 72 draws and 475,777 triangles, and High 495,045. World
scripts use 273,376 gzipped bytes (136 more). Generated assets plus fonts
use 1,367,855 bytes.

Easter eggs (10.8): the bottle, sign and sandcastle merge into the outdoor
props, so draws are unchanged. At 1280 × 720 the Low overview uses 55
draws and 198,037 triangles (512 more, leaving 1,963), Medium 72 and
476,289, and High 495,557. World scripts use 274,320 gzipped bytes (915
more). Generated assets plus fonts use 1,416,119 bytes.

Island pins (7d.1): the pins are HTML, so the overview's draws and
triangles are unchanged. The deferred world scripts use 262,001 gzipped
bytes, 369 more than before the step, leaving 2,999. Generated assets plus
fonts use 1,147,986 bytes.

## Accessibility

- Content pages and panels: semantic HTML, headings, landmarks, focus trap
  and return focus in panels, visible focus, contrast AA, alt text.
- The island controls are inside the home page's main landmark. The canvas
  is `aria-hidden`. Every interactable is mirrored by the menu.
- Reduced motion: no camera flights or look-ahead, instant cuts, slower
  ambient motion, no screen dissolves. On `/` the overview behind the hero
  is a still frame and Explore cuts straight to the landed view.
- Arrival (7c): the controls hint is a labelled region with a close
  button and is also listed in Settings. The cabin marker is decorative
  (`aria-hidden`). The hint names the cabin as the place for the
  portfolio, and the menu still reaches every section.
- When the world can't run (Lite, no WebGL2, failed or lost), the hero shows
  the island share image behind it as a decorative still (`alt=""`), with
  `object-fit: cover` and `image-rendering: pixelated`. Only those states
  render it, so the normal path never requests it.
- Missing WebGL2 skips the import. Context loss or a world error brings back
  the hero and shows a short note in place of Explore, with the portfolio
  still available. A world error unmounts the canvas. On context loss the
  canvas waits for the browser to restore WebGL, then rebuilds the scene
  from its spawn and re-enables Explore after the first frame.

The 6.3 static-export audit scored 100 for accessibility and SEO in
Lighthouse on all 16 indexable routes. The 404 document scored 100 for
accessibility and carries `noindex`. Axe found zero violations across 68
desktop and phone scans, including Explore, Settings and all section panels.
The mobile dialog text flagged for review measured at least 5.76:1. Keyboard
checks covered skip-to-main focus, camera controls, dialog focus wrapping and
focus return. The camera controls use the compact layout through 900 px to
clear the menu after the Life and Travel links were added.

## Testing & screenshots

- Vitest for every pure module and for content validation. Tests keep
  Vitest's 5 s default timeout, and must still pass while a build runs in
  parallel (11.12). When a test checks thousands of samples (placements,
  pairs, frames, grid cells), loop in plain code, collect the offenders with
  enough detail to find them, and assert once (`expect(offenders).toEqual([])`).
  An `expect` per sample made the scatter, snowfall and surf tests time out
  under load. Hoist allocations out of hot loops too.
- `npm run shot -- /` uses Playwright Chromium (headless, SwiftShader WebGL)
  against a running `npm run dev`. It waits for `window.__mwReady === true`
  for up to 15 seconds after navigation, then captures the current viewport.
  Visual steps attach a screenshot comparison to their summary.
- `npm run gen` validates every model and the atlas. A failing model fails `dev`, `build` and `check`.
- `npm run build` checks the byte budgets (above). `npm run preview` serves the
  export on the LAN, and `/?stats` adds a frame readout (fps, worst frame,
  draws, triangles, tier, camera, buffer size) for checks on real devices.

## Decisions

Deliberate choices. Change them here first if you change your mind.

| # | Decision | Why |
|---|---|---|
| D121 | **Host on the existing Netlify site, `gasparbonari.netlify.app`** (owner, 2026-12-18; was Cloudflare Pages). The repo replaces the old portfolio on the same site, and `netlify.toml` sets the build and the site URL. | The address is already on the CV and in links sent to recruiters, so keeping it means no broken links and no CV change just for the URL. The site is a static export, so every free host serves it equally well and Vercel's or Cloudflare's extras add nothing. D4 still holds: switching later is one variable and one config file. |
| D120 | **About names the current employer only** (owner, 2026-12-18). A "Currently" fact in About's at-a-glance card, from `profile.facts`, names OpenIIoT & Aivhy. There is no "Previously" line, and D91 stands: no Experience section, and the CV carries the work history. | The owner wants the current company on the page, in the panel and in search results without bringing back a work history. A fact needs no new type or component. |
| D119 | **Easter eggs show a note and may play an effect; the note text is content** (10.8). An egg binding is `{ label, note?, effect? }` beside panels and games. Notes live in `content/easterEggs.ts` and show in `ui/EggNote`, outside the step's listed files. The world sees note ids through `state/interactionStore` types only. | Notes are words on screen, so they are HTML (art rule 5) and belong with the other text in `content/`. Their ids keep the world from importing content values, as with section ids. A note card, unlike a panel, leaves the player walking, and the eggs reveal nothing the portfolio needs. |
| D118 | **Weather is a seeded cycle per visit, with no setting** (10.4). Each visit draws its own seed and opens clear, so the island first looks like the references; overcast is a post grade and rain rides the ambient sprite batch. | Real local weather would need a network service, which a static site and its visitors' privacy rule out. A setting would add a choice few visitors want; the cycle is slow enough to read as weather rather than an effect. Grading in post and drawing rain in the existing batch adds no draws or recompiles. |
| D117 | **Night lamps are deferred in the post pass, not three.js point lights** (10.3). Light sources come from the emissive geometry itself. The four nearest the camera's focus light every face, and all sixteen nearest pool on the ground, computed from the depth and normal buffers inside the night filter. | The toon ramp ignores light colour and the night filter is a post step, so real point lights would barely show through it, add a per-fragment cost to every world material by day, and force recompiles. In post they cost one loop per buffer pixel only at night, add no draws, and a new emissive model lights itself. |
| D116 | **Games on their own stage keep golden hour** (10.2). The pipeline grades a stage with `goldenHour`, whatever the island's time of day. In-place games (surfing) follow the island. | The snowboard run draws its own golden-hour sky and sun. A night filter over them would mismatch, and the games are reviewed at golden hour. |
| D115 | **Night is a post-pass filter, not a dark light rig** (10.1). The world material's toon ramp uses only the light's brightness, so a dim moon alone would just put everything in the shaded band at 70% of albedo. At night, the post pass desaturates every non-emissive pixel, shifts it toward `night_3`'s hue and scales it, before glow is added. Windows, flames and their glow keep their warm colour. The sky, clouds and fog are chosen in the `night` ramp and pass through the same filter, so the horizon stays continuous. The shared island materials retint in place, so a preset never rebuilds the locations. | One filter darkens every shader the same way: the world material, water, river, sprites and sky. Emissive pixels are already marked for the glow pass, and the same mark keeps lights bright for 10.3. |
| D114 | **Surfing takes over the explorer and uses the existing Explore camera** (9.3). The ocean fills the patch before the surfer steps, height is sampled on the rendered triangles, and flow uses the shared break model. The shortboard's `pick_surfboard` ranges collapse in the outdoor batch while the board is carried. | This keeps the board on the visible surface at every tier and preserves the single outdoor draw. The same transform and model are available to the colour, depth and shadow passes. |
| D113 | **Surf poses are game data with their own surf frame** (9.2b). They live in `games/surf/poses.ts`, not `world/player/poses/`, like the snowboard poses (D109), and the lab previews them. A key places the rider's root, the joints and the board in one frame at the water surface, plus an optional tilt that leans board and rider together. Rotations apply yaw, pitch, then roll (Euler `YXZ`). `board_surf`'s origin is at its fin tips, 7.5 cm under the bottom, so it passes the ground-origin check. A floating board sits 12 cm below the surface. | Paddling, duck-diving and wipeouts move the board against the rider, so one body offset is not enough. With three's default `XYZ`, a pitched and yawed body pitched about the world axis instead of its own. The fins stay below the board in every pose. |
| D112 | **The surf break is a pure function of time, drawn by the CPU into a patch of the ocean mesh** (9.1). The bar line sets where each column of a set wave breaks, so the peel speed is data. Depth-limited breaking handles small waves and the channel. The ocean mesh carries a fixed patch grid whose `surf` attribute is refilled each frame. It overlaps the coarse plane by a flat 1 m ring instead of stitching to it. | The game needs exact answers about the waves the visitor sees, and one TypeScript model gives both without a GLSL copy to keep in step. Breaking by depth alone let the beach shelf close waves out along its whole edge. A data-driven bar line keeps the ride tunable and the bathymetry matching it. The fill touches about 10k vertices for a few waves a frame, and the overlap avoids T-junction cracks without stitching code. The patch costs no draw. It adds about 21k triangles on Medium and High and 8k on Low. |
| D111 | **Surfing is a free ride in place on the island's sea, and the world script cap becomes a tripwire** (owner, 2026-12-13). A pure surf-break model in `world/water` drives the ocean's waves for everyone and the surf game's physics. The surf chunk still loads only when the board is picked up. It mounts in the island scene with the Explore camera instead of swapping stages. There is no countdown or result card: each wave scores, the record is the best wave, and Back to the beach leaves at any time. The world script cap rises from 265,000 to 300,000 bytes. Later steps may raise it again when they need to, recording the size, and trimming waits until the owner finds that load time hurts the experience. Amends SPEC §8's "each game runs in its own scene" for surfing, and D83. | Paddling out, duck-diving and reading sets only make sense if the waves are the ones you see from the beach. The sea has to show them before any game code loads, so the break lives in the world chunk, which had 212 bytes left. The owner prefers to judge the byte budget by experience rather than hold every step to a fixed cap. Frame rate, draw and triangle budgets are unchanged. |
| D110 | **Chairlift motion updates a range of the outdoor mesh** (10.5, brought forward at the owner's request). A closed rope path includes the sagged runs and both bullwheel turns. The eleven upright chairs circulate at 1.65 m/s. Only their positions and normals upload after the initial mesh. | The existing draw covers moving chairs in both colour and shadow on WebGL2, including browsers without `WEBGL_multi_draw`. Static vertex ranges keep the outdoor interaction anchors addressable. |
| D109 | **Authoring uses the game's pure snowboard data** (8.6). The development lab previews the pose definitions from `games/snowboard/poses.ts`, and the kicker generator and manifest take their profiles and dimensions from `games/snowboard/kickerProfile.ts`. | The production island ships neither the snowboard poses nor ramp physics. The lab and model generator stay in sync with what the player rides. |
| D108 | **The snowboard and its rider share an outer transform** (8.4c). The board sits beside the skinned mesh, facing the rider's +X, and both follow the board tilt. The outfit reuses the exploration rig. | Moving the character's root to bend the knees leaves the board and both bindings in place. |
| D107 | **Games take world code from a `gameKit` prop, never from imports** (8.3). `world/gameKit.ts` collects what games use from the world chunk (R3F's `useThree`, the stage hooks, a few three.js classes, `Sky`, `Sun`, the preset, the atlas and the world material) and `WorldCanvas` hands it to the lazy `GameScene`. Game code imports only types from `world/`, three and R3F, which ESLint enforces for `src/games/**`. The game stage is a child scene marked by a `StageScope` context rather than an R3F portal. The `?stats` readout gets R3F the same way, so it is a lazy chunk again. A kit entry costs a few bytes; prefer values the world already ships. | When a lazy chunk imports a module the world chunk also holds, Turbopack splits the world chunk around the shared modules even though the lazy chunk never fetches them again, and the split chunks compress worse. Importing three, R3F and the world's sky, sun and material from the game cost every visitor 5,952 gzipped bytes; no `turbopackChunking` setting merged them back. R3F's `createPortal` cost about 470 bytes, so a context-scoped stage replaced it. |
| D105 | **The island's sound is synthesised, not recorded** (7d.10). `soundEngine.ts` builds the sea from looping brown noise under a lowpass that opens as each wave swells, and the wind from white noise through a band that gusts. Footstep sounds were tried and dropped by the owner. `Soundscape` imports it only while the stored `sound` setting is on, so it is a separate chunk of about 1 KB with its own budget line, and no audio file exists. Levels follow the player's height, sections over the island duck it to 40%, and a hidden tab suspends it. Amends the 7d.10 plan of CC0 files through the asset pipeline. Birds, crickets and the campfire (10.7) are synthesised the same way: bird phrases are short scheduled sine sweeps, and the cricket chorus and the fire's crackle are buffers filled once when sound starts, looping without a seam. | A few seconds of recorded sea and wind loops cost hundreds of kilobytes even compressed, need a licence check each, and Node has no encoder without a new dependency. Noise shaped in real time costs no download until the visitor asks for sound, never repeats audibly, and can follow where the player stands. Recordings can replace any layer later through the same switch. |
| D106 | **Signpost boards carry painted names** (7d.11). Each board in `islandDef.signposts` names its trail and a label. The generator letters the label in dark `wood_0` capitals from a 3 × 5-texel pixel font (M and N wider, I one texel), one texel per sixteenth of a metre, as flat quads 4 mm proud of both faces, mirrored on the back so it reads the right way. Runs repeated down a glyph merge into one quad. Boards grow to fit their names and are now 7 texels tall, 0.5 m apart, on a 2.4 m post. Amends ART_DIRECTION's "no lettering" for signposts and narrows hard rule 5 for in-world signs: a few place names painted on a model are world art, like the wall map, and repeat names already in HTML (the pins and the menu), so nothing depends on reading them. | Names have to keep the 16-texel grid to read in the diorama at its nearest zoom on Medium, where one buffer pixel is a sixteenth of a metre. That sets the five-texel letter height and makes Lighthouse a 2.7 m board. An HTML label would float above the post and break the diorama look; a texture would need a second material. The quads stay closer than the outline pass inks, so the letters get no outline. |
| D104 | **The About portrait is a still of the island character** (7d.5a, owner choice, 2026-12-10). A 48 × 48 transparent PNG is rendered in the browser from `character.glb`, the atlas and golden-hour light, with the relaxed expression, in three-quarter view from mid-chest up. It's committed in `public/content/` and drawn at 3× on phones and 4× from 640 px, with pixelated scaling. The render script sits in the git-ignored `art/build/about-portrait/`, like the loader sprite's (D102). | The owner chose the character over a photo. A still costs 2.2 KB and no world code, and it renders on the content page without JavaScript. |
| D103 | **Overview pins choose where Explore lands** (7d.1, owner request, 2026-12-10; amends D84). Pins over five landmarks show on the landing overview. Choosing one starts the normal arrival with the player moved to that place, so the flight is unchanged. The menu, View portfolio and `?s=` still open panels without travel, and pins open no panels. | Visitors see what the island holds before they commit to exploring, as in `landing-concept`. Reusing the arrival with a different spawn costs a few hundred bytes of world code and no camera changes. Phase 8's map mode can reuse the pins. |
| D102 | **Animate a pre-rendered character in the island loading view** (7c.7a, owner request). Render a standing wave with the character atlas and warm lighting. Animate the PNG with CSS and report the highest asset progress until the first world frame. | A lightweight sprite can be shown while the world renderer starts. The loading view leaves the portfolio actions available and honours reduced motion. |
| D101 | **Separate settings from the controls reference** (7c.7a, owner request). The Settings dialog groups display preferences, gives Lite mode its own switch, and puts the input reference in an expandable guide. The title and Close share a sticky header. | Frequently changed settings fit at a glance and both camera guides remain available on demand. |
| D100 | **Put the island view controls behind a single Camera button** (7c.7a, owner request). The button sits beside Settings on wide screens and above the touch controls on tall phones. It opens a non-modal disclosure. Escape, moving focus out, or clicking elsewhere closes it. Keyboard shortcuts and direct gestures keep working independently. | Camera adjustments stay available on every input type while the HUD leaves more of the world visible. |
| D99 | **Show the brief controls hint after each arrival** (7c.7a, owner request). The hint runs on the landed stage, uses stacked WASD keys on desktop and a gesture guide on touch, and expires after eight seconds. Skipping and reduced-motion arrivals use the same path. | Landing is the first moment the visitor can move. A short reminder at that point works on return visits and after a skipped flight. |
| D98 | **Style native dialogs with the landing palette** (7c.7a, owner request). Dialogs fit their content within the viewport and scroll internally below a sticky Close control. Contact, CV and Settings use a narrower frame. Shared sections use panel-scoped colours, while content pages use the field-journal styling. | The popup matches the site shell, keeps dismissal reachable during long reads and gives short sections a frame suited to their content. |
| D97 | **Use an ocean-blue landing and compact exploration HUD** (7c.7a, owner references). The landing grid gives the live island a measured frame beside the hero or above it on narrow screens. On Explore, the header becomes a disclosure. The controls hint appears after landing. | The first screen gives the live island more space while keeping portfolio navigation in view. Exploration keeps the section links within one click or tap on Menu. |
| D96 | **Paint Europe on the cabin world map, except Russia** (7c.6i, owner request). European country outlines join the `roof_2` list in D88. Russia uses `sand_2`. | The owner wants Europe to use the same terracotta as the other painted regions. |
| D95 | **Remove the decorative compass from the island HUD** (7c.6f, owner request). | The compass was the only consumer of the published Explore heading. The camera keeps its yaw in the orbit rig. |
| D94 | **Bind the facial expressions to the head and draw the face that matches the pose** (7c.6c). Relaxed is the default, including while running, and the interact clip uses a grin. The lab can also preview the focused face. | Each face can have its own outline and triangle count. Updating the end of the index buffer preserves the single skinned draw in the scene, shadow and player depth passes. |
| D93 | **Auto starts at High on fine pointers** (owner, 2026-12-09); touch devices still start at Low. | High differs from Medium only by Explore's 120 m fog distance and the water swell. Auto reached High only at 75 FPS, which 60 Hz screens never report, so almost every desktop stayed on Medium. A desktop that can't hold 55 FPS drops to Medium after its first 10 s sample, and that downshift caps the session. |
| D92 | **Explore is the default camera** (owner, 2026-12-09). New visitors land in Explore through the D87 descent, and the diorama is one press of V away. Settings stored before this move to Explore once (store version 1, `migrateSettings`). Supersedes D21's default. | The owner wants the video-game feel first. Version 0 wrote `diorama` on every first visit, so a saved diorama wasn't a choice; a diorama chosen after the change is kept. |
| D91 | **No Experience section; the notebook opens About** (owner, 2026-12-09). `content/experience.ts`, `/experience`, its panel, menu entry and `ExperienceSection` are gone, and the CV carries the work history. The coffee-table notebook opens About, and the photo frames lose their `ix_photo_frames` anchor and become decoration. | The owner wants a shorter portfolio. Each section travels to one object in the cabin, so About moves from the frames to the notebook instead of being opened by both. |
| D90 | **Summit weather: snowing clouds at the top of the horn, drawn as ambient sprites** (7c.6b; owner, 2026-12-09: snow comes only from the clouds). Five clouds ring the upper horn with its tip above them. Each drops flakes from its base onto the slope beneath, about 40 per cloud. The 7b.6 snowfall over the whole mantle and the crest streaks are gone. Clouds are drawn 10 m nearer the camera along their view ray, grow and shrink instead of dithering, and don't fade with distance in Explore. | Snow with no cloud above it read as dust or smoke around the peak. They add no draw: the ambient batch already covers the island. A scrolling snow shaft under each cloud turned into dithered blocks up close, so flakes alone carry the snowfall (owner). A flat billboard hugging a narrow spire is cut by its slopes from some side. Pulling it nearer along the view ray keeps its size and screen position while the horn behind no longer hides it. A dithered cloud looked like a screen of dots. |
| D89 | **No spindrift plume on the summit** (owner, 2026-12-09). The eight `wisp` sprites (kind 5) are gone, with their motion, test and shader branch. The falling flakes stay. Summit clouds and blowing snow replace it in 7c.6b (D90). | Wisps used the chimney smoke's puff, rose off the horn and read as a volcano's smoke. |
| D88 | **The cabin world map returns, painted with Asia without Russia, South America and Canada** (owner, 2026-12-09). The `world_map` generator rasterises `art/maps/world.svg` (Natural Earth, public domain) onto 7.5° cells. Samples vote by colour, so neighbouring painted countries add up, and a painted country too thin for a cell (Japan, Taiwan) colours the sea cell at its position. The painted list lives in the generator, not in `content/`: the map is decoration with no `ix_*` anchor, panel or route, and it says nothing about why those regions are painted. The SVG lives in `art/` because nothing serves it. Generators reading it is the one exception to importing only `art/lib/mw`. Supersedes D80. | The owner wants the wall map back with those regions painted. Keeping it as decoration publishes no list, places or dates. Voting by colour keeps the painted regions whole at 1/32 m per cell, where the old vote by country lost Japan, Korea and Thailand. |
| D87 | **With Explore saved, the arrival flight continues into the Explore camera** (owner, 2026-12-09). It runs 3.0 s as one eased move: the orthographic zoom hands over to a perspective telephoto that matches the diorama frame, which widens to 50° and dollies onto the Explore pose. | The owner wanted the cinematic move to follow through to the third-person camera rather than land on the diorama and dissolve. A 0.5° lens at the diorama frame height differs from orthographic by under 2 % across ±30 m of depth, and matching zoom rates at the split keeps the move from stopping. |
| D86 | **The cabin marker is a pinned paper label over the door, with no off-screen indicator** (7c.5; owner removed the edge chips, 2026-12-09). The wood pushpin holds the label, and a stepped paper tail points down at the `fx_door` anchor. When the door is off screen, behind the Explore camera or under the controls, the label hides. | The owner asked to remove the edge chips. The cabin is easy to find from the beach path, the menu reaches every section, and the label is enough once the cabin is in view. |
| D85 | **Compact layouts place the controls hint under Settings, and the hint hides while the Prompt is up** (7c.4). On fine pointers above 900 px it sits bottom centre. The touch line for Explore says "Drag the right side to look around". | On coarse pointers and narrow screens the camera buttons and joystick fill the bottom, and the wrapped menu's height varies, so the hint follows the layout's flow. The Prompt follows objects anywhere on screen, and it already names its key. A right-side drag orbits in Explore. |
| D84 | **Reuse the arrival overview and pins for map mode** (owner, 2026-12-09; D103 and 8.9). While exploring, Map and M fly up to the overview. Choosing a pin flies to that landmark, and Esc or Map returns to the current spot. The ski lift pin marks the snowboard entrance. Menu links open panels over the overview without travel, both on the landing and in map mode. | Visitors can jump to an island landmark while exploring and open the portfolio from either overview. |
| D83 | **Raise the world script cap to 265,000 gzipped bytes in 7c.0** (owner, 2026-12-09). Trimming brought the export from 259,262 to 258,715 bytes. The old cap left 1,285 bytes, a shortfall of 2,715 bytes against the 4,000-byte target. The new cap leaves 6,285 bytes and amends D61. | The overview path, flight, heading and marker projection are estimated at 2–3 KB, and Phase 8 still needs room for its loader. |
| D82 | **The overview behind the hero renders at 30 fps** (owner, 2026-12-09) on Medium and High, through demand frames on a timer. Low and reduced motion render one still frame. Panels, dialogs and hidden tabs keep zero steady-state draws, and the overview never feeds the Auto sample. Replaces the single still frame behind the hero measured in 6.2. | Water, smoke and wildlife show movement on the map. Rendering half as often reduces GPU use for visitors who only read the hero. |
| D81 | **Home opens on the whole-island overview and a smooth flight lands on the character** (owner, 2026-12-09). The overview uses a fitted, fractional pixels-per-unit at the integer blit scale. The 2 s flight starts at the same camera-space framing in the play buffer and interpolates pixels per unit with snapping off. Snapping resumes on the last flight frame. Reduced motion cuts. | Continuous zoom reads as one camera move. Using the play buffer throughout lets the snapped endpoint share the landing's pixel scale. Stepped zooms with dissolves were rejected as choppy for a large scale change. |
| D80 | *(Superseded by D88.)* **Remove the world map and the countries visited** (owner, 2026-12-08). The owner does not want to share the countries he has visited. `content/travel.ts`, the `world-map` close-up panel and `?s=world-map`, the Natural Earth SVG and the wall map's rasteriser are gone. An empty `wall_frame` hangs where the map was, with no `ix_*` anchor. Supersedes D66. | Personal travel information stays private. Keeping the frame preserves the wall's composition against the reference without publishing anything. |
| D79 | **Wildlife uses authored resting points and refuges, with a separate range per animal.** Crabs retreat into the surf, deer gallop toward groves by the river, goats leap between mountain ledges, and dolphins follow separate south and east offshore circuits at a fixed depth with a breach arc. | The resting points keep the wildlife clear of props and make it visible while exploring. Separate ranges keep animals apart even when fleeing. Low keeps six animals to fit within 60 draws on the WebGL fallback. |
| D78 | **Fauna shares a `BatchedMesh` with one geometry per pose.** Land animals follow the rendered terrain and use 10 fps transforms and geometry swaps. The batch culls per animal, receives shadows and contributes no shadow draw. On WebGL without `WEBGL_multi_draw`, Three submits each visible animal separately. | Independent pose geometry lets each species change silhouette without rigging. The fallback stays within the tier budgets for the beach preview. The system uses 5,780 bytes of the remaining world script headroom, with 1,529 bytes left under the 260 KB cap. |
| D77 | **Trail structures are declared on the trails and generated from the terrain.** A trail lists its flights (`steps`) and sets `fenceDrop`, and `signposts` name the trails they point along. The headland steps became the headland trail's flight, so `headlandSteps.ts` and `headland_steps` became `trailSteps.ts` and `trail_steps`. One fence model per fenced trail holds all its runs. | Hard rule 6: a new flight, fence or signpost is data. Deriving treads, fence runs and board angles from the same baked field and trail data keeps the generator and the runtime in step, as for the lift (D69). Fence runs depend on the terrain, but the scene loads its model files before the bake, so it needs a name that the data alone gives. |
| D76 | **Trail-side flowers are a scatter model, not outdoor merged props.** `meadow_flowers` joins `scatterModels`, and `pathEdges.ts` places it with the tufts and pebbles. | The phase rule puts static props in the outdoor merged draw, but flowers are vegetation: in the scatter batches they sway with the wind and thin by rank on Low like the tufts. 7b.9's meadow flower patches reuse the same batch, so the one draw is paid once. |
| D75 | **The outdoor merged props get their own WorldMaterial.** It differs only in `dustLine`, which snows shingle faces above the snow line. The player and the other models keep the shared material. | Dusting keyed on world height would also snow the player's head on the summit. A second material costs one shader program and no draw, since the outdoor props are already their own draw. |
| D74 | **7b.0 choices, made by the agent at the owner's request.** The peak carries a snow mantle over its top third (snow line near 30 m). Wildlife is crabs, rabbits, deer, mountain goats and dolphins, one zone each, animated by per-instance transforms and stepped pose frames swapped at the 10 fps sprite rate. No pets at the cabin. Medium draws the full scatter. | The mantle matches `island-overview`. Each species has its own zone and a silhouette and colour that read at game scale, and dolphins give the sea life in Explore. Stepped frames match the pixel sprites and need no skinning, keeping the fauna code small. A pet would claim a fact about the owner (Hard rule 4). The D72 stress test shows Medium can afford High's density. |
| D73 | **Polish the island before the games (Phase 7b).** The peak, snow, coast, paths and vegetation density get a pass against `island-overview`, and wildlife arrives before Phase 8. Each change stays data in `islandDef`, the terrain shader, scatter layers and `layout/world.ts`. Sprite life joins the shared ambient draw, static props join the outdoor merged draw, and 3D animals share one fauna batch with pure, tested behaviour. | SPEC §3: polish before breadth. A review of the four overviews and Explore found the peak small and mostly bare rock, the snow a thin flat cone, a wide brown rim along the coast, uniform path ribbons, evenly spaced lone trees, and no life away from the cabin. |
| D72 | **Draw and triangle budgets are set per quality tier, from measurement.** Medium and High: ≤ 120 draws and ≤ 500k triangles. Low: ≤ 60 draws and ≤ 200k triangles until a phone is measured (7.12). Both are whole-frame counts in the worst-case views. | A stress test on the target laptop iGPU (Performance budgets) drew today's island in 2.5 ms. 635k triangles and 167 draws took 4.6 ms, and with vsync on dropped no frames. Low-res rendering keeps per-pixel cost small, so geometry is cheap. The new limits sit below that measured point, at about a quarter of a 60 fps frame. Phone GPUs are weaker and unmeasured, so Low keeps the old limits. Supersedes the single Medium limits of 60 draws and 200k triangles. |
| D71 | **Read model GLBs with our own reader, not three's GLTFLoader** (7.11). `world/assets/glb.ts` supports what `build-assets` writes: one scene of nodes with TRS and extras, one triangle primitive per mesh, KHR_mesh_quantization and EXT_meshopt_compression without filters. It throws on anything else. `gen` runs it on every model, and a test compares its output with GLTFLoader's for every generated model (tree, names, transforms, extras, attributes, index and bounds). Root nodes keep their authored names, where GLTFLoader renamed them `<name>_1`. Supersedes D43's use of the Three.js loader. The dev lab still uses drei's `useGLTF`. | The world scripts were 2 bytes under their 260 KB budget before Phase 8. GLTFLoader is a general loader of 12.8 KB gzipped, and it kept three's animation, skinning and texture-loader classes in the bundle. The reader is about 2 KB and freed 15.7 KB without raising the budget. Every model comes from our own pipeline, so the narrow format is guaranteed and checked at build time. |
| D70 | **Explore raises the camera before it turns it, and turns go through the orbit.** When walls or furniture cut the arm short, the camera first tries steeper pitches (45°, 60°, 75°, 85°) at the same heading, eased up quickly and back down slowly. It keeps a shortened arm at that heading while the arm is at least half the minimum. Only when the player is boxed in at every tilt does it turn, and the turn is committed to the orbit once it has settled. | Movement follows the camera's real heading. The old escape placed the camera at a turned angle for one frame without changing the orbit, so in the cabin it flipped by 45–180° between frames and turned the held direction under the player, which moved them into a different escape. Raising the camera keeps the movement axes. The room's camera bounds also leave out the merged exterior props, whose box reached 2.5 m into the room's front-right corner and the doorway, and the arm eases back out at a third of the outdoor rate indoors. |
| D69 | **The ski lift line is computed from the terrain and merged into the outdoor draw.** `skiLift.ts` lays out the stations on the `liftBase` and new `liftTop` flats, raises each pylon until the chairs clear the ground, sags every span by 8% of its length and spaces chairs by arc length. The manifest generates one pylon per computed height from the same layout. Cables are a 1 m piece placed and scaled per segment. Stations, pylons, chairs and cables join the outdoor merged draw, so the step adds no `SkiLift.tsx` component. The base station's `ix_ski_lift` anchor is reserved and unused until Phase 8. | Hand-set pylon heights put chairs into the concave upper slope, and the line would drift whenever the terrain changes. The island is at 58 of 60 draws, so the static lift must not add draws. Chairs and cables stay separate placed parts so that Phase 10 can animate them. |
| D68 | **Shape the peak in the height field and detail it with existing batches.** A spire raises the dome to 55 m, and noise-masked terraces cut cliff bands into its upper slopes. Crags are stretched boulder instances. Snow dusting on pines and rocks is a shader swap to a `pine_snow` tile, keyed on each instance's root height, instead of a snow-dusted model variant. The tree batch grid is offset so the peak's stands fill fewer cells. | The island had no draws to spare: a new rock or pine model would add a draw per batch cell. With these choices the overview went from 60 to 58 draws. Terraces on the 2 m grid read best from the low Explore angles. From the steep overview they read mainly through the green ledges, bare risers and crag silhouettes. |
| D67 | **The east headland is a raised knoll with terrain-derived steps, and the lighthouse beam joins the ambient batch.** The flatten zone rises 5 m above the end of the headland trail. The steps' tread profile is computed from the baked terrain and shared by the model generator (through manifest params) and the ground sampler. The lighthouse, cottage, fences and steps join the outdoor merged draw. The beam is a world-fixed sprite kind turned in 15° steps. Campsite placement is generalised into `locations/site.ts`. | The reference shows the lighthouse on a cliff top reached by stairs. Deriving the treads from the terrain keeps every riser under the player's 0.2 m step-up and the blocks flush with the slope, with no hand-tuned heights to drift when the terrain changes. The island is at its 60-draw budget, so the headland adds about 3,000 triangles and no draws. |
| D66 | *(Superseded by D80.)* **Remove the Life and Travel sections; the cabin world map shows the countries visited** (owner, 2026-12-06). The wall map is painted from `content/travel.ts` at build time, and interacting with it opens a close-up panel with the detailed map and a country list. The close-up has no route or menu entry, but `?s=world-map` opens it. The `world_map` generator reads the country SVG and the content list, an exception to generators importing only `art/lib/mw`. The campsite opens no panel. Supersedes D64. | The owner prefers the countries as a detail of the cabin rather than a portfolio section. At 1/32 m per cell the wall shows large countries, so the close-up carries the detail, and its list keeps it readable without the map. |
| D65 | **Campsite props join the outdoor merged draw, and the campfire's flames are ambient sprites.** The van, tent, fire, seats, crates and flowers merge with the beach gear and bridge into one static mesh. Flames and smoke join the chimney, butterfly and spray billboards. Shadow casting tests each placed model's bounds. | The island was at its 60-draw budget after 7.2. The campsite adds about 6,500 triangles and no draws. Embers and flames use the existing emissive glow, so the fire needs no light or extra pass. |
| D64 | *(Superseded by D66.)* **Travel paints visited countries; it lists no places or dates, and it opens from the campervan** (owner, 2026-12-05). The cabin's world map stays decoration. | The owner prefers not to publish where and when he travelled. The campsite stands for life outside work (SPEC) and the cabin for the professional portfolio. The menu and `/travel` reach the section before the campsite exists. |
| D63 | **Share the forest bridge's arch profile between the generator and runtime.** The deck replaces the ford's walkable ground. The bridge and beach gear share a static draw, with shadow culling against the two locations' individual bounds. | The landings, foot height and Explore clearance follow the same span. Individual shadow bounds prevent the empty space inside the merged mesh's bounding sphere from adding a draw in the wide island views. |
| D62 | **Plant river banks from the river data and add spray to the existing ambient batch.** Bank reeds, ferns and boulders are seeded placements of scatter models instead of hand-placed layout entries, and spray reuses the smoke puff in foam shades. | Any river gets matching banks without new layout data. The island had one draw to spare: rocks, bushes and grass reuse their batches, the spray shares the smoke and butterfly draw, and only the new reed model adds one. |
| D61 | **Raise the world chunk budget to 260 KB gzipped for Phase 7** (owner, 2026-12-05), counted in bytes at gzip level 9 over the world chunk and React's scheduler chunk. D83 raises the cap to 265,000 bytes after trimming leaves a 2,715-byte shortfall against 7c.0's headroom target. | The world reached 249,725 of 250,000 bytes at the end of Phase 6, and the river alone adds 2.2 KB. Phase 7 adds four locations and generalised interactions. Shader compaction (D58) already applies, and the extra 10 KB is still small next to three.js. |
| D60 | **Carve rivers into the height field and draw their water on the terrain grid.** A river is a polyline of surface, width and depth. The bake cuts the bed and builds banks with a level crest at least one grid cell wide. The water mesh reuses the grid vertices and diagonal, keeps triangles with a wet corner inside the banks, and shares the ocean's height texture and noise. Waterfalls are steep reaches, not separate meshes. Ground samples carry the river surface for the wading rule. | Matching triangulation makes the terrain hide every water edge without clipping or z-fighting, which a free ribbon could not guarantee on a 2 m grid. One mesh and one draw cover the river, waterfall and plunge pool, and the course stays data in `islandDef`. |
| D59 | **Render on demand behind the hero, behind dialogs and while hidden.** Visible menu travel and dissolves request frames until they finish. After context loss keep the canvas and release the scene, then rebuild it when WebGL is restored. Auto starts from the primary pointer type and uses sustained frame rate to change tiers. | This cuts idle GPU work, preserves the menu flight and avoids retrying a tier that missed its frame-rate threshold. Recreating the scene lets its GPU resources be released while the context is lost, and keeps portfolio access independent of recovery. |
| D58 | **Batch procedural 2D cabin sprites and compact world shader source in production.** The sprite shapes sample the existing atlas, and the production loader strips standalone comments and leading whitespace while preserving GLSL line breaks. | Smoke and butterflies share one draw and require no new texture or model. The shader sources stay readable in the repository while the exported world stays within its JavaScript budget. |
| D57 | **Build doorway headers only from meshes that reach above the opening.** Give the open door leaf tighter camera padding. | A header on the low wall base produced an inverted box, and the padded angled leaf extended into the walking path. Correcting both lets Explore shorten its arm through the doorway while keeping its heading. |
| D56 | **Compare scene depth with the nearest posed player depth.** Draw the live skinned mesh once into a separate low-resolution depth target and composite the silhouette in the existing post pass. Compile the diorama lab's placeholder sky shader and uniforms only in development. | The nearest player surface prevents hidden limbs from drawing through the visible character. Opaque, wind-swayed and fading geometry all use their rasterised coverage, and the extra draw and production bundle stay within budget. |
| D55 | **Use object anchors for menu travel.** A home menu click opens the panel immediately. When the island is ready, the camera flies to the matching `ix_*` anchor and the player travels to the authored stand point. Section panels temporarily use diorama and restore the active camera on close. The development preview's camera and render settings are stripped from the production canvas. | The menu stays usable during loading and in Lite mode. Existing anchors, floor data and collision checks guide the trip. The preview code stays out of the deferred world budget. |
| D54 | **Play the interaction pose before opening its panel.** The panel opens on the reach's touch frame, or three typing frames after sitting, about 0.4–0.9 s after arrival. The seated player stays at the desk after the panel closes. Seats are `spawn_seat` and `spawn_seat_stand` anchors on the furnishing, bound to interactables by the layout's `seats` map. The chibi hops onto the 0.78 m chair, and the sit pose is tuned to that seat height. | The panel is a near-fullscreen modal, so a pose played behind it would never be seen. Reusing the `spawn_` prefix needs no validator or parser change. |
| D53 | **Pick cabin furniture in the merged mesh and search the cabin floor only when a straight approach is blocked.** Use the transformed anchors for proximity and the furniture bounds for the HTML prompt. | The open door and lounge furniture can block direct approaches. Reusing the cabin geometry and colliders keeps the walk predictable with zero extra render passes. |
| D1 | **Default camera: orthographic dimetric (yaw 45°, elevation 30°)**, preset-driven, with **four 90° views** (D20) and an optional third-person explore mode (D21) | Exact 2:1 pixel lines and visible depth in every view. |
| D2 | **Character: custom segmented (rigid-part) 3D model**, poses in TypeScript at 12 fps stepped | Each part gets one joint weight at runtime, avoiding weight painting and rig retargeting. The pixel pipeline renders the character from any angle. |
| D3 | **3D models are TypeScript generators** (`art/models`, helper lib `art/lib/mw`) written by coding agents (Codex, Claude Code) or by hand. No Blender required. Hand-made or third-party glTF comes in through `importGltf` + `remapToPalette`. ChatGPT only for concept art. (Revised 2026-12-02: was Blender Python scripts.) | Same language and toolchain as the app, runs anywhere (including cloud agents and the host's build), type-checked palette names, reproducible, diffable, parametric and validated. The build uses ES modules for three.js in Node. |
| D4 | **Free hosting and free (sub)domain**. Site URL in `NEXT_PUBLIC_SITE_URL`. | €0 budget. Switching later is one variable. |
| D5 | **All projects presented equally**, no featured tier | Owner decision. |
| D6 | **Render low-res, snap the ortho camera, and upscale with nearest filtering.** Round the blit origin to a device pixel after applying the snap remainder. | Static scenery keeps its pixel pattern during a pan. Scene shading and post use about 1/s² of the native pixels, followed by one fullscreen blit. |
| D7 | **One atlas + one WorldMaterial; two UV sets (in-cell + cell origin)** | Style cohesion by construction, merged draw calls, repeating tiles without separate textures. |
| D8 | **No Rapier**: height field + 2D colliders | ~1.5 MB of WASM saved. Deterministic and testable. Walking doesn't need rigid bodies. |
| D9 | **No GSAP, no react-postprocessing** | Damping covers camera motion and CSS covers UI. One custom post pass instead of a composer. |
| D10 | **Static export; world only on `/`; panels via `?s=` + `replaceState`** instead of intercepting routes | Works on any static host. Intercepting/parallel routes add complexity with unclear static-export support. Content pages stay plain and fast. |
| D11 | **Write outline normals and light with WebGL2 MRT.** Attach an RGBA8 data texture alongside scene colour. Originally enabled on medium and high, extended to low by D31. | Chromium/SwiftShader rendered the four lab scene draws once with both outputs active. The lab grid also writes a second output with a zero-alpha opt-out, as WebGL2 requires every draw in the scene pass to supply both outputs. |
| D12 | **Content as typed TS data**, no MDX | Same data renders in pages and panels. Schema-checked. One less dependency. |
| D13 | **Procedural terrain from a TS definition**, not a painted heightmap | Agent-editable, deterministic, no binary sources. The same height field drives the mesh, collision, scatter and water depth. |
| D14 | **Water depth from a baked height texture**, not the depth buffer | Avoids a depth-texture pass. Shoreline foam is exact. |
| D15 | **Generated assets are not committed**: `npm run gen` runs before `dev` and `build`, output in git-ignored `public/assets/gen/` | No tooling beyond npm, so the host can build them. Assets can never drift from source, and review happens on the generator diff. |
| D16 | **Mini-games are separate scenes** entered from the island | An island-scale slope or wave gives a few seconds of play. Rules stay out of the world. |
| D17 | **Volcanic island with altitude biomes** | Makes the beach and the snowy peak coherent on one island. The biome shader colours by height. |
| D18 | **Agent instructions live in the repository.** Next.js-managed guidance and upgrade reminders are disabled. | Keep `AGENTS.md` under owner control and use the roadmap for updates. |
| D19 | **Quantise positions and normals only** before meshopt. Keep both atlas UV sets as authored floats. | Cell IDs are exact integers and in-cell coordinates repeat in metres. The texture-free world material has no texture transform to undo UV quantisation. [glTF Transform quantise options](https://gltf-transform.dev/modules/functions/functions/quantize) |
| D20 | **Diorama mode: 90° rotation steps and one zoom-out step** (owner, 2026-12-02; free third-person added as a separate mode by D21). Every model is finished on all four sides. Cutaway walls are chosen by view direction. | Better browsing (look behind buildings, see more of the island) while keeping crisp pixels: a free or perspective camera brings back shimmer, needs camera controls that are awkward on touch, gets blocked by trees and walls, and breaks the diorama overview. Decided before most models exist, so "all sides finished" costs little now. |
| D21 | *(Default superseded by D92.)* **Two camera modes: `diorama` (default) and `explore` (third-person)** (owner, 2026-12-02) | The owner wants a video-game feel. Diorama stays the default for the crisp pixel-art look, the 30-second visitor and menu travel. Explore adds free third-person walking through the same low-res pipeline, with distance detail fade and fog. D50 extends it to interiors. |
| D22 | **Register `/lab` only in development** using `page.dev.tsx`. The dev page mounts the client-only lab via `LabMount`. | Static hosts determine HTTP status from the exported files. Omitting the route gives `/lab` a 404 and keeps the model viewer out of the shipped bundle. |
| D23 | **Use an atlas swatch for WorldMaterial fog colour.** Three's scene fog controls distance, and WorldMaterial controls colour and height fade. | Fog shares the palette and blends with the surface colour in linear space before output. |
| D24 | **Keep React Three Fiber 9 for WorldMaterial.** Its canvas startup emits the existing `THREE.Clock` deprecation. | The material step checks for shader diagnostics and new console warnings. The canvas warning comes from React Three Fiber itself. [Upstream issue](https://github.com/pmndrs/react-three-fiber/issues/3741) |
| D25 | **Anchor sun shadow texels in world space.** Shadow coverage follows the camera rig's focus, including when the lab pans. | Whole-texel movement in light space keeps hard shadow edges stable as the camera moves. |
| D26 | **Fit the lab ground and unit grid to the model's rotating footprint**, with a 4 × 4 m minimum. | The original bench-sized plane hid beneath larger models. Fitting the plane shows the ground contact and cast shadows across the four views. |
| D52 | **Keep the bottom log course of cut walls and turn the porch boards** (owner feedback, 2026-12-04). Faded walls leave a one-course stub with the door gap, and porch planks run along the front wall, crossing the interior floor boards at the threshold. | With both near walls removed, the shared deck made porch props and interior furniture look like one space. A low stub marks the boundary without hiding the floor. |
| D51 | **Grow the cabin to 11 × 8 m with nine log courses** (owner, 2026-12-04). The cabin sits 1.2 m behind the plateau centre so its porch, steps and trail-side props keep their positions. On screens too narrow for the room, the interior lens follows the player toward the room's edges. | The 7.6 × 5.6 m room left no space for new objects, and the indoor explore camera pressed against the walls. Doubling the floor area keeps the building within its budget and on its plateau. |
| D50 | **Support both camera modes inside the cabin** (owner, 2026-12-04). Explore uses shorter camera arms indoors, with the same cutaway and clearance from the open door and solid furniture. | The player can enter and leave at ground level with the same controls and camera choice. |
| D49 | **Use one cabin mesh for the shell, exterior props and furnishings.** Tagged vertex ranges dither the roof, the two near walls and mounted art in the colour and shadow passes. Fade foreground scatter along the room sightline in diorama. Centre the interior diorama on the room and apply the zoom boost at the exterior render resolution. | Continuous walking uses the authored doorway and furniture footprints. The room reads from all four angles, receives finer detail as the camera steps closer, and stays within the render budgets. |
| D48 | **Review the furniture in `/lab?scene=cabin-interior`.** Use the cabin's floor and rear walls with a shared cabin-local furniture layout. The lab swaps the visible walls and mounted art on quarter turns. The room and model turntables use the page background to keep glow on emissive surfaces. | The room can be reviewed at play scale before 5.2 adds in-game placement, camera transitions and cutaways. |
| D47 | **On home, wait for a paint and an idle callback before probing WebGL2 and importing the world.** Check saved Lite mode before scheduling and again before loading. Show asset progress until the first frame enables Explore. Context loss returns to the hero while the browser restores WebGL (D59). Turning Lite mode on and back off also starts a fresh attempt. | The portfolio is usable while the island loads, and Lite mode skips the renderer and assets on entry. The lab remains an immediate diagnostic entry point. |
| D46 | **Panels are a native modal `<dialog>`.** The browser makes the page inert and reports Esc. A small Tab handler wraps focus at the ends, and focus returns to the opener on close. The panel content is a lazy chunk. | Built-in inertness and Esc with no focus-trap dependency. Wrapping Tab keeps focus off the browser chrome as the roadmap asks. The lazy chunk keeps section code out of the island's initial scripts. |
| D45 | **Content pages ship no JavaScript.** A postbuild step (`scripts/strip-content-js.ts`) removes scripts and script preloads from every exported page except `index.html`, keeping JSON-LD. Chosen by the owner on 2026-12-04. | React and the Next.js runtime are about 138 KB gzipped on every App Router page, more than the 100 KB budget. The pages are complete static HTML (the menu is plain links, images use native lazy loading), so nothing is lost but client-side navigation. |
| D44 | **Draw the island explore sky and sea horizon with a shared atlas blend.** Keep the cloud belt camera-centred, extend the island frustum to 480 m and compact scatter instance draws at the fog plane. Terrain haze thins toward the summit. | The horizon stays continuous as the camera orbits, the snow cap reads from the trails, and hidden scatter drops out of both draws and triangle totals. |
| D43 | **Run the island behind the home hero and share it with the lab.** Register the home scene's Three.js objects explicitly in an R3F root, load meshopt GLBs with the Three.js loader, and merge each static location before rendering. Omit submerged terrain below the deepest swell. | The world stays in the deferred bundle and within the geometry budget. The lab can measure the same scene from either camera, including a full-island frame. |
| D42 | **Preview island vegetation in the terrain lab.** Share seeded placements across tiers and batch the tree variants by model and area. Apply the same root-anchored wind in the colour and shadow passes. | Quality changes preserve retained placements, spatial batches limit shadow submissions, and a single clock keeps visible tree sway aligned with cast shadows. |
| D41 | **Preview the island ocean in the terrain lab.** Interpolate the height texture on the terrain's triangle split and smooth the slope channel across faces. | The same surface defines the waterline in every view. Smoothing the slope keeps the foam and outer breaker continuous across triangle edges. |
| D40 | **Preview terrain in its own lab scene.** Terrain and trails share a WorldMaterial variant. Clip the union of the trail footprints on subdivisions of the terrain triangles. | The existing look spike stays available during island development. The trails follow the same faces at slopes and meet in one surface at junctions. |
| D39 | **Review the baked height field in a north-up 2D lab preview.** Keep one raster pixel per terrain sample, with elevation bands and trail lines. | The map checks the coastline, clearings and paths before the terrain mesh and materials arrive. |
| D38 | **Share the canvas and graded-frame dissolve between camera modes.** Explore keeps a damped follow point above the player, shortens the camera arm against cabin bounds and fades props within the existing merged draw. Forward movement triggers recentering after two seconds without orbit input. | Dissolves use a single world render per frame. Recentering during forward travel preserves a stable heading for backing up and moving sideways. Perspective lab links retain a reproducible cabin-facing angle for review. |
| D37 | **Give Q/E to the orthographic camera** in 2.6. Enter, Space and touch remain interaction inputs. The lab preserves D36's opening framing with a lens offset during the orbit and offers both integer zoom steps on touch viewports when the tier allows them. | Resolves the shared E binding. Keeping the lens offset separate from the orbit preserves the cabin composition while the camera turns around the player. |
| D36 | **Use the diorama's opening cabin framing as an offset from the player** in 2.5. Pointer drag adjusts the offset until the view changes. The debug perspective camera still orbits the spawn until 2.7. | Keeps the established cabin composition at spawn while making the orthographic views follow movement. |
| D35 | **Make movement the diorama lab default in 2.4.** Use the rendered terrain triangles, deck and stair heights from the lab layout, and transformed GLB colliders. The layout supplies circle footprints for unmarked trunks and large boulders. Keep the optional input readout and reserve E for Interact. | Tests walking, sliding and entering the cabin in the existing scene. Pointer drag and the camera buttons keep the fixed lab camera usable until 2.5. |
| D34 | **Use an opt-in diorama input readout in 2.3.** In this preview the arrows report movement and E reports interaction. Camera buttons and pointer drag still exercise the camera. | The lab can verify the same intent that 2.4 will consume, across both camera projections, before player movement and collision exist. |
| D33 | **Author character keyframes on the 12 fps timeline.** Keyframes specify Euler offsets from rest and may move the root vertically in metres. | The sampler and lab can address the same integer frame, and the walk and run can express foot contact and lift while the player's world position stays fixed. |
| D32 | **Bring the segmented character's rest pose into the look spike** (1.7h). Step 2.1 verifies joint clearance on this model. | Gaspar can review the likeness at game scale during look approval. |
| D31 | **Keep one-buffer-pixel outlines on every tier** (1.7g). Classify occlusion edges using adjacent view-space tangent planes and use a stronger `outline_0` mix. | Foliage and small props read against busy surfaces, including at the low tier's full-size pixel scale. MRT and the existing post pass keep draw counts within budget. |
| D30 | **Adopt the "HD pixel + soft light" look (1.7d, owner choice from the 1.7c comparison).** Medium and high render half-size pixels at the same framing. Light is a smooth toon ramp instead of 3 dithered bands. Emissive pixels glow, and the grade adds saturation and warmth per preset. Organic models opt into smooth normals with `smooth()`. Low keeps full-size pixels and no glow. Supersedes D29's switch. | Of the four looks compared against the references, only this one combines their crisp pixel edges, outlines and textures with smooth warm light and glowing lamps. Half-size pixels and no MSAA keep it near the old cost. Baking smooth normals into the GLBs keeps runtime code free of model rules. |
| D29 | *(Superseded by D30; the switch and `looks.ts` were removed in 1.7d.)* **Lab-only look spike (1.7c): `?look=pixel|hd|soft|mix`.** One `Look` record in `engine/looks.ts` sets buffer resolution, light bands or a smooth ramp, foliage smoothing, tile filtering, emissive glow, MSAA and grade. Every look keeps the pixel look's framing. `pixel` is the default and renders byte-identically. | The owner rejected the strict pixel look against `island-overview`. Comparing real renders before rewriting ART_DIRECTION is cheaper. Once a direction is chosen, the losing paths and this switch are removed or promoted. |
| D28 | **Project terrain tiles per face, the way `art/lib/mw` does, with rows running downhill on steep faces and toward +Z on the ground** (`tileUvs`). | 1.7b puts detail tiles on the terrain. The old top-down `(x, −z)` mapping streaked cliffs, and a fixed orientation lets cliff tiles draw lit ledge lips. |
| D27 | **Use temporary lab terrain, water and sky for 1.7.** Shore geometry defines the water bands. The perspective post pass fills empty pixels with four atlas sky colours around a matching fog horizon. | The look spike exercises both cameras with the same atlas and WorldMaterial. The height field, ocean shader, sky dome and distance detail fade have their own roadmap steps. |
