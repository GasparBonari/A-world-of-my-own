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
5. Tick the box (`- [x]`) and add an entry at the end of
   [history/changelog.md](history/changelog.md): what changed, what you
   measured and what you checked. **Don't commit.** Suggest a message
   instead, e.g. `feat(render): 1.2 pixel pipeline with camera snapping`.
6. If a step is too big, split it here (`2.3a`, `2.3b`) before coding.
   Deviations from spec or architecture go in
   [ARCHITECTURE.md → Decisions](ARCHITECTURE.md#decisions) in the same change.
7. Values marked *(tune)* in the docs may change in any step. Update the doc
   where they're defined.
8. When every step of a phase is ticked, move the phase's text to
   [history/steps.md](history/steps.md).

Legend: **Files** = main files to create or edit · **Accept** = done when all true.

v1 launch = end of Phase 6. Phases 7 to 11 are split into steps. Ideas after Phase 11 are outlined and get split
into steps when Phase 11 is done.

This file holds only the open steps. Finished steps, phase by phase, are in
[history/steps.md](history/steps.md), and the changelog is in
[history/changelog.md](history/changelog.md). Look there when a step depends
on finished work or cites an earlier changelog entry.

---

## Phase 6 — Checks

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

## After Phase 11 (outline)

SPEC §12's remaining ideas, split into steps when Phase 11 is done:
emotes, and i18n of the content (Spanish, if the owner targets
Spanish-speaking roles).

---

## Reminders

None open. Done reminders move to [history/steps.md](history/steps.md#reminders).
