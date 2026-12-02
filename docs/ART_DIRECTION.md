# my_world — Art Direction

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

## Visual references

`docs/art-references/` holds the visual targets: concept art made with
ChatGPT by the owner, plus any photos he adds. Expected files:

| File | Shows |
|---|---|
| `island-overview.*` | The whole island from the game camera angle: biomes, cabin, beach, peak |
| `cabin-exterior.*` | The cabin, its clearing and the path down to the beach |
| `cabin-interior.*` | The cutaway interior with desk, computer, shelves, decorations |
| `character.*` | The character: proportions, outfit, colours (front + three-quarter view) |

How to use them: match **composition, palette, density, mood and
proportions**. Don't trace details. AI concept art has uneven pixel sizes and
painterly perspective, and we rebuild everything on our grid and palette.
Never ship a reference image as an asset. When a reference contradicts a rule
here, the rule wins, unless the owner updates it.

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

1. **16 px per world unit (PPU 16).** A 1 m cube face is 16 px wide on screen.
2. **Buffer ≈ 640×360** on desktop, scaled by an integer. Never non-integer,
   never smoothed.
3. **Camera dimetric 45° / 30°**, orthographic. Ground lines run at 2:1.
   Model fronts (+Z) and right sides (+X) face the viewer.
4. **No mipmaps, nearest filtering, no MSAA.** Edges are hard pixel stairs.
5. **Minimum feature size: 2 px = 0.125 units.** Anything thinner flickers or
   vanishes. Prefer ≥ 0.25 for anything that must read (handles, frames,
   chair legs). Exaggerate small props.
6. **Stepped motion.** The character animates at 12 fps and VFX at 8–12 fps.
   Wind sway and water flow are continuous but low amplitude.
7. **Camera locked to the pixel grid** (snapping). Static scenery never shimmers.

## Palette

Single source: `art/palette/palette.json`. Ramps have up to 4 shades ordered
from `_0` (darkest) to `_3` (lightest). `outline` has only `_0`.
Swatch names are `<ramp>_<n>`, e.g. `wood_2`.
Starter values *(tune in 1.7)*:

| Ramp | _0 | _1 | _2 | _3 | Use |
|---|---|---|---|---|---|
| `wood` | `#4a2c23` | `#7a4a32` | `#a8683f` | `#d09a5b` | planks, furniture, frames |
| `log` | `#2f2220` | `#4f3529` | `#6e4b35` | `#8f6745` | cabin logs, bark, dark timber |
| `roof` | `#4b2027` | `#7d3434` | `#b04f3f` | `#d7785a` | roofs, accents |
| `stone` | `#3d3a45` | `#5f5b66` | `#8a8590` | `#b8b2b5` | chimneys, cut stone, paths |
| `rock` | `#3b2f33` | `#5c4a4a` | `#82695f` | `#a88d7a` | volcanic rock, cliffs, boulders |
| `sand` | `#a7744d` | `#d3a066` | `#eecb8c` | `#fbe7b5` | beach, dry paths |
| `grass` | `#2f4a32` | `#4d7038` | `#7a9a45` | `#a8c25c` | ground cover |
| `leaf` | `#1f3a33` | `#2f5a3f` | `#4b7f45` | `#7aa65a` | broadleaf trees, bushes, palms |
| `pine` | `#18302f` | `#25473f` | `#36624b` | `#4e7f58` | conifers |
| `water` | `#173a52` | `#1f6072` | `#2f8f8f` | `#63c3b0` | ocean depth bands, river |
| `foam` | `#8fc7c0` | `#bfe3da` | `#e6f5ef` | `#ffffff` | foam, waterfall, highlights |
| `snow` | `#8f9bb3` | `#b8c3d6` | `#dfe6ef` | `#ffffff` | snow cap, snow props |
| `cloth` | `#263552` | `#3a5584` | `#5a7fb5` | `#8fb1d9` | fabric, denim, blue accents |
| `mustard` | `#6b3a1f` | `#a85d2a` | `#e08d3c` | `#f5bd62` | warm fabric, boards, books |
| `skin` | `#6b3f2f` | `#a0644a` | `#d0956e` | `#ecc39a` | character skin *(set to owner)* |
| `hair` | `#22181a` | `#3d2a24` | `#5e4232` | `#85613f` | hair, beard *(set to owner)* |
| `metal` | `#2b2f3a` | `#4a5160` | `#7a8394` | `#b4bcc8` | hardware, lamp, computer, van |
| `paper` | `#8c7a66` | `#c2ae90` | `#e6d7b8` | `#fbf3df` | books, documents, notebook |
| `emissive` | `#ff9b3d` | `#ffc25c` | `#ffe08a` | `#fff3c4` | **unlit**: windows, lamps, screens, fire |
| `outline` | `#2a1f2d` | — | — | — | character outline, darkest accents |

Rules:
- **No colour outside the palette.** Need one? Add a shade or ramp here and in
  `palette.json`, then rebuild the atlas.
