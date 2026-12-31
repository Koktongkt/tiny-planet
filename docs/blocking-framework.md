# Blocking framework: nothing walks through anything solid

Every outdoor mover (the player, every villager, every outdoor animal) treats solid things the same way. This page is
the rule book. Follow it whenever you add or move an asset, a villager spot, a routine, a pace line, a walk, an
interaction or an animal. The checks below enforce it in CI.

Code: `src/world/blockers.js` (the list and the maths), registered in `src/App.jsx` (search `addBlockers`).

## The five rules

1. **One list.** Every solid thing outdoors is in `BLOCKERS` (`addBlockers(kind, list, opts)`). Don't keep a private
   collider list in a component, a routine or a pet. The player's `COLLIDERS` *is* `BLOCKERS`.
2. **Every solid asset is registered when it's placed.** A new house, stall, tree, rock, fence, cart park, statue,
   table or well gets a blocker in the same change that puts it in the world. Use a circle `{ n, r }` (r is an angle:
   `worldUnits / R`) for round things and a box `{ n, fwd, hw, hd }` (half sizes in world units) for long or square
   ones. Size it to the footprint you can see at foot height (the trunk, not the canopy; the walls, not the eaves).
   `who: ['villager', 'pet']` is for an outline the player already meets another way (the market's boxes, the hut
   deck: she has `crossesHut` and her own circles); otherwise leave `who` out so it stops everyone.
3. **Routines route, and are pushed out.** Villagers and outdoor pets get from spot to spot with `navRoute` (in
   App.jsx: `routeVillager`), which goes round every blocker near the line. Every step then goes through `pushOut`,
   using the same footprints as the player. That push-out is a safety net, not a design tool: a routine that needs it is
   a bug (the audit reports it).
4. **Spots stand clear.** A villager's spot, a pace line, a pet's perch or visit must stand outside every blocker. The
   only exception is a blocker marked `usable` because standing in it is the point (the hut deck with its seats, the
   lake and the bay that the dock and quays reach over). The villager heading to such a spot ignores just that blocker
   (`usedBy`), and stays able to step back out of it when they leave. Each use is listed in `ALLOWED_USES`
   (`tests/smoke/footprints.spec.js`) with its reason. Never mark something usable to make a check pass.
5. **Walk lines stay clear.** Nothing solid sits on a walk line: the path loop the walkers follow (trees step off it in
   App.jsx: search `walk line`), a pacer's line (`clearPaceLine` trims a bad one at startup and the audit reports the
   trim; fix the data, as `MILL_LINE` in npc/villagers/oldWorld.js does), a `drift` spot's sway, or a route's corridor.

The daybook walkers (Sota and Ren, `docs/characters/daybook.md`) list every stop in `plan`, so the audits check them. Ren's
easel is a moving actor while it stands, not a blocker.

## Route calculations

On a goal change, `walkingClearance` scans usable scenery once. A seat shared by the
origin and destination stays usable. Remove an origin-only exemption as soon as
the villager steps clear, including the first step after a conversation.

The [router](../src/npc/route.js) projects each candidate corner onto each obstacle
in double precision for one search. Above 1 MiB of projections it computes them on
demand. Keep the original corner order, strict distance comparison, slab boundaries
and clearance. Recalculate on the next search because nearby actors can move.
Run `node --test tests/unit/{blockers,route-projection}.test.mjs` and the live audit below.

## Moving contacts

The [actor index](../src/physics/actorSpace.js) orders live positions along one
axis. It updates on each accepted step and removal. A candidate must be within
the full travel distance plus both radii. Keep the exact swept tests and first
registered contact for ties, even when another candidate is closer.
Check warps, repeated registration and body size changes with the
[actor tests](../tests/unit/actor-index.test.mjs).

While checking seats, test reach before reading reservations. Query the current
occupants for every in-range seat and leave the stand-up action available.
Shizuka's facing priority only matters when a tea stool can offer a seat.
Run the [prompt tests](../tests/unit/seat-prompts.test.mjs) and the phone and
desktop dialogue specs when changing interaction priority.

## Player movement at a solid edge

