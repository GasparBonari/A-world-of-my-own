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


## Reminders

None open. Done reminders move to [history/steps.md](history/steps.md#reminders).
