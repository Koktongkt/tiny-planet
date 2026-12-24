# A calm flock: sheep motion and routine

**Why.** The meadow should feel alive when you stop and watch it. KT chose "calm flock" on 24 December 2026.

## Where it stands

One simulated dry day, no visitors: heads are down for 4.1% of daytime, three or more sheep graze together for 4.1%,
and the whole flock lies still for about 5 real minutes at midday and 20.8 at night. A sleeping sheep jerks awake about
every 16 seconds, because replaying `sleep` restarts its pose. Legs snap straight on arrival. Turns on the spot have
still legs.

## What changes

1. **Glitches.** Unbroken sleep. Legs settle after a stop. Small steps while turning. Interrupted actions blend.
2. **Grazing.** Head down for 6 to 12 seconds, nibbling with slow steps forward, then a look up to chew.
3. **Flock.** One sheep sets off and the others follow a few seconds apart. The flock drifts over more of the meadow
   through the day.
   **They must not read as one unit** (KT, 24 December). Today all four stay within 1.5 to 2 units in one fixed
   formation. By day keep them loose and uneven, with a fresh arrangement at each pasture: some nearer, one well out.
   Pairs come together, then part. Only rest and shelter bring them close, and never as tight as before.
4. **Rest.** They lie down and get up one by one. One keeps watch at midday. At night they huddle, with an occasional
   ear flick or shuffle.
5. **Light personality.** A leader, a curious one that comes to her, a sleepy one and a playful one.

## What stays

The model, colours and ink. Petting, feeding, brushing and daily wool. Pip's visits, the mill family's outings and rain
shelter. Spacing, blockers and the field edge. No new sounds, lights, meshes or save fields, and no per-frame allocation
added.

## Approaches

- **Calm flock (chosen).** Shared drift and grazing, personality as a light touch.
- **Four characters.** More play and wandering apart, but it reads less as a flock.

Build it in the existing controller and pose function, so visits, Pip and the studio keep working. A separate flock
simulation would need those hooks rebuilt.

## Review

KT saw before and after clips with a three-step ladder for each, and picked spacing B (1.5) and grazing B (0.75) on
24 December 2026. The outcome is recorded in `docs/meadow.md` and `studios/CloudSheep.md`.