[Player walking](../src/world/playerWalk.js) checks the requested step against nearby player blockers,
including rotated boxes. It also checks the yard gate, market fence, hut, water, bridges and Keeper’s Peak.
When the direct stride is blocked, the controller tries progressively more sideways steps, keeping the
first clear one. Manual input can change sides immediately. A ground tap can follow a corner back towards
the destination and stops after three seconds without progress. The interaction retains its original
destination, including a collectible’s exact pickup stance. Release, rebound and scripted seating do not
initiate a detour.

Check each candidate with the same terrain and obstacle rules. The moving actor check runs last, before
measuring the actual distance for gait. If an interaction or old save puts a player inside an object,
allow steps out without letting the player move farther in. Keep room furniture and museum display case
geometry in their own floor resolvers. [Room movement](../src/physics/roomWalk.js) uses those resolvers
to try a sideways step on manual contact, leaving the cottage tap route in control of its own turns.

Run `node --test tests/unit/player-walk.test.mjs` for direct and tapped movement, closed and open
gates, diagonal bridge travel, hut and pond approaches, occupied ground and indoor furniture. In the
game, check a walk and a run into a tree, a stall corner, a dock edge and a narrow gap, then tap a
collectible beyond a solid and confirm that its prompt and handoff still work.

## Checklist for a change

- New solid asset → `addBlockers` with the right shape and size, in the same change.
- New or moved villager spot, pace line, path offset, market visit or farm chore → run the checks below.
- New outdoor animal → move it with `navRoute` and `pushOut` (`who: 'pet'`), and register its fixed spots with
  `auditSpots('pet', name, spots)` (see `src/world/MarketCalico.jsx`).
- Something meant to be stood in (a new dock, seat, stool or deck) → mark its blocker `usable`, add the villager and
  reason to `ALLOWED_USES`.
- Never fix a failing check by moving the blocker off the thing you can see, shrinking it below its footprint, or
  widening `ALLOWED_USES` without a reason a reviewer can check in game.

## The checks

