# A World of My Own — Product Specification

The source of truth for **what** we build and why. **How** is in
[ARCHITECTURE.md](ARCHITECTURE.md), the look in
[ART_DIRECTION.md](ART_DIRECTION.md), the order in [ROADMAP.md](ROADMAP.md).

## 1. Purpose

A personal portfolio that feels like stepping into Gaspar's own little world,
named for it: **A World of My Own**. The home page's tab and social card read
"A World of My Own · Gaspar Bonari", other pages end with his name, and the
header shows a small pixel-art island beside his name, also the favicon.
He's a senior full-stack developer who surfs, snowboards, travels and explores.
The site should:

- clearly communicate his professional experience;
- be memorable, distinctive and enjoyable to explore;
- show advanced frontend and engineering skill through the site itself;
- cost €0 to build and run (no paid assets, tools, services or domain);
- keep evolving over time without major rewrites.

It isn't the biggest browser game possible. It's a **small, exceptionally
polished world** with a strong visual identity. Quality over quantity.

## 2. Audiences

| Visitor | Time | Needs |
|---|---|---|
| Recruiter / hiring manager | 30 s | Name, role, experience, projects, CV, contact. Immediately, on any device, with no game skills. |
| Fellow developer | 2–5 min | Look around, see the craft, open a few projects, maybe view the source. |
| Explorer | 15 min | Walk everywhere, find details and easter eggs, play the mini-games. |

The site must work for all three at once.

## 3. Principles

1. **Content is never gated.** Nothing professional requires exploring,
   playing or finding something. Every section is in the always-visible menu
   and has its own URL that works without WebGL or JavaScript.
2. **The world is the presentation, not the container.** Content data knows
   nothing about the world. The world just opens content by id.
3. **Hybrid look:** real 3D geometry rendered as pixel art. Not a 2D pixel
   game, and not a generic low-poly site.
4. **Polish before breadth.** A new location only arrives once the existing
   ones look and feel finished.
5. **Fast and light.** Content first, the world streams in behind it.

## 4. The world

A small **volcanic island** in a warm ocean. Altitude explains the variety:
tropical beach at the shore → palms → mixed forest → pines → bare rock → a
snowy peak. Everything is one continuous, walkable space, about 6–7 screens
across, crossable on foot in ~30 s.

Rough layout (north is up; the camera looks from the south-east):

```
                          N
       ┌───────────────────────────────────────┐
       │     ▲  snowy peak (NW, behind all)     │
       │    ▲▲▲   ski lift (L)                  │
       │   ▲▲▲▲▲  pines                         │
       │  waterfall (L)          forest         │
       │  campsite (L)  ╲ river (L)             │
   W   │  forest         ╲                      │   E
       │              bridge (L)   ⌂ cabin      │
       │                            │       ✦ lighthouse (L),
       │                           path         │   E headland
       │  ~~~~~~~~~~ beach & surf spot ~~~~~~~  │
       └───────────────────────────────────────┘
                          S
            ocean all around · camera looks from the SE
            (L) = later phase
```

| Location | Role | Phase |
|---|---|---|
| **Wooden cabin** | Gaspar's workspace. Holds the whole professional portfolio. The heart of the island. | MVP |
| Beach & shore | Arrival point, ocean, palms, surfboards. Later the entrance to the surf game. | MVP (basic), later expanded |
| Forest & path | Connects locations; vegetation, rocks, density. | MVP (around the cabin) |
| Snowy peak | Visible landmark. Later ski lift → snowboard game. | MVP as backdrop, later playable |
| River, waterfall, bridge | Natural paths and life. | Later |
| Campsite (campervan, tent, campfire) | Life outside code: a lived-in camp scene, no panel. | Later |
| Lighthouse | Scenic landmark and night beacon. | Later |

**One home per section.** Each content section has exactly one place in the
world. The menu is the universal path to all of them.

## 5. The cabin: professional portfolio

A cosy wooden cabin on a clearing above the beach. When the player walks in,
the roof and the walls facing the camera fade away (cutaway) and the camera
steps closer. The
interior has a desk with a computer, bookshelves, a notebook, documents, a
phone, surfboards, travel decorations and personal objects.

| Object | Opens |
|---|---|
| Computer | **Projects** (list → project detail) |
| Bookshelf | **Skills** |
| Notebook | **About** |
| Documents | **CV** (PDF download) |
| Phone | **Contact** |
| Photos, surfboards, decorations | Decoration only |

There is no separate Experience section (owner, 2026-12-09, D91): the CV
carries the work history.

Interacting opens a **polished, readable panel** (proper typography, layout,
images), not a small retro dialogue box. The panel shows the same component as
the section's own page.

**Project detail** supports: summary, description, screenshots,
technical challenges, responsibilities and contributions, role and period,
GitHub link, live link. Every project is presented the same way. There is no
"featured" tier.

## 6. Character & controls

- The player controls a chibi 3D character that represents Gaspar (custom
  model; his look is described by him in ART_DIRECTION.md → Character).
- Animations: idle, walk, run, interact, sit, type at the computer. Later:
  surf, snowboard, emotes.
- The character looks relaxed at rest and in motion, and grins during the
  reach animation.
- **Desktop:** WASD / arrow keys to move, Shift to run, Enter / Space to
  interact, Esc to close, Tab to cycle nearby interactables. Clicking an
  interactable walks there and opens it.
- **Touch:** virtual joystick (bottom-left), interact button (bottom-right),
  tap an interactable to walk there and open it.
- **Map:** press M or choose Map while exploring to fly up to the island
  overview. The five landmark pins take visitors to those places. The ski
  lift pin marks the start of snowboarding. Esc or Map returns to the
  current spot and camera. Reduced motion cuts each flight.
