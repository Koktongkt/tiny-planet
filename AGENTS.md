# Tiny Planet: rules for every session

A cozy watercolour-toon tiny planet, every mesh made in code (Vite, React, React Three Fiber, three.js). These rules
apply to every change. Each section links to the full doc; read it before working in that area.

## Where these rules live

This file is the only copy. Codex and other agents read `AGENTS.md`; Claude Code reads `CLAUDE.md`, which holds just
one line, `@AGENTS.md`, to import this file. When you add or change a rule or a project note (including "remember
this"), write it here in `AGENTS.md`. Never write to `CLAUDE.md`: `tests/unit/agent-docs.test.mjs` fails if it holds
anything but the import. Notes for one person only belong in their own user memory, not in the repo.

## Shared frameworks

Use the [framework index](docs/README.md) to find the guides for all systems a change touches.
For any platform, follow `docs/living-soundscape.md` when changing audio or actions with sounds. Keep music
instrumental and separate from ambience, voices, animals, foot contacts and activity effects. Mixed previews
stay out of runtime assets. Tie each sound to its actual source, behaviour and listener.
For characters, start with the [character directory](docs/characters/README.md).
For pets and wildlife, follow the [animal framework](docs/animals.md) for models, ink, movement and review.
For every feature that loads, creates, retains or releases resources, follow the
[A–D memory checklist](docs/memory-framework.md#memory-checklist) before implementation and at review.
This applies across development tools and build targets, including desktop, mobile web and installed apps.

When adding, moving or replacing a shared framework, update its index entry, implementation links and verification
steps in the same change. Keep one authoritative guide per topic. Platform files only point here and to the index.

## Taste calls go to KT

Anything about the look, colour, shape, motion or feel: show KT side-by-side images (reference or previous, then
new). Where it's a matter of taste, offer a small ladder of equal steps. Commit only what KT picks, and record the
outcome in the area's doc. Don't start a new character until KT asks.

## Look

Full rules: `ART_DIRECTION.md`.
- 3-step toon shading with the shared materials (`MAT`, `RAMP` in `src/props/kit.js`), warm brown ink outlines
  `#4a3a35` (never black), the pastel palette in `ART_DIRECTION.md`. Soft, round and handmade.
- Everything is first-party and made in code: no third-party models, textures, icons or sounds (`ASSETS.md`).

## World assets (props, houses, trees, plants, zone pieces)

Full checklist: `docs/world-asset-framework.md`.
- Build with the prop kit or the existing families (houses as data in `src/props/houses/styles.js`, the vegetation
  and tree kits). Review alone in `/propstudio.html?id=<prop>` first.
- Sizes are in world units (`R = 10.4`, angle = units / R). Place with `dir`, `around` and `place` / `<Surface>`.
- Don't add, remove or move calls to the shared `rnd()`: it shifts every later placement. A new scatter gets its
  own seed.
- Keep off the path, water, bridges, gathering spots, villager spots, walk lines and her yard.

## Nothing walks through anything solid

Full rules: `docs/blocking-framework.md`.
- Every solid outdoor thing is in the one blocker list (`src/world/blockers.js`, `addBlockers` in `src/App.jsx`),
  registered in the same change that places it. No private collider lists.
- Villagers and outdoor animals move with `navRoute` + `pushOut`; their spots and walk lines stand clear of
  blockers. Only blockers marked `usable` (and listed in `ALLOWED_USES`, `tests/smoke/footprints.spec.js`) may hold
  a spot.
- A change to one villager must not change anyone else's days. Run `npm run village:record` after any routine, event or
  villager change and accept only the people it is meant for (`docs/characters/village-record.md`). Each day is
  written in the villager's own file (`src/npc/villagers/`), never by name in the walker. New villagers go at the end of
  the walker list. Shared trips and visits are booked, never started over somebody's plans
  (`docs/characters/village-diary.md`).
- What a villager says is in their own file (`src/talk/chats/`). A line must be true when it is said, and talk never
  changes anybody's day (`docs/characters/village-talk.md`). Their stories are quests told in the same box
  (`src/stories/`, `docs/characters/village-stories.md`). Small things that happen by chance play where a villager
  already is and send nobody anywhere (`docs/characters/village-moments.md`).
- After routine or layout changes, run `npm run audit:footprints` (with `npm run dev` running) and report the result.

## Shadows and light

Full rules: `docs/outdoor-lighting.md`.
- Outdoor pieces go under `<OutdoorScenery>` (solid meshes receive shadows, bigger ones cast). Instanced sets opt in
  with `shadows` only for trees and important silhouettes. Keep grass, outline hulls, particles and glows out of the
  shadow pass.
- No new lights: night glow and lamp pools are decals or emissive materials. Swaying things use the shared wind
  (`wind.time`, `windify`); plants and trees follow the season hooks.

## Characters

Start every new character and migration with [the six-phase guide](docs/characters/six-phase-guide.md). Record selections in the character framework after review.

Use the `chibi-character` skill (`.claude/skills/chibi-character/SKILL.md`): her build is the locked template, about
22 draw calls per character, and motion follows `docs/characters/chibi-animation-guide.md`.

## Performance

- Reuse shared builders and immutable resources. Give each new cache or graphics allocation an owner and a cleanup
  path. Release borrowed resources through their owner. Keep mutable pose and gameplay state separate.
- Preserve full visual quality, animation timing, interactions and simulation when managing memory. Investigate a
  regression before changing anything that players see. Never cut detail, delay gameplay or loosen checks to pass.
- The startup chunk stays at or under 180 KB gz (CI fails over 200). New systems load lazily (`React.lazy`,
  `import()`, idle slots in `src/boot.js`).
- Draw-call and triangle caps per view are in `tests/perf/budget.json`. Don't grow the `overrides`; raising a cap
  needs the owner's OK and a dated note there.
- Instance repeated things, cull far ones, and don't allocate in per-frame code.

## Saves

Change the save format only by bumping `SAVE_VERSION` and adding one migration step in `src/save/schema.js`, with a
unit test. Old saves must still load.

## Checks before you finish

Use the [CI/CD A–K checklist](docs/ci-architecture.md#ci-and-deployment-checklist) in every coding tool.
Before opening a PR, check the entire diff, including both paths of a rename, against [CI Phase E](docs/ci-architecture.md#which-changes-need-a-browser).
Before merging, verify the latest target and passing checks for the exact PR head. Recheck after any update.
After merging, verify the merged commit's CI and Pages runs separately. Report what ran, what was skipped or
reused, and any outstanding failures. When changing CI/CD, update the shared guide and its tests in the same PR.

- Always run `npm run lint`, `npm run test:unit`, `npm run build` and `npm run perf:budget -- --startup-only`.
- When Phase E confirms that every change is an eligible Markdown guide or standalone unit spec, those four
  checks suffice. CI selects this automatically. Report skipped browser checks as skipped.
- For any other change or uncertain diff, run `npm run test:smoke -- --grep @quick` and the relevant checks below.
  For menus, animation timing, saves, fishing or gathering, run the full affected specs before merging or include
  `[full regression]` in the same-repository PR description before opening it or pushing the next commit.
  In a smoke test, wait for game time with `waitFrames`, never seconds.

For changes that affect memory, serve the production build with `npx vite preview --port 4173 --strictPort`.
Run `npm run perf:memory -- http://localhost:4173/ --suite startup` and the relevant suites from the
[memory framework](docs/memory-framework.md). Report changes against the baseline and distinguish browser
measurements from real iPhone checks in Safari and the Home Screen app.

For in-game changes, inspect the result (`?out&at=<place>`, `?t=day|dusk|night`, `?view=orbit`, touch with `?touch=1`).
Update the docs your change touches, in the same change.
