# Rabbit motion in the meadow and forest (design)

Status: built, 24 December 2026. KT approved the approach and the new habits, then picked **B, medium**, from clips of
calm, medium and lively. Current rules are in `docs/animals.md`. Forest rabbits also doze and wash like the meadow ones.

## Intent
The five meadow and three forest rabbits should feel like real little rabbits while staying soft and toy-like.

## What was wrong
Measured over 400 simulated seconds in the meadow, at 60 steps a second:
- Off the ground for about 99% of travel: no crouch, push or landing.
- Hop length is fixed at 0.154 units, so speed only adds hops, up to 8.1 a second.
- A turn on the spot freezes the hop, leaving the rabbit in mid-air for up to 0.3 seconds.
- The head can jump about 75° in one frame when grazing starts or stops.
- All four feet lift together and the ears barely follow.

## Design
- **Hop:** crouch, push off with the hind feet, stretch, land on the front paws, gather. Feet stay planted while down.
- **Speed:** browsing is a small shuffle. Dashes use longer, lower bounds at about 4 a second.
- **Turns:** small pivot hops that always finish on the ground.
- **Follow-through:** ears trail and settle, the tail bobs, the body squashes slightly on landing.
- **Stillness:** every pose eases into the next. Grazing is nibble, pause, chew, look up, with a twitching nose.
- **New habits:** sit up tall to look around, stretch after resting, scratch behind the ear, and a rare happy leap from
  the racer and bold rabbits.

## Not changing
Look, size, ink, homes, personalities, travel speed, routes, spacing, and shared moments with villagers and Pip. No new
draw calls, textures, lights or save data.

## Approaches
- **One shared rabbit motion for both places (chosen).** Both already share the model and the pose code. One fix serves
  all eight, and each keeps its own clock.
- *Patch the numbers in the present pose code.* Smallest change, but a sine bounce has no ground phase to tune.
- *Reuse Pip's four-legged gait.* It is built for a trot and gallop with bending legs. A rabbit has short rigid feet and
  moves both hind feet together.

## Left to the builder
The curves, timings and file split. Three strengths go to KT as side-by-side clips against today's motion.
