# Camphor climbers, tree-living monkeys and a spread-out meadow (design)

Status: built, 23 December 2026. Current rules are in `docs/camphor-forest.md` and `docs/meadow.md`; this file records
the choices. The drafts were removed when the real versions landed. Two details changed while building: the grass keeps
its five places for small animals instead of growing to 11, and climbing pairs start at 1.36 units apart.

On 24 December 2026 KT widened the climbing trees from four pairs to the whole forest, with groups of three and four.

## Intent
KT wants both places to feel alive wherever you wander. The forest's ivy read as stuck-on tiles, the monkeys lived on
the ground and used plank-like branches for a few seconds, and all five meadow animals shared one half-unit patch.

## What KT picked (22–23 December 2026)
| Part | Pick |
| --- | --- |
| Ivy | B, joined to the tree (step 2): hugs the bark, woody stems, warm greens, mossy bark, leaves creeping over the roots |
| Vines | A's look, redesigned to cost less: thin blades with the ink drawn inside the leaf edge. Version 1, the same shape as A |
| Climbing trees | B, two levels (KT did not object to this default) |
| Tree to tree | Yes, between neighbouring climbing trees. This replaces "no tree-to-tree shortcuts" in `docs/camphor-forest.md` |
| Landing | The bough stays fixed at the trunk. Only the tip gives, a little |
| Motion | The agile tree movement is approved. The same body and energy now also drive every ground move and action. KT chose the calm and lively mix, the corrected walk and dash, and the same body for Silver |
| Troop | Two more capuchins: six in all, plus Silver on Silver's usual days |
| Meadow | Five rabbits and six birds, spread as on the draft map |

## Approaches considered
- **Monkeys: one shared movement kit with a mind each (chosen).** All six use the same moves (swing, bound, leap, vine,
  scramble, tail-hang, perch) and the same day lists. Each has its own clock, seed, energy, favourite trees and
  friends. New moves benefit everyone.
- *Fixed choreography per tree.* Prettiest in a clip, but it repeats and looks staged.
- *Full physics simulation.* Costly on phones, and hands drift off branches.

## Forest climbers
- Replace the ivy and vine builders in `src/art/trees/climbers.js`. Keep the seeds that choose which trees carry them.
- Neither needs a separate outline pass any more: ivy carries its own ink line, and the vine shader darkens the edge of
  each leaf (`rim`, the distance to the edge, in world units). That also saves the outline draws.
- Per tree up close, today's ivy and vines draw 5,484 triangles with ink. The new ones draw 4,946 with vine version 1
  (4,344 with version 2). The boughs still have to fit: the desktop forest view is exactly at its cap, so medium and
  far tiers get simpler until the view is at or under today's total. If that cannot be done without a visible change up
  close, stop and show KT.

## Climbing trees
- Up to eight big camphors by the northern paths, picked by a pure function after every approved placement pass. No tree
  moves and no shared `rnd()` call changes. They come in neighbouring pairs, about 1.3 to 1.9 units apart.
- Each has two tapered boughs in the tree's own bark and ink. Linked pairs share a swinging vine in the gap.
- The space over paths stays above head height. Boughs, vines and swing arcs are tested against trunks, houses, ruins,
  stops and the giant camphor. A pair that fails is skipped.
- The bars in `monkeyFork.js` go. `monkeyBranches.js` grows into the shared map of perches, grips and links, with one
  owner per perch and one per vine.
- Bough bend is worked out only while a monkey is on that bough. One draw for all boughs of a kind where possible.

## Monkeys
- **Rig:** two-bone arms and legs with real elbows and knees, a sprung tail, ears that follow, and a slight squash on
  landing. Planted hands and feet stay exactly where they land. Faces, coats and size are unchanged.
- **Moves:** hand over hand, bounding, leaping (a tuck, then reaching for the landing), vine swing (a pendulum pumped
  by the legs), trunk scramble in bursts, tail-hang, crouch and settle.
- **On the ground, same body:** walking, dashing, rolling and pouncing use the same planted gait as the boughs. Every
  existing action moves onto the agile rig (forage, eat, scratch, groom, look, listen, wave, copycat, stretch, yawn,
  nap, peek, tail, leaf, inspect, acorn, catch, mischief, bow, companion, contemplate and the rest), with quick glances
  and long holds instead of slow pans. Any seated action can also play on a bough. The old seated parts are retired, so
  nothing pops between ground and tree. On all fours the hind legs are the longer pair and paws land centred under the
  shoulders and hips; the long arms are only for hanging and swinging. Silver uses the same rig and moves, trees and
  vine included, at a slower, heavier tempo, with a low trailing tail that still wraps round when Silver sits.
- **Tempo:** calm (55% of the first draft's speed) for everyday actions, and lively (75%) for dashing, play
  and the trees. Silver is slower again. Each monkey varies a little round that.
- **Time:** about 70% of a dry day in the trees, 30% foraging below. Rain and night keep their present rules.
- **Independence:** six temperaments. The current four keep theirs. The new two are a *daredevil* (long leaps, chases)
  and a *dawdler* (long naps, tail-hangs, follows late). No two share a phase, and at most two join one chase.
- **Meeting the player:** the wave and persimmon prompts still work on the ground. Stand under a perched monkey with a
  persimmon, or wave from close by, and one climbs down if it knows you or feels bold. Startled monkeys go up.
- **Ids:** Silver stays number 4, which the save ledger relies on. The new capuchins are 5 and 6, with their own entries
  for remembered visits. New ledger keys only, so no save version change.
- Social scenes, Pip, Silver's visits, the 35-day gathering and Natsu and Momo's copycat keep working. A monkey in a tree is
  not offered for ground scenes.

## Meadow
- Rabbits: bold (today's patch), shy (Sunset Ridge), sleepy (the southern hollow), curious (the road below the mill),
  racer (by the Wind Compass). Birds: a pair near the mill, a pair in the flowers, a loner on the ridge hay, a loner by
  the kite stake.
- Each has a home patch about 0.8 units wide, its own timing and a set of habits: graze, sit up, groom, dash, visit.
  Birds hop, peck, flit between perches and return. Patches stay clear of blockers, paths, sheep and resting spots.
- Shared moments pick whoever is close: Pip's sniff and the siblings use the nearest rabbit, the chase needs two rabbits
  already within reach, the sheep ride and grain call birds within about 4 units, others stay put.
- Villagers who "look at the animals" aim at the bold rabbit's patch, which has not moved.
- The grass-parting list grows from 9 to 15 slots.

## Not included
New sounds, new rewards or journal entries, changes to the forest's own rabbits, birds and squirrel, and any new light.

## Checks
- Unit tests: tree choice and clearances, perch and vine ownership, planted hands and feet, limb length limits, bough
  root never moves, share of time in trees over a simulated day, six different sequences, meadow spacing and event picks.
- Existing monkey, forest, meadow and animal suites, footprint audit, smoke tests, startup size, desktop and mobile
  forest budgets, and the startup and region memory suites.
- Before and after pictures at the same spots, by day, dusk and in orbit. Not tested: a real iPhone.

## My calls, easy to change
Eight climbing trees, the 70/30 split, the two new temperaments, patch width, and the persimmon call.