- Models use shades `_1`–`_3` for faces. `_0` is for deep crevices, seams and
  trim. Lighting provides the light and shadow, so don't paint shadows into
  models.
- **Shadows are warm, never grey:** the shadow band tints toward
  `#5a3a5e` (dusky violet) at golden hour *(tune)*.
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
`path_dirt` and `path_sand`. `rug` and `books` are planned for the cabin.

## Light

- **One warm sun** (golden hour: low, from the south-west, so the camera
  sees lit fronts with long shadows to the north-east *(tune)*), plus sky and
  ground ambient.
- **3 light bands**: lit, mid, shadow *(tune)*. Hard edges, no gradients.
  Dithering only at the band borders on large surfaces.
- **Hard shadows** with crisp pixel edges, warm tinted.
- **Emissive** (windows, screen, lamps, fire) is always full-bright. At
  golden hour windows glow softly. At night they're the main light.
- Fog: low-lying warm haze over the ocean horizon and around the peak,
  quantised into 2–3 bands.

## Outlines

- 1 px, computed in post. Outer silhouettes take the darker neighbouring
  colour shifted toward `outline`, never pure black.
- Inner creases (roof ridges, table edges) get a 1 px **lighter** highlight
  on the lit side. This is the key "crafted" detail.
- The character always has a full outer outline so it reads on any background.

## Shape language

- **Chunky and slightly exaggerated.** Thick roofs, fat trunks, oversized
  doors and windows, generous overhangs. Readable silhouettes beat accuracy.
- **Low poly, flat shaded.** Bevels only if they're ≥ 0.125 units (2 px).
  Cylinders use 6–8 sides, and 12 only for big round features.
- **Slight irregularity** (a leaning post, uneven logs, varied tree heights)
  makes it feel handmade. Use seeded randomness in scripts, not chaos.
- Real-world scale with small props exaggerated: door 2.2 × 1.2, table height
  0.8, chair 0.5, bookshelf 2.0, surfboard 2.1 long, palm 6–9, pine 5–10,
  cabin storey ~2.8 *(tune)*.

## Character

A chibi version of Gaspar, about 1.8 units tall (≈ 29 px). The head is about
⅓ of the height. Big readable hair, simple face (2 px eyes), 
short legs, chunky feet and hands. Silhouette first: you should
recognise him at 29 px from hair, outfit colours and posture.

### Character Appearance

- **Hair:** Dark brown, straight, with a messy textured top and a short mullet.
- **Facial hair:** Light stubble, clean and natural.
- **Skin tone:** Light to medium, slightly sun-tanned.
- **Body type:** Lean, athletic build, approximately 177 cm and 70 kg.
- **Top:** Relaxed, oversized off-white T-shirt.
- **Bottoms:** Dark olive or beige shorts.
- **Shoes:** Black-and-white Nike Air Max 90-style sneakers.
- **Accessories:** Black wristwatch, small black travel backpack and optional sunglasses.

### Environment-Specific Outfits

#### Default Exploration Outfit

- Off-white T-shirt.
- Olive shorts.
- Black-and-white sneakers.
- Black backpack.

#### Surfing Outfit

- Black wetsuit or dark boardshorts, depending on the environment.
- Barefoot.
- Off-white surfboard with a muted teal stripe.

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

## UI

The UI is HTML at native resolution, a warm "field journal / wooden cabin"
feel, but clean and modern underneath. It must read like a professional
portfolio.

| Token | Value | Use |
|---|---|---|
| `--mw-paper` | `#fbf3df` | panel background |
| `--mw-ink` | `#2a1f2d` | body text |
| `--mw-ink-soft` | `#5c4a4a` | secondary text |
| `--mw-wood` | `#7a4a32` | frames, buttons |
| `--mw-accent` | `#e08d3c` | links, focus ring, highlights |
| `--mw-sea` | `#1f6072` | secondary accent, tags |

- **Fonts:** *Pixelify Sans* for short labels, prompts, menu items and
  headings ≤ 4 words. *Inter* for all body text, lists and long content.
- **Panels:** large, generous padding, max width ~760 px of text, real images,
  clear hierarchy. Subtle pixel-art frame (a 9-slice border image or a
  CSS-stepped border) and nothing heavier.
- **Prompts:** a small pixel label above the focused object ("E · Projects").
  On touch, a big interact button.
- Contrast AA everywhere. A visible focus ring (`--mw-accent`, 2 px).
- Motion: short (150–250 ms) eased fades and slides. None with reduced motion.

## Review checklist (visual steps)

Before ticking a visual step, check the screenshot for:

- [ ] Pixels crisp, scale integer, no blur, no shimmer when the camera moves
- [ ] Every colour from the palette, with warm (not grey) shadows
- [ ] Silhouettes readable, nothing thinner than 2 px flickering
- [ ] Outlines are 1 px with darker outer edges and lighter inner creases
- [ ] Density: no large empty areas near points of interest
- [ ] Matches the reference's composition, palette and mood (list differences)
- [ ] Budgets hold (draw calls and triangles shown in the `/lab` overlay)
