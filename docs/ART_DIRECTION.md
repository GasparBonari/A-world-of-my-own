# A World of My Own — Art Direction

Every model, material, shader, sprite and UI element follows this document.
If an asset breaks a rule, fix the asset, not the rule (or change the rule here
first, with the owner's OK). Numbers marked *(tune)* are settled during the
look spike (roadmap Phase 1).

## Mood

**A miniature world at golden hour.** A cosy volcanic island you could hold in
your hands: warm low sun, long soft-coloured shadows, turquoise water, timber
glowing orange, a snow cap catching pink light. Think of a beautifully crafted
diorama seen through a pixel-art game: Stardew Valley's warmth and density,
Octopath Traveler's depth and light, Animal Crossing's friendliness.

Three words: **warm, crafted, alive.**

**The look (D30, chosen by the owner on 2026-12-03 from the lab comparison):
"HD pixel + soft light".** Crisp pixel edges, blocky pixel-art textures and
1 px outlines, lit by a **smooth, warm toon ramp** with **glowing lights** and
a warm, slightly saturated grade. Organic shapes (leaf clumps, bushes,
boulders) are smooth-shaded so they read round and puffy. Built things stay
faceted.

## Visual references

`docs/art-references/` holds the visual targets: concept art made with
ChatGPT by the owner, plus any photos he adds. Expected files:

| File | Shows |
|---|---|
| `island-overview.*` | The whole island from the game camera angle: biomes, cabin, beach, peak |
| `cabin-exterior.*` | The cabin, its clearing and the path down to the beach |
| `cabin-interior.*` | The cutaway interior with desk, computer, shelves, decorations |
| `character.*` | The character: proportions, outfit, colours (front + three-quarter view) |
| `landing-concept.*` | The first screen: the island as a map, hero card, controls bar, cabin callout and compass (layout only, see UI → First visit) |

How to use them: match **composition, palette, density, mood and
proportions**. Don't trace details. AI concept art has uneven pixel sizes and
painterly perspective, and we rebuild everything on our grid and palette.
Never ship a reference image as an asset. When a reference contradicts a rule
here, the rule wins, unless the owner updates it.

### Reference notes (2026-12-02)

The references are 2D pixel paintings, denser and finer than the game will be.
The game reads **chunkier and simpler**: fewer, bigger details, with the same
palette, light and mood. What makes them read the way they do: crisp pixel
edges, bold outlines around every shape, smooth warm light across surfaces,
glowing windows and lanterns, puffy clumped foliage, and high density.

- **`character.webp`**: proportions (≈ 3 heads), the big spiky brown hair
  silhouette, off-white oversized tee, olive cargo shorts, black-and-white
  chunky sneakers with white socks, black watch and backpack. The written
  description wins where they differ: add **light stubble** (a slightly darker
  jaw shade) and make the **short mullet** visible at the back. Skin in the
  image is too orange; use the `skin` ramp's lighter, tanned tones.
- **`cabin-exterior.webp`**: the target for model 1.6. A log cabin with round
  log ends at the corners, a thick terracotta tiled gable roof, a stone
  chimney with smoke, and a front porch (left half of the front) with a bench,
  plants and a lantern. A big door, warm glowing windows on the front and
  right side, two surfboards and a crate against the front-right wall. A
  rope-and-post fence along a dirt path down to the beach, warm purple-brown
  boulders, palms on the beach side, broadleaf and pines behind, red
  hibiscus and small white and purple flowers. The game places a lidded
  oak rain barrel beside the front door in place of the two leaning boards.
  It has dark iron hoops, a brass tap and a low timber stand.
- **`island-overview.webp`**: the layout matches SPEC §4: peak back-left,
  waterfall and river with a wooden bridge, campsite (campervan, tent,
  campfire) on the left, cabin centre-right, lighthouse with a keeper's
  house on the right headland, beach in front. Take from it: **a rocky cliff
  coastline** with boulders in the water around most of the island, and a
  sandy beach only along the front. Dense vegetation everywhere, palms low,
  broadleaf in the middle, pines high, snow on top. Also the sky: a
  pink-to-violet gradient with warm clouds.
- **`cabin-interior.webp`**: the target for the cutaway and furniture
  (5.1–5.2). The desk with computer, lamp and mug sits under the window on
  the back-left wall, and the bookshelf sits in the corner. A compact
  keyboard with cream key tops and a rounded mouse sit in front of the
  monitor, and the mug stands alone at the desk's far end with its handle
  toward the chair. Surfboards,
  snowboard, the world map, a lantern, the armchair with
  blanket, the wood stove with logs and the backpack on a hook are on the
  back-right wall. A coffee table on a patterned rug sits in the centre, with
  a suitcase covered in travel stickers. **Change:** the notebook, documents
  and phone are all on one coffee table in the image. Spread them out so
  each interactable has its own spot, keeping anchors at least 1.2 units
  apart on the floor plane. The cabin puts the documents in a desk tray,
  the notebook on the coffee table, and the phone on the side table. The
  framed landscapes hang by the desk. The world map is painted in cells of
  1/32 m on a `water_2` sea: `sand_2` land, `paper_3` Greenland, and Europe
  and Asia except Russia, South America and Canada in `roof_2` (D88, D96).

## Two camera looks

The same world, palette, light, materials and outlines in two cameras
(ARCHITECTURE → Camera):

- **Diorama** (the identity of the site, and the arrival overview, flight,
  interiors and panels): orthographic, pixel-snapped, crisp pixel art. Every
  rule in *Pixel rules* applies fully. Judge the look here first.
- **Explore** (third-person, the default after landing, D92): perspective
  through the same low-res buffer.
  Texels near the camera appear bigger than screen pixels and some shimmer
  while the camera turns. That's accepted, and the result is a softer,
  chunkier pixel look (think *A Short Hike*). To keep it clean: fog in palette
  colours, detail tiles fading to flat colour in the distance, no tiny
  high-contrast details on large surfaces, and a sky that matters (pink-violet
  gradient with dithered bands and chunky clouds, as in the references).
  The playable island and terrain lab use the golden-hour sky dome. The
  look-spike diorama keeps its simpler gradient for comparison.
  From ground level visitors see **undersides** (roof overhangs, porch
  ceilings, tree canopies), which must be closed and coloured, never open or
  blank. Inside the cabin, a closer third-person orbit keeps the character
  and furnishings readable through the cutaway.

## The hybrid: what is 3D, what is pixel art

| Real 3D geometry (through the pipeline) | 2D pixel art |
|---|---|
| Terrain, ocean, buildings, furniture, trees, rocks, bridges, vehicles, boards, the character | VFX sprites: fire, smoke, splashes, foam bursts, snow, rain, leaves, sparkles |
| | Detail tiles in the atlas (planks, shingles, bark, cobbles) |
| | UI accents: icons, frames, cursor, prompts |

Everything 3D becomes pixel art because the whole scene is rendered at low
resolution (ARCHITECTURE.md → Rendering pipeline). Never try to make a 3D
asset "look pixelated" by itself.

## Pixel rules

1. **Framing is fitted at 16 px per unit**: a one-metre span covers 16
   full-size pixels (scale `s`). Oblique faces are foreshortened. Detail
   tiles are authored at **16 texels per unit**.
2. **Medium and high render half-size pixels** at the same framing: buffer
   scale `s½ = round(s / 2)`, so a metre covers `16 · s / s½` buffer pixels
   (24–32). Geometry edges, outlines and light get finer, and a tile texel
   spans about two buffer pixels. **Low renders full-size pixels** (phones).
   The fitting target is 640×360 (480×270 on low). The lab diorama takes one
   tighter integer step for the close-up. The cabin's zoom boost increases
   pixels per metre while keeping the exterior's screen pixel size. A narrow
   viewport may use finer screen pixels to fit the room, and when even those
   can't fit it the frame slides to keep the character in view. Zoom dissolves
   between frames with a 4×4 pixel pattern. Reduced motion cuts between them.
3. **Camera dimetric 45° / 30°**, orthographic. Ground lines run at 2:1.
   The default view sees model fronts (+Z) and right sides (+X). The visitor
   can rotate in 90° steps, so **every model is finished on all four sides**
   (the front can still be the richest).
4. **No mipmaps, nearest filtering, no MSAA.** Edges are hard pixel stairs.
5. **Minimum feature size: 2 px = 0.125 units.** Anything thinner flickers or
   vanishes. Prefer ≥ 0.25 for anything that must read (handles, frames,
   chair legs). Exaggerate small props.
6. **Stepped motion.** The character animates at 12 fps and VFX at 8–12 fps.
   Wind sway and water flow are continuous but low amplitude.
7. **Camera locked to the pixel grid** (snapping) in settled diorama views.
   A short quarter turn can shimmer while the angle changes. The explore
   camera shares the pixel buffer and allows free rotation (see Two camera looks).
8. **Arrival is the one continuous zoom.** The home overview fits the whole
   island at a fractional pixels-per-metre (pixels stay square and the blit
   scale stays an integer). Its 2 s flight down to the character zooms
   smoothly, unsnapped, and may shimmer like a quarter turn. It lands exactly
   on the snapped play frame (D81). Map mode reuses that flight in both
   directions (8.9). Reduced motion cuts.

## Palette

Single source: `art/palette/palette.json`. Ramps have up to 4 shades ordered
from `_0` (darkest) to `_3` (lightest). `outline` and `shadow` have only `_0`.
Swatch names are `<ramp>_<n>`, e.g. `wood_2`.
Look-spike values:

| Ramp | _0 | _1 | _2 | _3 | Use |
|---|---|---|---|---|---|
| `wood` | `#4a2c23` | `#7a4a32` | `#a8683f` | `#d09a5b` | planks, furniture, frames |
| `log` | `#2f2220` | `#4f3529` | `#6e4b35` | `#8f6745` | cabin logs, bark, dark timber |
| `roof` | `#4b2027` | `#7d3434` | `#b04f3f` | `#d7785a` | roofs, accents |
| `stone` | `#3d3a45` | `#5f5b66` | `#8a8590` | `#b8b2b5` | chimneys, cut stone, paths |
| `rock` | `#3b2f33` | `#5c4a4a` | `#82695f` | `#a88d7a` | volcanic rock, cliffs, boulders |
| `sand` | `#a7744d` | `#d3a066` | `#eecb8c` | `#fbe7b5` | beach, dry paths |
| `grass` | `#2f4a32` | `#526d38` | `#879944` | `#b1bd59` | ground cover |
| `leaf` | `#1f3a33` | `#2f5a3f` | `#4b7f45` | `#7aa65a` | broadleaf trees, bushes, palms |
| `pine` | `#18302f` | `#25473f` | `#36624b` | `#4e7f58` | conifers |
| `water` | `#173a52` | `#1f6072` | `#2f8f8f` | `#63c3b0` | ocean depth bands, river |
| `foam` | `#8fc7c0` | `#bfe3da` | `#e6f5ef` | `#ffffff` | foam, waterfall, highlights |
| `snow` | `#6c64a6` | `#9d97e4` | `#f2d4d4` | `#fdeee6` | snow cap, snow props: lilac in shade, pink in light |
| `cloth` | `#263552` | `#3a5584` | `#5a7fb5` | `#8fb1d9` | fabric, denim, blue accents |
| `mustard` | `#6b3a1f` | `#a85d2a` | `#e08d3c` | `#f5bd62` | warm fabric, boards, books |
| `skin` | `#6b3f2f` | `#a0644a` | `#d0956e` | `#ecc39a` | character skin *(set to owner)* |
| `hair` | `#22181a` | `#3d2a24` | `#5e4232` | `#85613f` | hair, beard *(set to owner)* |
| `metal` | `#2b2f3a` | `#4a5160` | `#7a8394` | `#b4bcc8` | hardware, lamp, computer, van |
| `paper` | `#8c7a66` | `#c2ae90` | `#e6d7b8` | `#fbf3df` | books, documents, notebook |
| `emissive` | `#ff9b3d` | `#ffc25c` | `#ffe08a` | `#fff3c4` | **unlit**: windows, lamps, screens, fire |
| `outline` | `#2a1f2d` | — | — | — | character outline, darkest accents |
| `shadow` | `#5a3a5e` | — | — | — | dusky violet lighting tint |
| `sky` | `#8e79aa` | `#b281a2` | `#d68e95` | `#e6b29a` | violet zenith through peach horizon |
| `olive` | `#383321` | `#584b2e` | `#71633c` | `#938254` | cargo shorts |
| `cloud` | `#c58094` | `#df929b` | `#f5a380` | `#ffc68d` | rose cloud undersides through gold-lit tops |
| `azure` | `#4f7fc4` | `#77a3d9` | `#a6c8e8` | `#d6e9ef` | day sky, zenith through horizon haze |
| `night` | `#101530` | `#1d2550` | `#2f3d73` | `#4c5f98` | night sky, clouds and shadow tint |

Rules:
- **Base colours come from the palette.** Lighting, outlines and grading
  derive colours from those swatches. To add a base colour, add a shade or
  ramp here and in `palette.json`, then rebuild the atlas.
- Models use shades `_1`–`_3` for faces. `_0` is for deep crevices, seams and
  trim. Lighting provides the light and shadow, so don't paint shadows into
  models.
- **Shadows are warm, never grey.** The shadow band tints toward
  `shadow_0` (dusky violet) at golden hour. Mix 18% into the shadow band and
  8% into the mid band, in linear colour.
- Keep saturation highest on focal objects (cabin, character, surfboards) and
  calmer on the large fields (terrain, ocean).

## Detail tiles

16×16 px tiles in `art/palette/tiles/` use opaque palette colours only. Author
them as PNGs (e.g. in Pixelorama or LibreSprite) or as `<name>.tile.txt` with
16 lines of 16 characters, followed by one `character=swatch` legend entry per
line (e.g. `a=wood_2`).

One tile = 1 world unit. Use 2–3 shades and a few readable shapes, such as
plank seams, shingle rows and bark lines. Tiles must repeat seamlessly.
Step 0.5 starts with `planks`, `logs`, `shingles`, `cobbles`, `bark`,
`path_dirt` and `path_sand`. Cabin book spines are painted geometry.

**Surface detail (1.7b).** Flat colour on big faces reads as "just pixels".
Natural surfaces carry a tile, the way the reference paints texture into
every surface:

| Tile | Use |
|---|---|
| `grass`, `grass_shade` | meadow, with darker patches |
| `sand` | beaches |
| `path_sand`, `path_dirt` | trails, with packed sand a shade darker than the open beach |
| `path_sand_rim`, `path_dirt_rim` | each trail's worn rim, a step darker than its centre; the dirt rim has `grass_2` blades over `grass_1` creeping in |
| `forest_floor` | muted green ground beneath the forest |
| `alpine_grass` | dark alpine turf above the forest: `grass_1` with `grass_2` tufts, `olive_3` dry blades and the odd pebble |
| `cliff`, `cliff_lit` | terrain cliffs: stepped ledges, dark seam over a lit lip |
| `scree` | loose rock on the mountain's broken slopes: `rock_2` with grey `stone_2` and dark `rock_1` pebbles |
| `rock` | boulders and a thin fringe of bare ground under the snow |
| `snow_ground` | pink snow cap with pale `snow_3` sparkles; its shade is pulled toward lilac `snow_1` |
| `leaf` | leaf clumps, bushes and palm fronds |
| `pine` | conifer boughs |
| `pine_snow` | conifer boughs with 2 × 2 snow clumps, swapped in near the snow line |
| `water_shallow` | the shallow ocean band |
| `cabin_rug` | cream, gold, terracotta and teal woven rug border |

- **Ground tiles draw details in 2 × 2 blocks.** The diorama camera squashes the
  ground about 2:1, so 1-texel marks drop out. Steep and organic surfaces
  can use 1-texel lines if each mark is at least 2 texels wide.
- On smooth-shaded models, use one tile per surface. Light does the shading,
  and a per-face lighter tile would redraw the facets. Only the flat-shaded
  terrain keeps a `_lit` variant (`cliff_lit`: one shade up, `paper_2` lip).
- Terrain tiles keep a fixed orientation, with cliff rows running downhill.
  Model tiles can appear flipped on some faces, so tiles
  used on models must not depend on up or down.
- Leave deep water and other far fields plain. A 1 m repeat across the
  open sea reads as wallpaper.

The full island puts sand below about 3.3 m on the gentler southern shore,
with grass uphill and forest floor starting around 15 m and under the
groves. Trees stand in dense groves with bushes and ferns beneath, between
open meadows with clumps of meadow flowers. Palms line the back of the
beach with red and gold flowering bushes toward the shore. Cliffs mark steep
faces and a wave-washed band at the waterline off the beach. Elsewhere the
coast is a steep sea cliff, 5 to 11 m tall, with grass running to its edge,
as in `island-overview`. The `cliff` tile uses the dark end of the `rock`
ramp (`rock_0` seams, `rock_1` faces, `rock_2` ledges), so faces read as
purple-brown rock against the lighter scree and bare rock above them. The peak rises to a 64 m snow horn on a
concave cone with sharp rock spurs, and a lower snowy shoulder of about 43 m
stands east-northeast of the horn behind a shallow saddle, so the mountain
is not a symmetric cone. Broken cliff bands step its upper slopes between about 20 and
48 m, with pine-covered ledges between bare risers, and tall rock crags stand
out of the bands and the snow. From about 12 m up, only the steep risers are
cliff; the broken slopes below and between them are lighter `scree` strewn
with loose rocks. Gentle ground turns from forest floor to `alpine_grass`
about 12 m below the snow line, with squat dwarf pines and boulders on it,
and only a thin fringe about 4 m under the ragged snow line stays bare
`rock`. Just under the line, snow drifts lean on the uphill side of the
boulders. A snow mantle covers the top third of the peak, as in
`island-overview`. The snow line sits around 30 m and streaks up to 5 m
above or below it. Snow lies in the gullies and on the ledges, while ridge
crests and steep faces stay rock as ribs through it. Higher up, the snow
buries all but the sharpest ribs, and the top of the horn is a white cap.
The edge is a 2 × 2 dither of 2 × 2-texel blocks about 2.5 m deep, fixed in
world space. It fades to a plain edge where a texel is smaller than a
pixel. Below the line, patches of snow lie on flat shelves. Snow lights pink
and shades lilac instead of a cream white, and the roofs of props above
the line carry snow. Pines climb to just above the snow line. Within
about 11 m of it, snow settles on the upward faces of pines (`pine_snow`)
and on the flat tops of rocks, each with its own threshold so the line stays
ragged.
World-space variation breaks up the height contours and shades the meadow.
The overview blends out detail tiles as their repeat falls below screen
resolution.

The island ocean steps from a turquoise shelf into deep blue. A pale foam
edge follows the wet sand and the foot of the cliffs, with a broken breaker
just offshore. Sea stacks stand off the rocky coast in small clusters: a
tall stretched crag with a few low rocks at its foot, each in its own
turquoise shallows ringed with foam. Keep glints sparse and let them fade in deep water and at
grazing angles. Water motion is slow and uses two-texel blocks at game scale.

At the beach trail, two boards sit beside a low blue chair. The round-nosed
midlength board has a deep teal nose and a seafoam tail with a turquoise
accent, separated by a diagonal cream band.
The pointed shortboard has a squash tail and two terracotta pinlines from
tail to nose. The cabin rack uses the same
surfboard shapes with pixel artwork: a framed sunset on the long board and
hot-rod flames rising from the shortboard's tail. Beside them hangs a teal
snowboard with a narrower waist, raised rounded tips, two bindings and a
snow-capped peak under two stars near its nose. Deck art uses one-texel
cells in palette colours.
Palms and dark rocks frame the arrival. Rope fencing, flower patches and
terracotta planters mark the cabin approach on the plateau.

At the end of the forest trail, the campsite gathers around a stone-ringed
fire on a trodden dirt clearing. A sage-and-cream campervan carries a
pointed shortboard with a teal tail and a diagonal ochre stripe, a bedroll
and a crate on its roof rack. An orange ridge tent has
a dark doorway, a red hem and a lantern by the door. Log seats ring the fire
with the trail side left open, and crates, bushes and meadow flowers fill
the flat.

On the east headland, cobbled stone steps with timber handrails climb from
the trail to a level grassy knoll above the sea cliff. A lighthouse tapers
from a cobbled plinth in cream (`paper_3`) and terracotta (`roof_2`)
bands, with a plank door, small dark windows, a dark red gallery with a
thin iron railing, and a lamp room of glowing `emissive_2` glazing under a
red cap and finial. West of it, the keeper's cottage is whitewashed on a
stone base under a red shingled roof, with a stone chimney, a plank door
with a lamp, and warm lit windows on all sides. A two-rail timber fence
follows the seaward rim.

Trails carry their own structures. Where a trail meets a steep pitch,
cobbled stone steps with timber handrails climb it straight up the slope.
Chunky timber posts with sagging sand-coloured rope, like the cabin's
fence, guard the drops beside a trail. At junctions a timber signpost on a
stone footing carries one arrow board per trail, light `sand_2` faces on
`wood_1` edges, each painted with where the trail leads in `wood_0` pixel
capitals five texels tall (7d.11, D106). The name reads from the post toward
the point, and the right way round from behind. Boards grow to fit their
names. Only signposts carry painted words. The lift trail crosses
the scarp below the lift base by one switchback.

At the end of the lift trail, a chairlift climbs the peak's south-west flank
to a shelf below the snow horn. The base station is an open log frame under
a red shingled roof, with a plank deck, a mustard boarding line, a dark
metal bullwheel and a log ticket hut with a lit window. The top station
matches it with a stone hut. Two tapered dark metal pylons on stone
footings carry overhead crossarms and sheave trains, and the dark cable sags
visibly between supports. Eleven mustard three-seat chairs hang upright and
face the way they travel, rounding the bullwheel under each roof. The lower
canopy ends before the rope climbs toward the first pylon.

On the forest trail, the bridge uses warm planks laid across a low timber
arch. Chunky posts and two rails frame the deck. Dark stringers and cobbled
stone abutments define the underside against the turquoise channel.

Easter eggs (10.8) are small and drawn about twice life size so they read
at 16 texels per metre. A sea-glass bottle (`water_2` with `water_3` tops,
`water_1` underside, a `paper_3` band for the rolled note, a `wood_2`
cork) lies above the tide line in the cove by the river mouth. Beside the
bridge's east footing, a crooked `wood_2` board on a `wood_1` post carries
dark `wood_0` scrawl that only suggests words; the words are HTML. At the
east end of the main beach, between the palms and the sea, a bucket-built sandcastle in `sand_2` walls and `sand_3` tops,
with two coned towers, merlons and a `mustard_2` flag, stands on a packed
`sand_1` base. Knocked over it slumps into three mounds with the flag on
the sand, then a half-height keep, then the whole castle: each stage is a
swap, not an animation. Signalling the ships blinks the lighthouse beam on
and off in whole Morse units of two sprite frames, and holds it steady with
reduced motion.

## Snowboarding

The lift's game (Phase 8) is a downhill run on the island's snow, in the
same golden hour, palette and pixel pipeline. There are no concept
references (8.4a was skipped). This section is the target.

**The run.** The run is a winding strip of the island's `snow_ground`, pink in
light and lilac in shade, between snowy pines (`tree_pine` with the
`pine_snow` boughs) and purple-brown boulders (`rock`, `rock_round`,
`rock_slab`). Riders travel toward −Z. Props sit on flat ground in their
models, and the course tilts them to the slope. Keep the strip readable:
gates and kickers carry the colour, and everything at the edges stays in
the island's muted greens, lilacs and browns.

**Course props.** The run's furniture belongs to the lift's family: timber,
red shingles, mustard markers and stone footings, never chrome or neon.
- *Slalom gates* are two poles about 1.85 m tall and 1 m apart, each
  pushed into a small heap of `snow_3` on a dark rubber hinge. Between them
  hangs a fabric panel facing the rider, either red (`roof_2`, poles
  `roof_1`) or blue (`cloth_2`, poles `cloth_1`), with a two-texel cream
  band across its middle. Courses alternate red and blue. A painted strip
  in the panel's colour marks the scoring lane on the inside of each gate.
- *Point pickups* are floating gold diamonds in the `mustard` ramp. Their
  bright top and shaded lower facets read from above and from either side.
- *Course flags* line the edges: a thin `wood_1` pole with a mustard tip and
  a mustard (`mustard_2`) pennant flying to one side.
- *Kickers* are packed snow. A curved in-run steepens up to the lip, a short
  flat deck follows, and the back falls away steeply. The walls are battered
  outward. The in-run and deck wear `snow_ground`, the walls and back plain
  `snow_2`, and the underside `snow_1`. A four-texel blue dye line
  (`cloth_2`) crosses the in-run just below the lip, and two mustard stakes
  mark the lip from the sides. There are two sizes: 1 m and 1.6 m at the lip.
- *The finish arch* spans the run with log posts on cobbled footings,
  knee braces and a log beam under a shallow red shingled gable with packed
  snow along its ridge. A chequered banner of 8-texel squares, cream on dark
  metal, hangs under the beam on short ropes and shows on both faces. No
  lettering: the overlay shows the time and the score.

**The rider (8.4c).** The rider is the island's chibi character in the
snowboarding outfit (see Character → Snowboarding Outfit): dark olive
jacket (`olive`), black pants and boots, a black helmet and orange-tinted
goggles (`mustard_2` lens with a `mustard_3` upper edge). Keep the round
cheeks and small smile visible beneath the goggles. The jacket has a
raised storm collar, a dark hem and lighter shoulders. The 1.56 m board
has a charcoal deck with a cream peak at the nose and a seafoam wave
at the tail. The raised ends, metal rails and deep blue base read when
the rider tips the board. The boots sit in two bindings angled out by
12°. Poses are chunky and readable at game scale:
- *ride:* a side-on stance, knees bent, arms loose.
- *carve left and right:* lean onto opposite edges, the near hand trailing
  toward the snow.
- *crouch:* a low tuck before a kicker.
- *air:* an open torso and two outstretched arms, with the board nearly level.
- *grab:* a deep tuck, tail raised, with one glove reaching for the tail edge
  and the other arm extended for balance. The boots stay in the bindings.
- *spin:* elbows drawn in and shoulders turned as the board comes around.
- *crash:* sprawled flat, board up.

The eight poses are held in the lab for review. Riding and spins use the
island's 12 fps stepped feel while the chase camera follows the line downhill.

**Snow and sound on the run (8.8).** A loaded board edge throws a short
trail of snow behind the tail. Landing scatters four puffs outward at board
height. Both use `snow_1` through `snow_3`, with lilac undersides and warm
tops. The 16-texel-per-metre sprites drift and erode in whole texels at
12 fps. A crash gives the chase camera a brief recoil. Reduced motion
removes the puffs and recoil. The slope uses no flashes. With Sound on,
wind builds with speed and the board hisses as the edge bites.

**Touch controls.** Left and Right sit under the left thumb. Jump and
Trick sit above the wider Brake button under the right thumb. The controls
use the dialog's dark fill and 2 px ledge, with 56 px targets and a clear
view down the middle. The intro gives first-time riders a cue about the
clear line through the centre of the run.

## Surfing

Surfing plays on the island's own sea (Phase 9, D111). The break is part
of the island, so it is drawn for everyone, surfing or not.

**The break (9.1).** Sets roll in from the south off the middle of the
beach. A chevron sandbar points out to sea, shallower than the water
around it, so it shows as a lighter teal stripe in the depth bands. Each set wave
breaks first at the bar's tip and peels both ways: a short left toward
the river mouth and a long right past the east end of the sand. The river
mouth is the channel, where waves stay green until the shallows. Between
sets, small waves cross the bar and only break on the sand.

**How a wave is drawn.** The ocean mesh rises into the wave, so the
silhouette and the outline pass do the shaping. Colour stays in the
`water` and `foam` ramps:
- *Swell lines* are low, wide humps in the plain depth colour. From the
  beach they read through the outline along the crest.
- *The face* steepens as it nears the bar. Its lower half drops one band
  darker, and the top half under the lip turns translucent `water_3`.
  Beside the breaking section it is steepest, with a feathering lip of
  `foam_0` and `foam_2`.
- *Whitewater* is a low bore with a bright `foam_2` front and a `foam_0`
  trail that thins behind it. Both are stepped thresholds on the two-texel
  grid with a churning noise. There are no smooth fades, and the foam
  never needs a sprite.
- Whitewater runs to the sand and joins the shoreline foam, so the beach
  shows each set arriving.

Reduced motion slows the break to one fifth speed, like the rest of the
ocean. Low keeps the waves and the whitewater on a coarser mesh.

**The surfer (9.2b).** The rider wears the Surfing Outfit: bare skin to the
waist, `water_0` boardshorts with a one-texel `water_2` cuff at the hem, bare feet and bare
wrists: the watch stays with the exploring outfit (owner, 2026-12-15). `board_surf` is the beach shortboard with its pinlines and three
`metal_0` fins. Poses, all at 12 fps:
- *Carry*: the board rides on its rail under the right arm, nose forward,
  fins out. *Carry and run* (Shift or Run on the sand): the island run's
  stride with less lean and twist, the board tucked under the arm and
  bobbing with the body, and the free arm pumping. *Wade*: the rider takes high, slow steps behind the floating
  board through knee-deep water, with both hands on its rails near the tail.
- *Paddle*: prone with the chest arched and the head up, arms stroking half
  a cycle apart, feet together at the tail. *Duck-dive*: both hands push the
  nose under, a knee pushes the tail, the body follows and the board
  resurfaces. The wave passes over it.
- *Sit*: upright astride the board with the nose tipped up and the legs in
  the water. *Sit and turn*: the rider slides back, the tail sinks, and one
  hand sweeps the water.
- *Pop-up*: from prone to a crouch in one hop. *Stand*, *crouch* and the
  carves share the snowboarder's planted stance, sideways with the left
  foot to the nose. *Carve left* is heelside and *carve right* is toeside.
  Board and rider lean 30° together, with the rail in the water.
- *Wipeout*: the rider falls back off the heels and goes under, then
  surfaces treading water. The board floats nearby, fins up.

**Beach entry (9.3).** The shortboard leaves the sand beside the painted
midlength. Explore frames the surfer over one shoulder and lowers its aim
once they lie on the board. The board follows the face of the swell while the
paddler glides between strokes. On touch, Left and Right sit under the
left thumb and Paddle under the right. Back to the beach stays above the
water view.

**Paddle-out (9.4).** A duck-dive leads with the front: the board pivots
about its tail, and the nose goes under with the rider's head and chest
while the tail and feet stay at the surface. Then a knee on the tail sinks
the rest, hips and legs last. The surfer rides on the deck the whole way
and never lifts off it. They tuck against the board under the wave, then
resurface nose first through the same whitewater. A strong hit rolls the board aside before the surfer climbs
back on. In the lineup the board settles, nose raised, with the surfer's
legs in the water. Duck-dive sits above Paddle within reach of the right
thumb.

**Lineup and take-off (9.5).** The taller swells show a dark stripe offshore
before the face steepens. Seen low across the water, from the lineup or the
beach, a swell hides the bright sky behind it. From above, its face mostly
reflects the sky. So the stripe holds below about 9° and fades out by about
24°, and the island overview shows the sets only as their humps and foam
(owner, 2026-12-15). In the lineup the rider leans back and trails a
hand while pivoting. The board pitches down with the face as the rider
pops from prone to a crouch and stands. The chase camera rises over the
crest during the pop-up so the board stays in view. A late pop-up sends the nose
under before the board rolls away. On touch, Pop up sits beside Duck-dive
above Paddle. A short HUD cue marks when to paddle and when to pop up.
While the take-off window is open the board starts to plane: each 12 fps
step both rails throw a puff of the surf spray out to the sides, carried
shoreward with the face so it stays beside the board instead of sinking into
it, and the tail kicks up a taller pair as the window opens. The chase
camera rises over the crest as the window opens, as it does for the pop-up,
so the board and its spray stay in view. The HUD's Pop up cue sits on a
steady `--mw-accent` chip with ink text. Nothing flashes, and reduced motion
drops the spray but keeps the chip.

**Riding the face (9.6).** The rider bends low through the drop and bottom
turn, leans onto a rail when turning across the wave, and straightens as
the board climbs. Explore stays above the crest and follows the direction
of travel. The gold-hour light, teal face and cream board share the island
palette. The paddle button reads Pump while standing, and the surfer
settles back onto the deck to paddle again at the end of the ride.

**Rebounds.** A cutback that meets the curl's foam bounces off it: the
board swings back along the wave and three foam puffs burst up behind it,
toward the section. Reduced motion drops the burst, as with all spray.

**Spray and sound (9.8).** Water spray uses the snowboard's stepped puff
in `water_3` undersides, `foam_1` bodies and `foam_3` tops, so it reads over
both the teal face and white whitewater. A carving rail throws a puff
outside the turn and up the face, and a top turn fans one over the lip. A
duck-dive splashes the nose as it goes under. Whitewater rolling over the
tucked surfer leaves four puffs drifting to the beach, and a hit leaves
three. A wipeout bursts in a wide ring with a plume above it, then churns
on alternating sides until the surfer surfaces. Everything steps at 12 fps,
and reduced motion removes it. Surfing has no camera shake or flashes.
With Sound on, the break grows louder and brighter around the surfer: near
broken waves, in the pocket and in a wipeout. The rail hisses on carves.

**Touch and first run (9.8).** Left and Right are 72 px squares under the
left thumb, and Paddle is a 72 px-tall bar under the right thumb. It reads
Walk on foot and Pump when riding. Duck-dive and Pop up sit at 56 px above
it. On the sand a wide Run toggle takes their place and stays lit in `wood`
while on, like the island's Run. Controls that do
nothing while riding are dimmed. The first session shows a short body-text
tip under the HUD with a Got it button. It disappears once the first wave
is caught. The wave score card sits under the HUD. Hide HUD (or H) clears
the bar for an open view of the sea, leaving only a bare Pause button in
the top row beside Settings, where the map button sits outside a game. The pause card offers Show HUD, and the choice is remembered. The
spray, the rising camera and the score card still carry the ride, and the
cues stay in a screen-reader live region.

## Light

- **One warm sun** (golden hour: from the south-west at about 25° elevation,
  so the default view sees lit fronts with long shadows to the north-east),
  plus sky and ground ambient at 0.55 intensity. Some rotated views are
  backlit. Ambient keeps the shadowed faces readable (never below the
  `_1` shade of their ramp) and preserves the rim-lit silhouettes.
- **Smooth toon ramp** (D30): no hard bands. Shaded colour is
  `mix(albedo · 0.7, shadow_0, 0.2)`, blending into full albedo between
  irradiance 0.16 and 0.74. Above 0.78 the brightest light lifts up to 60%
  toward `albedo · emissive_3 · 1.12`, a warm sunlit glint.
- **Hard shadows** with crisp pixel edges, warm tinted.
- **Emissive** (windows, screen, lamps, fire) is always full-bright and
  **glows**: a soft halo (preset `glow`, 2.5 at golden hour) spreads about
  20–40 device pixels around it. At night they're the main light. Use
  `emissive` only for real light sources, never for decoration.
- **Grade:** the golden-hour LUT, then saturation × 1.12 and a 12% multiply
  toward `emissive_3` (preset `saturation`, `tint`, `tintAmount`).
- Fog: low-lying warm haze over the ocean horizon and around the peak,
  with clear, half-haze and full-haze bands. The terrain and scatter soften
  the bands' borders. Explore fog starts at 24 m and reaches full haze at
  60, 90 or 120 m by quality tier. The haze thins with elevation so the snow
  cap still reads from the trails. Deep water moves into a blue-violet strip
  that blends continuously into the peach `sky_3` horizon.
- **Sky:** dithered peach, pink, mauve and violet from the horizon upwards.
  Give the cloud banks chunky, uneven lobes and apricot tops. Keep gaps
  between banks and leave their soft pink undersides free of dark outlines.
  The banks drift at one fifth speed with reduced motion.

### Time of day (10.1)

Golden hour stays the look of the first visit and the references. The other
presets are reviewed against it and keep its rules: warm or coloured
shadows, never grey, and full-bright lights. Every colour below is a palette
swatch; the values live in `src/world/environment/timeOfDay.ts`.

| Preset | Sun | Sky, horizon to zenith | Clouds, undersides to tops | Shadow tint, glint | Grade |
|---|---|---|---|---|---|
| Morning | east-south-east, about 40°, `sand_3` | `sand_3`, `snow_2`, `snow_1`, `cloth_3` | `snow_1`–`snow_3`, `sand_3` | `shadow_0`, `sand_3` | identity LUT, saturation × 1.05, 6% toward `snow_2` |
| Day | south, about 60°, `paper_3` | `azure_3`–`azure_0` | `azure_2`, `azure_3`, `paper_3`, `foam_3` | `cloth_1`, `paper_3` | identity LUT, saturation × 1.04 |
| Golden hour | south-west, about 25°, `emissive_3` | `sky_3`–`sky_0` | `cloud_0`–`cloud_3` | `shadow_0`, `emissive_3` | as above |
| Night | a moon from the south-east, about 45°, `cloth_3` | `night_3`–`night_0` | `night_0`–`night_3` | `night_1`, `azure_3` | night filter, glow 3.5 |

- **Morning** is pale and soft: a gold horizon under pink and lilac bands,
  with blush clouds and lower saturation than golden hour.
- **Day** is clear and bright: blue sky, white clouds and short shadows
  falling north. Its shadows tint toward `cloth_1` blue, not violet.
- **Night** is moonlit, not black (D115). Before glow, every unlit pixel
  drops to 45% saturation, shifts 90% toward `night_3`'s hue and is scaled
  to 45%. Lights and their glow keep their warm colour, so windows and fire
  read as the main light. The sky and clouds use the `night` ramp, with
  clouds darker than the horizon. The morning sun stays at about 40° because
  a lower sun from the east breaks Low's overview triangle limit.
- **Night lights** (10.3): every emissive source lights its surroundings.
  The four nearest the player light walls, porches and the character; every
  source pools warm light on the ground below it. The light is stepped in
  three dithered bands and shows the surface's own colour warmed toward
  `emissive_1`, so lit grass reads green-gold against the moonlit blue.
  Stars are single buffer pixels in `foam_3` and `emissive_3`, thinning
  toward the horizon. Fireflies come out only at night.
- **Weather** (10.4) is clear most of the time. Overcast greys every
  preset without touching its lights: unlit colours lose half their
  saturation and contrast toward a cool `metal_3` grey, shadows soften as
  the sun dims, and the stars go. Rain falls as one-pixel streaks in
  `azure_2` with `azure_3` heads, thinning out up their tails on the dither,
  and widens stepped rings of `foam_2` and `foam_0` on the sea. The summit
  keeps its snow clouds and never rains. Low has no rain, only the grey.
  The home overview and the arrival flight are always clear: the weather
  starts on landing, so the sea keeps matching the page's ocean around it.
- **Changing preset** (Settings → Time of day, 10.2) dissolves the last
  frame into the new one over 1.2 s in eight Bayer-dithered steps, like the
  camera's view dissolve. Reduced motion cuts.

## Outlines

- 1 buffer px on every quality tier, computed in post. Outer silhouettes take
  the darker neighbouring colour shifted 85% toward `outline_0`. Outline
  occlusion breaks between foliage clumps and around props against the ground.
  Shallow offsets between parallel faces, such as foam over water, stay clear.
- Inner creases (roof ridges, table edges) get a 1 px **lighter** highlight
  on the lit side, shifted 14% toward `paper_3`.
- The character always has a full outer outline so it reads on any background.
- Behind scenery, the hidden part of the character shows through in a
  staggered, one-buffer-pixel `paper_3` dither. The visible parts keep their
  ordinary shading and outlines.

## Shape language

- **Chunky and slightly exaggerated.** Thick roofs, fat trunks, oversized
  doors and windows, generous overhangs. Readable silhouettes beat accuracy.
- **Finished from every side.** Backs get real detail too (a back window, a
  woodpile, a water barrel, a back door), so rotating the view is rewarding
  and never shows a blank wall.
- **Low poly.** Built things (cabin, furniture, fences, props) are **flat
  shaded**. Bevels only if they're ≥ 0.125 units (2 px). Cylinders use 6–8
  sides, and 12 only for big round features.
- **Organic shapes are puffy and smooth-shaded** (`smooth()`, MODEL_BRIEF):
  broadleaf canopies and bushes are clouds of round clumps (`sphere`), not
  one faceted blob. The depth breaks between clumps draw the dark
  separations the references show. Boulders and fronds are smooth too.
- **Slight irregularity** (a leaning post, uneven logs, varied tree heights)
  makes it feel handmade. Use seeded randomness in scripts, not chaos.
- Real-world scale with small props exaggerated: door 2.2 × 1.2, table height
  0.8, chair 0.5, bookshelf 2.0, surfboard 2.1 long, palm 6–9, pine 5–10,
  cabin wall height above the floor 3.4 (nine logs) on an 11 × 8 m footprint.

## Character

A chibi version of Gaspar, about 1.8 units tall (≈ 29 px). The head
including the hair occupies a little over a third of the height. Use rounded
cheeks, a swept fringe with distinct tapered locks, a small smile, short legs,
and chunky feet and hands. At game scale the fringe, cream tee and dark
backpack should anchor the silhouette.

Give the backpack two broad straps with warm grey buckles across the chest.
The padded sections should follow the shoulders, with narrower webbing
turning back into the bottom of the pack. Keep the face to simple, dark
shapes. The relaxed face has open eyes and a small smile, including when
running. The interaction grin lifts the eyes into arcs and opens the mouth.

### Character Appearance

- **Hair:** Dark brown, straight, with a messy textured top and a short mullet.
- **Facial hair:** Light stubble, clean and natural.
- **Skin tone:** Light to medium, slightly sun-tanned.
- **Body type:** Lean, athletic build, approximately 177 cm and 70 kg.
- **Top:** Relaxed, oversized off-white T-shirt.
- **Bottoms:** Dark olive or beige shorts.
- **Shoes:** Black-and-white Nike Air Max 90-style sneakers.
- **Accessories:** Black wristwatch, small teal travel backpack and optional sunglasses.

### Environment-Specific Outfits

#### Default Exploration Outfit

- Off-white T-shirt.
- Olive shorts.
- Black-and-white sneakers.
- Deep teal backpack and matching straps (`water_1`) with a lighter teal
  pocket (`water_2`).

#### Surfing Outfit

- Dark boardshorts only: no wetsuit and no top (owner, 2026-12-13).
- Barefoot, and no watch (owner, 2026-12-15).
- Regular stance: left foot forward (owner).
- The board is the pointed shortboard the player picks up off the beach
  (see the beach boards under the ocean notes), so it can duck-dive.

#### Snowboarding Outfit

- Dark olive snowboarding jacket.
- Black snow pants.
- Black snowboard boots.
- Black helmet and orange-tinted goggles.
- Dark snowboard with a minimalist mountain and wave graphic.

#### Cabin Outfit

- Relaxed T-shirt or charcoal hoodie.
- Comfortable trousers.
- No backpack.

Animation feel: bouncy, slightly exaggerated, 12 fps stepped. The idle
breathes and occasionally looks around. The walk has a clear up-down bob.
The run leans forward.

## VFX sprites

Sizes are multiples of 8 px. Palette colours only. 4–8 frames at 8–12 fps.
Billboards render inside the low-res buffer so they pixelate like everything
else. Use alpha cutout, not alpha blending, except for smoke and foam fades
(dithered alpha preferred).

The cabin's 16 × 16 procedural sprites use `stone_2` and `paper_2` for
warm, expanding smoke puffs, with Bayer dithering as the plume thins.
The campfire's three flame tongues step through six shapes at the same
10 fps, from a `mustard_2` edge through `emissive_0` to an `emissive_3`
core, and glow like the embers beneath them. Thinner smoke rises above
them. Three butterflies orbit the porch flower patches using `mustard_3`,
`roof_2` and `log_0`. Both effects step at 10 fps and hold their current
pose with reduced motion. The smoke fades with the cabin roof during a
cutaway. The window panes retain their steady full-bright colour and glow.
The lighthouse beam is two opposite dithered wedges fixed in the world, a
flat and an upright quad each, with an `emissive_3` core and an `emissive_2`
edge that fade into the dither away from the lamp. It turns in 15° steps
every half second, never smoothly, and holds with reduced motion.
Snow falls only from clouds. Five flat-bottomed clouds hang around the top
of the snow horn, with its tip above them, in the sky banks' colours:
`cloud_3` tops, `cloud_2` bodies and `cloud_1` bellies. Each forms upwind,
swells and shrinks away downwind over a minute, staying solid instead of
dithering. Snow falls from each as single flakes, small diamonds in
`snow_3` with `snow_1` bellies so they show against the snow, drifting down
from its base and slanting downwind. No dashed snow shafts: up close they
break into dithered blocks.
A shrinking cloud stops snowing from its edge first. Everything steps at
10 fps and holds with reduced motion. Never use the smoke puff shape on the
mountain (D89).
Small life is drawn the same way and only as large as it needs to read at
16 texels per metre: every part is at least a texel thick. Gulls are a
`paper_3` M with `stone_2` undersides and `stone_0` tips that mostly glide
and flap now and then. The raptor and the crossing flock are `wood_0`
silhouettes. Leaping fish are silver, `metal_2` over a `foam_3` belly, with
a foam splash where they leave and re-enter the water. Fireflies, out only
at night (10.3), blink `emissive_3` in a `mustard_3` halo and glow, and campfire sparks cool from
`emissive_3` to `emissive_1`. Dragonflies have a `roof_2` body, a `wood_0`
head and `foam_3` wings. Leaves fall golden (`mustard_3` and `mustard_2`)
so they read against the canopy, carried clear of the crown by the breeze.
Surf on the sea stacks reuses the foam puff. All of it holds with reduced
motion.
Footsteps (7d.8) reuse the puff shape for dust: each running footfall on
grass and paths raises one in `sand_2` over `sand_1` that rises behind the
foot and thins over half a second. Walking raises no dust, and sand takes
no dust, only prints. On the beach every footfall, walking or running,
leaves a
`sand_0` print, an oval wider at the toe, lying on the slope. It holds for
a second and dithers away by two. Only sand and grass take marks; rock,
snow, water, floors and steps take none, and reduced motion shows none.

## Sound

Sound is off until the visitor turns it on in Settings, and it stays quiet
and natural: no music, no UI clicks. The sea is a soft swell that breaks
every few seconds, loudest on the beach and faint high on the mountain. The
wind is a low gusting hiss that grows toward the summit. Birds sing inland
by day, a dawn chorus in the morning thinning toward golden hour, as short
phrases of falling tweets, two-note whistles and quick trills from either
side; they keep off the shore and the summit and quieten in rain. Crickets
join at golden hour and take over the grass at night. Near the campsite the
fire crackles and roars, growing over the last 16 m (10.7). Footsteps are
silent (owner). Opening a section turns the island down so reading is quiet. The
master level peaks well below full scale (7d.10, D105).

## Wildlife

Wildlife is palette-painted geometry with closed undersides. Each species
has a resting pose and two moving poses that swap at the ambient 10 fps.
Reduced motion holds the current pose and position.

| Animal | Silhouette and palette | Motion |
|---|---|---|
| Crab | Low `roof_2` shell with a `roof_3` cap, broad split claws and dark `roof_1` legs | Sideways scuttle from dry sand to the wash |
| Rabbit | Rounded `wood_3` back, `paper_2` belly, pale tail and long ears | Grazes in separate clearings, then bounds with tucked feet |
| Deer | Warm `wood_2` coat, pale throat, dark hooves and forked antlers | Grazes along separate river stretches and gallops into cover |
| Mountain goat | Broad pale `paper_3` shoulders and beard, dark `rock_0` horns and hooves | Short leaps on the north-face ledges and on the far shoulder |
| Dolphin | `cloth_2` back, `metal_2` flanks, pale belly, swept dorsal fin and forked tail | Rises nose-up on separate offshore circuits and pitches into the dive |
| Sea turtle (10.6) | Low domed `olive_1` shell with an `olive_2` top and `sand_2` plastron, `olive_3` head and long front flippers | Cruises the bay east of the beach at the surface, its flipper tops stroking about once a second |
| Eagle ray (10.6) | Flat `cloth_0` diamond with a `paper_3` belly and a long whip tail | Hidden off the western beach, it leaps clear of the water now and then, beating its wings |
| Whale (7d.4) | 8 m stylised humpback: `cloth_1` back, `metal_1` flanks, `metal_3` belly and long flippers, small dorsal | Off the east coast: rises, blows a `foam_2` jet into a `foam_3` cloud at the top, then dives with the flukes tipped up |

The sea also carries one small sailboat (7d.4): a cream sloop with a
`wood_3` deck, `roof_2` stripe, `roof_1` bottom and `paper_3` and `paper_2`
sails, sailing out and back across the south-east sea in the overview's
foreground. Sails and deck carry it from above.

Claws, feet, ears and fins are exaggerated for the 16 texel grid. On the
wide island view, the animals read as small accents in their habitats.

## UI

The UI is HTML at native resolution, a warm "field journal / wooden cabin"
feel, but clean and modern underneath. It must read like a professional
portfolio.

| Token | Value | Use |
|---|---|---|
| `--mw-paper` | `#fbf3df` | content page background and text on dark surfaces |
| `--mw-ink` | `#2a1f2d` | body text |
| `--mw-ink-soft` | `#5c4a4a` | secondary text |
| `--mw-wood` | `#7a4a32` | frames, buttons |
| `--mw-accent` | `#e08d3c` | links, focus ring, highlights |
| `--mw-sea` | `#1f6072` | secondary accent, tags |
| `--mw-ocean` | `#173a52` | landing, navigation, dialogs and HUD surfaces (`water_0`) |
| `--mw-sand` | `#fbe7b5` | primary actions and highlights (`sand_3`) |
| `--mw-sun` | `#ffc25c` | the hero's golden-hour sun (`emissive_1`) |
| `--mw-ocean-night` | `#0b152d` | the landing's ocean at night: `water_0` under the night filter, so the page meets the overview's sea (a test keeps it in step) |

- **Island mark.** The header shows a 16 × 16 pixel island beside the name
  and nothing else: a snowy peak with a `snow_1` shadow on `rock` slopes,
  `grass` and `pine` lowlands, a `roof_2` and `paper_3` striped lighthouse
  with an `emissive_1` lamp, a `sand` beach and `water_3` shallows edged in
  `foam_2`, with `outline_0` only along the peak. It is drawn exactly 2×
  (32 px) with pixelated scaling, and the same SVG is the favicon.
- **Fonts:** *Pixelify Sans* for short labels, prompts, menu items and
  headings ≤ 4 words. *Inter* for all body text, lists and long content.
- **Panels.** Rounded ocean-blue dialogs with cream text, lighter cards
  and teal skill tags. Keep prose columns at about 760 px or less. Short
  dialogs fit their content. Longer dialogs scroll below a sticky Close
  control. Contact, CV and Settings use a narrower layout. About uses the
  landing page's profile icons as borderless links. Contact lists the email,
  then each profile, as full-width tiles: an icon on an ocean badge (sand
  for the email in dialogs), a small pixel label, the address or profile
  path, and an accent arrow, `→` for email and `↗` for a new tab. The tiles
  stand on the 2 px ledge and press into it; the page and the dialog share
  them in their own colours. Dialogs open by
  unfolding from a strip at the middle in four steps over 160 ms and
  close instantly (7d.6). The backdrop is a 50 % ordered dither of
  `--mw-ink` in 2 px cells over a 36 % ink tint, so the island shows
  through. Close, the section buttons, bordered profile links and the
  controls guide stand on a 2 px ledge and press into it.
- **Project cards (7d.7).** Hover and keyboard focus lift a card 2 px
  onto a ledge (`--mw-wood` on pages, the panel line in dialogs) and grow
  its cover 4 px past each edge inside the frame, both in two 60 ms steps.
  Covers grow by whole pixels, never a fractional scale. Touch shows the
  static card. Cards show the title and summary only.
- **About (7d.5b).** The role is the heading. A portrait card holds the
  island character's 48 px still, upscaled by whole pixels on a `--mw-sea`
  glow, the name in the pixel font and the facts as a short label and
  value list. It sits beside the text on wide layouts and fills the width
  above it on phones. Download CV and Get in touch close the section.
  Pages use the field-journal frame and dialogs the rounded panel card.
- **Content pages (11.8).** The pages speak the hero card's pixel language
  in wood on cream. Each header stands on a one-pixel `--mw-wood` rule, its
  horizon, with the hero's mountain, clouds and an `--mw-accent` sun on it,
  beside the text on wide pages and below it on phones. The footer rule
  carries the hero's wave. Cards, contact tiles and the CV file card have a
  one-pixel wood frame (a lighter line on the tiles) with the hero card's
  two-step corners. Contact badges are pixel-notched squares. Art pixels
  are 2 CSS px. Dialogs keep their rounded cards and show no skyline.
- **Settings.** The title shares the sticky header with Close. Graphics
  quality and reduced motion sit side by side where they fit and stack on
  phones. Lite mode has its own switch row. An expandable Controls guide
  shows both camera layouts for the current input type.
- **Prompts:** a small pixel label above the focused object ("Enter · Projects").
  On touch, a big interact button.
- **Game overlay (8.2).** The intro, pause and result cards use the same
  ocean-blue surface, cream text, stepped reveal and dither as the portfolio
  dialogs, with a sand primary action. The countdown and score sit below
  the menu. Touch buttons sit along the bottom edge.
- Contrast AA everywhere. A visible focus ring with a 2 px `--mw-accent`
  outline and a 2 px `--mw-ink` inner stroke on controls.
- Links are ink text with a 2 px `--mw-accent` underline. Accent text on paper
  is only 2.4:1, so the accent is never used for text.
- The field-journal frames on static content and cabin labels use the
  CSS-stepped `--mw-frame` with 2 px wood edges and notched corners.
- Motion: short (150–250 ms) eased fades and slides, or stepped reveals
  where the UI meets the pixel art (7d.2, 7d.6). None with reduced motion.

### First visit (Phase 7c)

The live island overview and the owner’s landing and beach mockups guide
the composition (7c.7a, D97). The island keeps the geometry, lighting and
camera lenses defined above.

- **Landing.** Ocean blue and cream carry across the header and hero.
  Pixelify Sans is reserved for the name and Inter is used for
  navigation and actions. On landscape screens at least 900 px wide the
  hero sits to the left of the island. Narrower screens place the hero
  below the map. The hero is a card in a one-pixel sand frame with stepped
  corners. A sand line-art skyline stands on its top edge: a snow-capped
  mountain, two flat clouds that drift a pixel about every 1.5 s, and the sun,
  which follows the island's time of day. It sets into the edge in
  `--mw-sun` at golden hour, rises pale in the morning and high in sand by
  day, and becomes a crescent moon with twinkling stars at night. A
  breaking wave stands on the bottom edge. At night every ocean surface of
  the landing turns `--mw-ocean-night`, the overview's night sea, so the
  island still floats on the page without a seam. The art uses whole pixels of
  3 CSS px beside the island and 2 px on phones and short screens. The role
  is an outlined sand label, so it never reads like a button. Explore is
  sand with a play triangle and View portfolio uses a cream outline with a
  briefcase; both span the card. Profile and email links use compact icons
  with accessible names and 44 px targets, aligned with the text under a
  faint divider.
- **Entrance (7d.2).** The name wipes in from the left in eight pixel
  steps over 480 ms. The role, pitch, actions and links then rise 0.5 rem
  and fade in, 100 ms apart, all done by 0.9 s. The island appears through
  a 4×4 ordered dither in eight steps over 320 ms, with 2 px cells. Both
  actions stand on a 2 px ledge in a darker mix of their own colour and
  press down into it, and the pins and profile icons press 2 px too.
  The hero card's skyline fades in with the actions, and its sun moves six
  pixels into place at 10 fps over 600 ms: it sets into the frame's edge at
  golden hour, and the morning sun, the day sun and the moon rise.
- **Exit.** Explore starts the flight at once and the landing steps out of
  its way. The pins pop out in reverse order, 120 ms each in two steps,
  25 ms apart. The hero card steps 24 px left and fades in four steps over
  240 ms, then leaves the page. The header's full bar rolls up and fades in
  the same four steps, so nothing shifts under the hero. Then the compact
  Menu and Settings buttons drop in together, 0.5 rem in three steps over
  180 ms, like the pins; the Map button drops in the same way once the
  flight lands. Reduced motion and Lite cut.
  Reduced motion and Lite mode show everything at once.
- **Loading.** The character stands on a small teal platform and waves to
  the viewer. The frames use the in-game model and scale in whole pixels.
  A sand progress bar shows asset loading. Reduced motion holds the
  character and the indeterminate indicator still.
- **Exploration.** The top links move into a compact Menu disclosure when
  Explore starts. Settings and a single Camera button share the menu's
  dark surface and cream border. Camera reveals the view controls on
  demand. It sits by the touch controls on tall phones. The
  controls hint sits bottom-left for wide, fine-pointer layouts
  and near the top on touch or compact screens, clear of camera buttons and
  the joystick. The desktop hint uses a stacked WASD keycap group and
  shows Enter for interaction, the current camera's look or rotate
  control and V to switch camera. Touch gets a short gesture guide. The hint appears 300 ms
  after each landing, lasts up to eight seconds and hides under dialogs
  and interaction prompts. Fades take 250 ms and respect reduced motion.
- **Island pins (7d.1).** Over the landing overview, the cabin, beach,
  campsite, ski lift and lighthouse each get a stepped ocean badge with a
  sand edge, a pixel icon in sand and a stepped tail pointing down at the
  place. Icons use two CSS pixels per icon pixel, three on screens 1440 px
  and wider. Hover, focus or a first tap lifts the pin 2 px, turns its edge
  cream and shows a card beside it: the place in the pixel font, one line
  in Inter and "Explore from here". Pins appear one after another in
  stepped 240 ms drops, and the card fades in over 150 ms. Reduced motion
  shows both at once.
- **Cabin marker.** A wood pin with an accent dot above a paper label: "The
  cabin" in the pixel font and "About, projects & CV" in Inter,
  `--mw-ink-soft`. The pin is a pushpin holding the label, and a stepped
  paper tail with a wood edge points down at the door. Built from CSS steps
  or an inline SVG with `shape-rendering: crispEdges`. It bobs 2 px in two
  steps once a second (stepped motion), and holds still with reduced motion.
  Off screen it hides. There is no edge indicator (D86).
- Colours come from the `--mw-*` tokens only. These pieces add no new hex.

### Map mode (8.9)

The overview fills the viewport while exploring. The five landing pins
keep their stepped badges and cards. Cards say “Travel here”, and the ski
lift card reads “Snowboarding starts here”. Map uses the same ocean and
cream styling as Camera and Settings, with a sand fill while active.
The menu and Settings stay in reach while the map is open.

## Review checklist (visual steps)

Before ticking a visual step, check the screenshot for:

- [ ] Pixels crisp, scale integer, no blur, no shimmer when the camera moves
- [ ] Looks good from all four views and in the zoomed-out view
- [ ] In explore mode at ground level: clean distance (fog, no moiré), closed undersides, sky matches
- [ ] Every colour from the palette, with warm (not grey) shadows
- [ ] Silhouettes readable, nothing thinner than 2 px flickering
- [ ] Outlines are 1 px with darker outer edges and lighter inner creases
- [ ] Light is smooth and warm, with no hard bands. Lights glow, organic shapes read round and built things stay crisp
- [ ] Density: no large empty areas near points of interest
- [ ] Matches the reference's composition, palette and mood (list differences)
- [ ] Budgets hold (draw calls and triangles shown in the `/lab` overlay)
- [ ] Home steps: the whole island is visible beside or above the hero at 390 × 844, 1280 × 720 and 1920 × 1080, and the flight lands with no jump
