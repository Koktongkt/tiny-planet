# Shared human movement

[Framework index](../README.md) · [Character directory](README.md) · [Player animation reference](chibi-animation-guide.md) · [Villager phases](villager-animation.md)

The player and 24 villagers use the same [motion controller](../../src/animation/controller.js) and [spring integrator](../../src/physics/springs.js). Input, routing and character-specific responses stay separate. This refactor preserves the approved motion from [main before the move](https://github.com/Koktongkt/tiny-planet/tree/3c519d9b62c19bd7418e2655a384402d1db8b051).

## Choose the owner

| Change | Implementation |
| --- | --- |
| Player model, tools and personal gestures | [Player model](../../src/characters/player/ChibiHer.jsx) and [actions](../../src/characters/player/acts.js) |
| Personal timing, fidgets, rare gestures and reactions | [Personality profiles](../../src/characters/motion.js) and [villager responses](../../src/characters/villagers/cast.js) |
| Villager models and job-specific poses | [Villagers](../../src/characters/villagers/) |
| Fitting, occupied hands and rig loading | [Pilot](../../src/characters/rig/Pilot.jsx), [BatchMember](../../src/characters/rig/BatchMember.jsx) and [grips](../../src/characters/rig/grips.js) |
| Distance, cadence and pose | [Controller](../../src/animation/controller.js), [player gait](../../src/animation/playerGait.js), [villager walk](../../src/animation/villagerWalk.js) and [base skeleton](../../src/GhibliPerson.jsx) |
| Gaze, breathing, expression and follow-through | [Life layer](../../src/animation/life.js), [villager adapter](../../src/animation/live.js) and [secondary motion](../../src/animation/secondary.js) |
| Physical response | [Springs](../../src/physics/springs.js), [vertical motion](../../src/physics/ground.js) and [foot support](../../src/physics/support.js) |
| Navigation, destinations and encounters | [Routine planner](../../src/npc/routines.js) and [blocking rules](../blocking-framework.md) |
| Shared modelling and rendering helpers | [Chibi art](../../src/art/chibi/) |

## Frame order

1. Resolve player input or NPC travel and world collision first. Pass the final distance in world units and elapsed seconds to `advanceMotion`. Both [home](../../src/home/Room.jsx) and [outdoor](../../src/App.jsx) movement use this entry point. The museum retains its own controller.
2. Input-driven travel uses filtered speed. At 0.88 units/s her walk advances 7.4 radians/s. At 1.51 her run advances 10 radians/s. Reverse travel keeps its sign. The bicycle advances by pedal distance. Fitted walkers use their measured stride and reject large placement corrections.
3. Use `sampleMotion` once per layer per update. Keep memory per character and layer. Mixing the life layer and the villager adapter's previous speed would erase the braking signal. Her skid and lean use signed acceleration. Villagers use a bounded braking weight.
4. Preserve ownership of equipment, seated contact and grips. The life layer controls her eyes, personal fidgets, turn reactions and hair impulses. The villager adapter owns contextual actions and terrain. Never install a second villager adapter on the player.
5. For damped motion use Hz for life springs and radians/s for bounded cloth. Both step at up to 1/120 second. The base skeleton retains its per-frame stiffness and drag. Player gravity uses the selected world floor. NPC feet use sampled support. Leave collisions and input decisions in their existing owners.

## Dependencies and checks

Production modules live in `src/`. Preview scenes in `studios/` import production modules. Old import paths forward to the new modules to preserve existing tools and studies. Edit the implementation at the destination. Keep character loading lazy and avoid a combined module that imports every model.

Run `node --test tests/unit/shared-motion.test.mjs tests/unit/character-boundary.test.mjs tests/unit/approved-motion.test.mjs` and the [release checks](../ci-architecture.md). Compare the player at light stick pressure, full walk, run, reversal, stop against furniture and a bicycle turn. Inspect seated, fishing, watering and kite actions for hand drift. Review the six approved villagers in the [travel studio](../../travelstudio.html) before changing shared constants.