| Check | What it covers | How to run |
| --- | --- | --- |
| [Player walk audit](../tools/player-walk-audit.mjs) | Projects the live scenery onto player steps, checks escape from corners and tests each pickup approach. Review `noAccess` for objects inside water or other solid surfaces. | With the production preview running, `BASE_URL=http://localhost:4173/ node tools/player-walk-audit.mjs` |
| `tests/unit/blockers.test.mjs` | the maths: routes go round, push-out leaves nothing inside, usable rules, pace trimming | `npm run test:unit` |
| `tests/smoke/footprints.spec.js` (`@quick`, see [CI Phase E](ci-architecture.md#which-changes-need-a-browser)) | every villager's plan spots, every routed walk between consecutive spots, every pace line, the path loop, pet spots (`window.__planAudit()`) | `npm run build && npm run test:smoke -- -g footprints` |
| `tools/footprint-audit.mjs` | the real thing: plays every villager through a few in-game days at 40x speed and checks every footstep (`?footprints`, `window.__footprintAudit()`) | `npm run dev`, then `npm run audit:footprints` |

The live audit prints `hits` (steps inside a blocker: must be 0), `pushes` deeper than a 3 cm scrape (a routine
walking through something: must be 0) and `uses` (the usable blockers stood in: read them). Run it after any change
to routines or the world layout; it takes about 6 minutes per in-game day on a laptop without a GPU.

Debug in the browser: open the game with `?footprints`, then in the console `__planAudit()`, `__footprintAudit()`,
`__footprints()` (the raw traces) and `__blockers` (the list and helpers).

## What the first inspection found (2026-12-10)

Run over four in-game days before this framework, villagers went into solid things 39 times (each a villager and
obstacle pair). All fixed:

- Five path walkers (mother, tall teen, cap boy, old lady, the postman) walked through nine trees on the path loop.
  The forest trees were placed against the path with only 140 samples round the whole loop (one every ~0.47 units),
  so trees between samples landed on the trail. Trees now step off the walk line (1440 samples).
- The miller girl's carrying line ran through the base of the first windmill (the line was centred in it). Now it
  is the clear stretch beside it (`MILL_LINE`).
- Hana walked straight through Grandma Fuku's stall and past Kiko's table: her `drift` spots skipped routing. Now
  drift only sways once she has arrived; the walk there is routed.
- Routes only knew about the market's stalls and tables. They now know every blocker (trees, houses, the hut deck,
  windmills, rocks...), so the farm wife's cart run and the farmers' yard hops go round the hut instead of across it.
- Kinako the calico only routed round the market. She now uses the same router and push-out.

## Moving characters

For actors that share ground, use `actors` and `bodyRadius` from `src/world/blockers.js`. Keep using the static route and scenery checks above. After those checks, call `actors.place(owner, normal, radius, valid, automatic)` with a stable owner. Pass the accepted position back to the movement controller before measuring stride or rendering. The optional `valid` callback rejects a sidestep into a wall, water or an inaccessible surface. The traveller tries both passing sides while actively steering or walking to a tap. Passive motion uses manual mode. Automatic movers try passing on either side. The store keeps a copy of the last accepted position so scratch vectors can be reused.

A body holds its space during idle, sitting and sleep. Test a proposed seat or resting point with `actors.available(normal, radius, owner)` and allow extra room for head movement and arrival tolerance. Remove the owner when hidden, carried, airborne above contact height or unmounted. Grounded wildlife in a Basis or Frame can use `useGroundBody`. The house uses `roomActors.floor` in its own coordinates. The stationary museum host shares a position with the museum layout.

The solver checks the full movement segment. Discontinuous relocations larger than 1.5 world units check the destination only. These circular footprints address body movement. Individual sleeves, ears and other animated details still need visual checks.

Run `node --test tests/unit/actor-space.test.mjs` for contact, passing, occupied seats and crowd tests. The villager footprint audit checks scenery separately.

### Making way

[`src/npc/makeWay.js`](../src/npc/makeWay.js) runs before `actors.place`, which stays the last word.

- `makeWay` finds the first person a walker would come within 0.29 units of in the next 3.5 seconds, her included, and returns a sideways speed. Head on, both keep right. The side is chosen once per meeting and tested against blockers and water. A slightly faster follower drops back.
- `standing` gives `navRoute` a box for each person standing on the current leg. `occupied` skips a waypoint someone is standing on. Without it a walker shuffles in place forever.
- `goRound` puts the two together for every walker, and for walks to and from the meadow once they get no nearer for 1.2 seconds. The way round has to stay on dry ground. On a bridge there may be none: they stop within 0.45 units and wait until the person moves on. Without the water test they step off the boards and get pushed back again and again.
- A place beside somebody who is walking (Yui with Sachi, `src/npc/yuiFamily.js`) has to be open ground. Try the other side, then behind. A place inside a stall keeps both of them there: one walks into it and the other waits.
- Path and pace walkers keep a sideways offset (`L.aside`) from their clock. `catchUp` limits their return to 1.6 times their walk and holds the clock when they fall 0.5 units behind. Never let the clock run ahead of a blocked walker, or they sprint.
- Two movers stuck together for 0.7 seconds: the earlier one in the cast waits and the other walks round.
- `actors.touched(owner)` names whoever stopped the latest step.
- Masaru and the bee family own their paths, so `steer` does all of this on the path itself. See [how they join](characters/shared-motion.md#masaru-mitsuki-and-koharu-23-december-2026).

Over about 95 seconds of play, contacts fell from 19 to 1 and path walkers' top speed from 20 to 0.37 units a second. Run `node --test tests/unit/make-way.test.mjs tests/unit/actor-space.test.mjs` and the live footprint audit after a change.

### Lake crossings and cart traffic

Keep the pier, Jiro’s route and mooring aligned with `LAKE_DOCK_B`. Check both bridge rails with diagonal input. Boarding uses the shared action bubble on the deck while facing the boat. Alighting requires returning to the berth with a free landing spot.

Hoshino uses `src/npc/fieldRoute.js` for the bank and village bridge. The plan audit checks each directed pair of field stops, including skipped shifts, against water and scenery. A circular lake's bounding square can contain both endpoints, so ordinary obstacle routing alone can miss the crossing.

`src/npc/traffic.js` gives Sachi's loaded cart room ahead of the handles. Walkers check the verge on both sides before stepping aside. Keep the shared actor collision check after the avoidance step. Run `node --test tests/unit/lake-traffic.test.mjs tests/unit/actor-space.test.mjs`, both lake mobile smoke tests and the live footprint audit when changing this behaviour.
