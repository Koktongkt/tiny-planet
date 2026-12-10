<!-- Same rules as CLAUDE.md (Claude Code reads that one, Codex reads this one): keep the two in step. -->
# Tiny Planet: rules for every session

## Nothing walks through anything solid

Before you add or move any world asset, villager spot, routine, pace line, walk, interaction or animal, read
`docs/blocking-framework.md` and follow it. In short:

- Every solid outdoor thing is registered in the one blocker list (`src/world/blockers.js`, `addBlockers` in
  `src/App.jsx`) in the same change that places it. No private collider lists.
- Villagers and outdoor animals move with `navRoute` + `pushOut`; their spots and walk lines stand clear of blockers.
  Only blockers marked `usable` (and listed in `ALLOWED_USES`, `tests/smoke/footprints.spec.js`) may hold a spot.
- Prove it: `tests/smoke/footprints.spec.js` must pass, and after routine or layout changes run
  `npm run audit:footprints` (with `npm run dev` running) and report its result.
