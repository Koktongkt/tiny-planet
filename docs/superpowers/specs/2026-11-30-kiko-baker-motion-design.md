# Kiko the baker: her tables and her own actions (design)

## Why

Kiko should read as a **caring, creative, generous and friendly baker** from how she moves. Today she uses the generic
villager poses (a pumping knead, one arm out to sell) and kneads and sells into empty air in the square. KT pictures
her outside: sometimes kneading dough at a table, sometimes standing at a second table with a basket of bread selling;
when idle she looks around, waves happily, tries to gather customers, or chats. The bakery shop interior comes later.

## Goals

1. Two tables in the square at her existing spots (`OVEN`, `STALL` in `src/npc/routines.js`), shipped in the game:
   - **Kneading table**: a wooden work table with a floured top, a dough ball, a rolling pin and a small flour sack.
   - **Bread table**: a wooden table with a woven basket of buns and loaves, and a small price board.
   KT sees these first, before the actions.
2. The draft Kiko appears in the game in place of the old baker when `?dev=chibi-drafts` is on, so her actions can be
   reviewed with the real follow camera. Off by default; the shipped game keeps the old baker until KT approves.
3. Her own actions, posed in `ChibiKiko.jsx` on top of the shared life layer (as Ishi's smoke and laugh):
   - **Knead** (routine act `knead`): both hands push the dough away, fold it back, turn it; a real dough mesh on the
     table squashes and stretches with the push; a happy hum face; now and then a dusting of flour.
   - **Sell** (routine act `sell`): stands behind the bread table; lifts a bun from the basket, holds it out with both
     hands towards the square with a warm smile, puts it back; between offers a small sway.
   - **Call customers** (idle fidget): a cheerful beckon with one hand cupped by the mouth, then waving them over.
   - **Happy wave** (idle fidget): a big two-handed wave with a bounce of the heels, eyes squeezed happy.
   - **Look around** (idle fidget, existing `look`), **chat** (routine act `chat`): a warmer chat with nods and an open
     hand.
4. Each action has its mood on the face (happy, focus while kneading, calm), stays readable from the follow camera,
   and keeps to about 22 draw calls for her plus a few for props.

## Non-goals

- The bakery shop interior (later).
- Changing the shared villager poses or any other character's behaviour.
- New dialogue or game systems (selling, errands); this is look and motion only.

## Anti-goals

- Busy or bouncy motion (KT rejected the hop on her template): weight over bounce, rare things stay rare.
- A generic crouch or one-arm gesture standing in for kneading or selling.

## Approaches (KT picked 1)

1. **Kiko's own actions, as Ishi got his pipe and laugh** (picked): poses, props and timing in `ChibiKiko.jsx`, the
   profile in `motion.js`. Most work; the only way to show her personality.
2. Improve the shared knead/sell poses in `GhibliPerson.jsx`: cheaper, but every villager would knead and sell alike.
3. Profile settings only: fastest, but cannot add the dough, the bun or the beckon.

## Constraints

- Follow `docs/characters/chibi-animation-guide.md` (template rules) and the chibi skill: additive, frame-rate
  independent, reduced under `prefers-reduced-motion`; review with `tools/chibi-clip.mjs` from front, 3/4, side,
  behind and the game camera; show KT small steps for taste calls.
- Tables: one merged mesh each with outline, like the bench in `App.jsx`; placed with `Basis` at `OVEN` / `STALL`,
  facing the square; must not block paths or the camera.
- `npm run build` and `node --test tests/unit/*.test.mjs` pass; add motion tests for the new fidgets/acts.

## Order

1. Tables in the square, screenshots from the game camera for KT. **Stop for KT's review.**
2. Draft Kiko in the game behind the flag, standing at the tables with the current poses.
3. Knead, then sell, then call/wave/chat: each filmed and shown to KT before the next.

## Left to the builder

Exact table sizes and colours (matching the bench's wood), prop counts, timings and pose numbers; these are shown
to KT as images and clips for approval.