- **Two camera modes**, switched with V or from the **Camera** control.
  The control opens the on-screen orbit, rotation and zoom options.
  - **Diorama**: follows smoothly at a fixed isometric angle, as
    crisp pixel art. Visitors can **rotate the view in 90° steps** (Q / E,
    two on-screen buttons, or a two-finger twist) to see behind buildings,
    and **zoom out one step** outdoors to see more of the island (mouse wheel,
    − / + keys, pinch, or a button).
  - **Explore** (third-person, like a video game, and the default after
    the arrival flight, owner 2026-12-09): the camera sits behind the
    character and orbits freely (mouse drag, drag on the right side of a
    touch screen, or hold Q / E). It's the same pixel-art rendering in
    perspective, so you can see the horizon, the peak and the ocean from
    ground level.
  - The cabin supports both camera modes. Explore has a closer orbit
    indoors. Menu travel and open panels use diorama and restore the
    visitor's camera afterwards. The last chosen mode is remembered.
- Movement, collisions, animations and camera must feel responsive and
  polished.

## 7. Navigation & the 30-second path

- `/` shows an HTML **hero** instantly: name, role, one-line pitch, and two
  actions: **Explore the island** and **View portfolio**. The world loads
  behind it as a **whole-island overview**, a living map with moving water,
  smoke and wildlife, so the first impression is the island, not a corner of
  it. The hero sits beside the island on wide screens and below it on
  phones. It never covers the island.
- **Arrival:** pressing Explore flies the camera from the overview down to
  the character in about two seconds. Any key or tap skips the flight, and
  reduced motion cuts straight to the end. After each landing, a short
  controls hint shows how to move and interact. A marker over the cabin
  shows first-time visitors where the portfolio is.
- The **menu** is always visible. The landing header shows About, Skills,
  Projects, Contact and CV directly. During exploration they are available from
  a compact Menu button. Choosing a section opens its panel immediately.
  If the visitor is exploring and the section has an island object, the
  camera travels to it behind the panel. In map mode the menu opens panels
  over the overview, with the player staying in place.
- Every section has a route (`/about`, `/skills`,
  `/projects`, `/projects/<slug>`, `/contact`, `/cv`)
  that renders as a normal, fast page. It's server-rendered, shareable and
  works without WebGL or JS.
- **Lite mode** (setting, and automatic without WebGL2) turns the world off
  and keeps the portfolio available. Settings is available during Explore.
  Visitors with Lite mode enabled can turn it off from the hero.

## 8. Mini-games (after launch)

Optional, simple to control, never required. A snowboard run lasts 45–90 s,
and a surf session lasts as long as the visitor wants.

- **Snowboarding:** take the ski lift, ride a procedurally generated downhill
  run. Steer, avoid trees and rocks, jump, do basic tricks, collect points,
  beat your record.
- **Surfing:** free ride on the island's own sea. Pick a board up off the
  sand, paddle out through the whitewater and duck-dive the broken waves,
  wait in the lineup, then catch a wave and ride its face. Each wave scores,
  and the record is the best wave. Paddle back in or tap Back to the beach
  to leave. The sets are visible from the shore at all times.

Snowboarding runs in **its own scene** with the same renderer and art style,
and the island is its entrance, not the course. Surfing plays in place on
the island's sea, because the waves are part of the island (D111). Both
share one game core: session states, input, scoring, local records and
overlays. Snowboarding comes first.

## 9. Atmosphere

Water, foam, wind in vegetation and drifting clouds make the island feel
alive even when idle. Chimney smoke, glowing windows and butterflies near
the cabin are part of the MVP. Before the games, wildlife spreads across
the island: birds, sea life and a few animals that react to the player, plus
blowing snow on the peak. Later: time of day from the visitor's
local clock (golden hour, night with lit windows, campfire and lighthouse),
weather (snow on the peak, occasional rain), boats, ski lift motion, easter
eggs. Audio (waves, wind, birds, fire) is optional and **muted by default**.

## 10. Accessibility & performance

- Professional content meets WCAG 2.2 AA: semantic HTML, keyboard
  navigation, focus management in panels, contrast, alt text.
- `prefers-reduced-motion` respected (instant camera cuts, calmer ambience).
- Runs well without a high-end GPU: quality tiers chosen automatically and
  overridable, mobile-friendly, adaptive resolution.
- Content is readable before the world has loaded.
- Graceful fallback when WebGL2 is unavailable or the context is lost.

## 11. MVP (v1 launch)

- The island with beach, forest around the cabin, a path, the ocean and the
  peak as a backdrop.
- The cabin, inside and out, with every professional section reachable from
  an object.
- The playable character with idle, walk, run, interact, sit and type,
  plus keyboard and touch controls.
- Hero, menu, panels, content routes, lite mode, settings (quality, reduced
  motion), SEO metadata, WebGL fallback.
- Fixed golden-hour lighting.
- Deployed on a free host and free (sub)domain.

## 12. Later (not before v1)

Mini-games, campsite, lighthouse, river and waterfall, time of
day, weather, audio, birds, boats, ski lift, vista points (wider framed views
from the peak or the lighthouse), a map mode (fly back to the overview and
pick a place from pins, arriving with the game entrances), emotes, easter
eggs, i18n.

## 13. Constraints

- **€0:** free tools (Pixelorama/LibreSprite, Krita/GIMP; Blender optional), free
  assets (CC0 preferred), free hosting and (sub)domain.
- 3D models are made as TypeScript generators by coding agents (Codex, Claude
  Code) or by hand, following MODEL_BRIEF.md. ChatGPT is used for concept art
  and references.
