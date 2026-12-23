# Shared human movement

[Framework index](../README.md) · [Character directory](README.md) · [Player animation reference](chibi-animation-guide.md) · [Villager phases](villager-animation.md)

The player, the 26 routine villagers, Masaru, Mitsuki and Koharu use the same [motion controller](../../src/animation/controller.js) and [spring integrator](../../src/physics/springs.js). Input, routing and character-specific responses stay separate. This refactor preserves the approved motion from [main before the move](https://github.com/Koktongkt/tiny-planet/tree/3c519d9b62c19bd7418e2655a384402d1db8b051).

## Choose the owner

| Change | Implementation |
| --- | --- |
| Player model, tools and personal gestures | [Player model](../../src/characters/player/ChibiHer.jsx) and [actions](../../src/characters/player/acts.js) |
| Walking gestures and strength selections | [Walking personality](../../src/animation/walkPersonality.js) |
| Personal timing, fidgets, rare gestures and reactions | [Personality profiles](../../src/characters/motion.js) and [villager responses](../../src/characters/villagers/cast.js) |
| Villager models and job-specific poses | [Villagers](../../src/characters/villagers/) |
| Fitting, occupied hands and rig loading | [Pilot](../../src/characters/rig/Pilot.jsx), [BatchMember](../../src/characters/rig/BatchMember.jsx) and [grips](../../src/characters/rig/grips.js) |
| Turning, setting off and stopping | [Pivot](../../src/animation/pivot.js) |
| Making way and bumps | [Make way](../../src/npc/makeWay.js) and [bump](../../src/animation/bump.js) |
| Wind and rain on people | [Weather](../../src/animation/weather.js) |
| Her slopes, jumps and landings | [Footing](../../src/animation/footing.js) |
| Joining people who have their own walker | [Neighbours](../../src/npc/neighbours.js) |
| Who a villager looks at | [Notice](../../src/animation/notice.js) |
| Distance, cadence and pose | [Controller](../../src/animation/controller.js), [player gait](../../src/animation/playerGait.js), [villager walk](../../src/animation/villagerWalk.js) and [base skeleton](../../src/GhibliPerson.jsx) |
| Gaze, breathing, expression and follow-through | [Life layer](../../src/animation/life.js), [villager adapter](../../src/animation/live.js) and [secondary motion](../../src/animation/secondary.js) |
| Physical response | [Springs](../../src/physics/springs.js), [vertical motion](../../src/physics/ground.js) and [foot support](../../src/physics/support.js) |
| Navigation, destinations and encounters | [Routine planner](../../src/npc/routines.js) and [blocking rules](../blocking-framework.md) |
| Shared modelling and rendering helpers | [Chibi art](../../src/art/chibi/) |

## Frame order

1. Resolve player input or NPC travel and world collision first. Pass the final distance in world units and elapsed seconds to `advanceMotion`. Both [home](../../src/home/Room.jsx) and [outdoor](../../src/App.jsx) movement use this entry point. The museum retains its own controller.
2. Approved C (22 December 2026) uses post-collision distance for the on-foot cycle. Walking at 0.88 units/s advances 7.4 radians/s and the relaxed jog at 1.25 advances 9.1 radians/s. Use [player contact](../../src/animation/playerContact.js) after life motion for supporting boots, with terrain samples outdoors. Seated and tool actions, jumps, skips and skids keep their own poses. Check with node --test tests/unit/player-contact.test.mjs. Reverse travel keeps its sign. The bicycle advances by pedal distance. Fitted walkers use their measured stride and reject large placement corrections.
3. Use `sampleMotion` once per layer per update. Keep memory per character and layer. Mixing the life layer and the villager adapter's previous speed would erase the braking signal. Her skid and lean use signed acceleration. Villagers use a bounded braking weight.
4. Preserve ownership of equipment, seated contact and grips. The life layer controls her eyes, personal fidgets, turn reactions and hair impulses. The villager adapter owns contextual actions and terrain. Never install a second villager adapter on the player.
5. For damped motion use Hz for life springs and radians/s for bounded cloth. Both step at up to 1/120 second. The base skeleton retains its per-frame stiffness and drag. Player gravity uses the selected world floor. NPC feet use sampled support. Leave collisions and input decisions in their existing owners.

### Approved Refined C (22 December 2026)

Keep the relaxed jog at 1.25 units/s and the walk at 0.88. [Player flow](../../src/animation/playerFlow.js) uses the shared springs for weight transfer, arm swing, head balance, turns, braking and secondary motion. Apply it after life motion and before contact, with accessory follow-through after the base springs. Keep the contact solver in charge of supporting boots. Skips, skids and occupied actions retain their authored poses.

Run `node --test tests/unit/player-{contact,flow}.test.mjs` and compare a walk into a jog, a sharp turn, a stop and an immediate restart. The approved A/B milestone baseline remains at `70bf9a1`.

### Approved player gestures F1–F3 (22 December 2026)

Keep the two progressively shorter braking steps and release immediately on steering. [Player gestures](../../src/animation/playerPlay.js) respect occupied hands and action priority. Keep the satchel at the front hip so the arm can swing freely. During adjustment and holding, use the moving bag as the grip reference. The [front strap](../../src/characters/player/PlayerStrap.jsx) follows the brass ring as the bag swings. Leave out the near-fall, hands-behind-back walk, balancing walk and long-run recovery.

Run `node --test tests/unit/player-play.test.mjs` and inspect stops, immediate reversals and both satchel gestures from the front and side.

### Approved player idles and contextual rests F4–F7

[Player idles](../../src/animation/playerIdle.js) retains 12 refined and nine new gestures. Exclude heel rock, tiptoes and deep breath from the player pools. [Idle visitors](../../src/characters/player/IdleVisitors.jsx) use the roaming butterfly's [wings](../../src/ButterflyWings.jsx), span and flap clock.

Nine location cues and seven weather reactions share the idle timer. Check meadow clearance and dry ground before reclining. Player input and occupied actions take priority. Run `node --test tests/unit/player-idle.test.mjs` and inspect the transition from sitting to reclining, rain protection, and the grass reach in the world.

### Approved F8–F9 social gestures and priorities

[Player social reactions](../../src/animation/playerSocial.js) sample Pip and nearby villagers without steering them. Keep input, occupied hands, travel, foot contact and recovery ahead of optional reactions. A movement interruption fades the pose over 0.18 seconds. A tool gets immediate ownership. Use a 24–36 second social cooldown and skip consecutive repeats. A passing villager prompts a step in place without changing the player's collision centre.

Run `node --test tests/unit/player-social.test.mjs`. Check the five Pip encounters, wave reply and yielding, including a walk interrupt and a watering conflict.

## Dependencies and checks

Production modules live in `src/`. Preview scenes in `studios/` import production modules. Old import paths forward to the new modules to preserve existing tools and studies. Edit the implementation at the destination. Keep character loading lazy and avoid a combined module that imports every model.

Run `node --test tests/unit/shared-motion.test.mjs tests/unit/character-boundary.test.mjs tests/unit/approved-motion.test.mjs` and the [release checks](../ci-architecture.md). Compare the player at light stick pressure, full walk, run, reversal, stop against furniture and a bicycle turn. Inspect seated, fishing, watering and kite actions for hand drift. Review the six approved villagers in the [travel studio](../../travelstudio.html) before changing shared constants.

## Fitted villager movement and action priority

The walk review approved the fitted cadence and removal of the extra running and knee pass for Hana, Daikichi, Momo and Fuku. The remaining fitted villagers use the same rules. Ren keeps walk A. Mina, Sota, Jiro, Shizuka and Ume keep B. The original gait selections and the six reviewed motion samples have separate regression tests.

- Use `routeSpeed` for destination travel, visits and following. World step length includes the final rig depth. A walking villager advances by the actual distance after collision resolution. The path and pacing modes retain their time-of-day multipliers. A mill run and catching up to an escort are explicit speed choices.
- Count an ordinary timed visit from arrival with `timedStop`. Family, tea, coordinated deliveries, mill and farm contact sequences retain their own clocks. Hold the pacing clock during a greeting and turn gradually through the slow end of the route.
- Apply the shared foot solver before hand targets, carry and work actions. A sack, watering can or cart can occupy the arms during a walk. Preserve the final seat height and cart grips. The player keeps her own acceleration, turn response and knee smoothing.
- Use `blendAction` for the 18 original BatchMember rigs and both harbour sellers. Release a social pose as the next walk begins. Allow a seated villager to stand before leaving. Discard stale tool contacts immediately. Queue a personal greeting until the feet settle. Conversation, active work, a live handoff and a held object take priority over optional idle cues.
- Fitted villagers use the travel layer for stopping and turning. Keep personal gestures, task timing, face and hair responses. Avoid adding a second start impulse, run detector, knee correction or head turn in the life layer.

Run `node --test tests/unit/{fitted-routes,approved-motion,shared-motion,live-motion}.test.mjs` in Bash. In the game check a walking greeting, a bench departure, a slow stop, a mill carry and a handcart turn. Review an entire route when changing travel speed. Changing a schedule can affect how often a visit fits into one period.

### Turning, setting off and stopping (approved B, 23 December 2026)

[Pivot](../../src/animation/pivot.js) owns how a routed villager changes facing and speed. The [Walker](../../src/App.jsx) still decides the route and the wanted facing each frame, then turns `L.heading.facing` toward it. Assign `fwd` freely in a routine. Never write the group's rotation directly, or the villager snaps.

- KT compared 150, 220 and 300 degrees a second and picked **220**. The rate scales with each villager's pace, from 75% to 125%, so elders turn slower and children faster.
- The head leads a turn, then the shoulders, then the feet. A planted foot keeps its heading while the body turns over it. The other lifts and lands ahead. Steps apply to standing poses only, never while seated.
- Speed builds over one step and eases out within most of one. A chat or wave lets the current step finish. A villager facing more than about 100 degrees away turns before walking.
- New work and sitting wait until the villager is within 0.7 radians of the wanted facing. Placement jumps over 0.15 units and hidden villagers take the new facing at once.

Run `node --test tests/unit/pivot.test.mjs`. In the game, start a chat from behind a path walker and watch a farmer leave a finished row. Before this change 90 seconds of play held 52 single-frame turns over 20 degrees. It should hold none.

### Noticing her (approved B, 23 December 2026)

[Notice](../../src/animation/notice.js) decides who a villager looks at. The [Walker](../../src/App.jsx) only supplies `st.sights` (her, and Pip at a run) and `st.friend` (whoever they are waving to). The villager adapter runs it, and every [cast face](../../src/art/chibi/castFace.jsx) reads `st.regard` for the eyes, so it adds no draw calls.

- The eyes land first, the head follows about 0.13 seconds later, and free shoulders share a little. KT compared a head share of .35, .6 and .85 and picked **.6**. The eyes cover what is left.
- Each row in `people` sets range, hold, head size, the wait before looking again, nod, smile and wide eyes. Momo stares, Gonta barely turns, Shizuka and Ume incline their heads. Ume's eyes stay closed. A missing name uses the calm default.
- Nobody sees behind them. A chat keeps eye contact, a wave goes to the neighbour, and other looks end and wait. Leaving and returning earns another look.
- Pours, hoe strokes, handoffs, family scenes, personal fidgets and greetings keep the head. Other tasks get a shorter, smaller glance. Reduced motion scales the head to 40%.

- `SIGHTS.her` is empty indoors, at sea and on the train. Use `aboard()` for the train: the rail service itself runs all day. Check in ordinary play, because `?view=zone` never starts that service and hid this mistake once.

Run `node --test tests/unit/notice.test.mjs`. In the game, walk past a stall, stop beside it, then leave and come back.

### Masaru, Mitsuki and Koharu (23 December 2026)

The Walker in App drives the 26 people in `NPCS`. These three keep their own walkers, day plans and authored scenes, and join the same layers through [neighbours](../../src/npc/neighbours.js). They use the strengths KT picked for everyone.

- `makeLocal(member)` returns `join`, `leave` and `update`. Call `update` once a frame, after the walk and before the rig steps. It sets `st.sights`, the facing, velocity and pivot. Call `leave` when they go to bed, go indoors or unmount.
- `COMPANY` is everyone a walker makes way for. `gather` rebuilds it each frame from `NPCS`, the joined locals and her. The body store knows a local by the position vector, so `personAt` finds the person after a bump.
- `connect(person)` on `shopWalker` and `dailyWalker` turns on `steer` (making way), easing in and out, and the rain pace. Without it a walker behaves as before, which the unit tests and studios use.
- `scene: true` marks an authored moment: a farm signature, a paired moment, a shop visit, Pip or Masaru's own welcome. It keeps the head, and the wind, rain and bump poses fade out over about 0.3 seconds. Hair still feels the gust.
- Behind his counter Masaru counts as indoors: no rain, no prints, and nobody steers round him.
- A walker must face the way out before the first step. When Masaru waited for a turn that only started with a step, he never left the shop.

Run `node --test tests/unit/neighbours.test.mjs`. In the game, follow Masaru at 11:40 and the family on their farm round.

### Sharing space and bumps (approved A, 23 December 2026)

Walkers make way before they touch. The rules live with the [moving actors](../blocking-framework.md#making-way). When she does walk into someone, `bumpInto` in [App](../../src/App.jsx) sets `st.bump` on both people and [bump](../../src/animation/bump.js) poses them.

- KT compared sizes of .6, 1 and 1.4 and picked the **light .6**. A jog gives the full force and a walk about half. A brush, a slide along someone or a push slower than 0.45 units a second does nothing.
- Both rock on their feet. The villager looks surprised, turns to her and nods. She rebounds 3 to 6 cm and keeps facing them. The rebound passes through every collision check. Another bump needs 1.5 seconds.
- Seated villagers move half as much. Cart grips, family links and fish handoffs keep their pose. Free arms lift a little. Occupied arms stay in the grip. Reduced motion scales the sway to 35%.

Run `node --test tests/unit/make-way.test.mjs`. In the game, jog into a stallholder, then walk along their side.

### Weather (approved B, 23 December 2026)

[Weather](../../src/animation/weather.js) turns the world's wind and rain into posture. `feelWind` samples the meadow's own gust band (`meadowGust`, `WIND_DIR`) at a person's position, scaled by the shared `coastalWind`, and returns it in their frame: `along` pushes from behind, `across` toward +X. The villager adapter and [her model](../../src/characters/player/ChibiHer.jsx) both read it. Don't add a private gust timer.

- KT compared .6, 1 and 1.4 times the posture angles and picked **1**. They cover the lean into the wind and the rain hunch. Cloth and hair keep their existing springs and limits.
- At the first drops each person glances up within about three seconds, then hunches and squints. Walkers go up to 25% faster, or 12% for walks under 1.7 steps a second. Path walkers skip their pauses above .25 rain.
- `inRain` lists who stays dry: Mina's parasol, counters, seats and shelter stops. Add new covered actions there. Occupied arms stay in the grip. Reduced motion scales the posture to 30%.
- `st.sights` marks the live game. The studios have none, so their approved breeze and poses stay unchanged.

Run `node --test tests/unit/people-weather.test.mjs`. Her scarf and hair on a breezy day still need a look in the game.

### Her slopes, jumps and landings (approved B, 23 December 2026)

[Footing](../../src/animation/footing.js) poses her on uneven ground and in the air. It changes posture only. Speed, jump height, collisions and input stay with the controller.

- KT compared .6, 1 and 1.4 times the angles and picked **1**. She leans into a climb, sits back on a descent and keeps her gaze level. `st.grade` makes `footCycle` take up to 27% more, shorter steps for the same ground speed.
- `lean` runs before the contact solver, so both boots stay on the slope. `pose` runs after it for the air and the landing. A landing while walking sinks through the solver. A standing one bends the knees itself.
- Drops under .05 units are kerbs and do nothing. A full jump is about .26 units and the landing is over in .42 seconds. Reduced motion scales everything to 40%.
- Left out: a hand on a wall. Houses and trees block her with circles that don't match the visible surface, so the hand sinks in or floats. It needs surface shapes first.

Run `node --test tests/unit/player-footing.test.mjs`. In the game, climb the meadow, walk back down, and jump standing and at a jog.

### Approved baseline, 16 December 2026

KT approved the 24 walks and the reviewed transitions for stopping, greeting, work, carrying, sitting and standing. The original six A/B selections and the previously reviewed motion samples remain protected. The fitted routes test also checks every villager’s selected walk settings and personality profile. Keep this version available as the unchanged comparison for future walk studies.

### Approved walking gestures, 16 December 2026

These choices control upper-body accents only. Keep the six original walk profiles, the other fitted walks, foot support and route speeds unchanged. All 24 choices are approved. A, B and C use one, two and three times the gesture amplitude. These letters are independent of the original A/B gait choices.

| Villager | Strength | Gesture |
| --- | --- | --- |
| Hana | B | Glance down at the visible basket and counter its sway |
| Daikichi | C | Turn and nod to a nearby villager, keeping the spatula arm clear |
| Natsu | B | Check on Momo when he is nearby |
| Momo | C | Spread both arms briefly during a free walk |
| Oharu | B | Tilt and nod toward Gonta, keeping both arms steady when carrying the catch |
| Ishi | B | Slowly look up and return to the path |
| Aiko | A | Slowly scan the quay |
| Ren | A | Check the basket |
| Ume | A | Acknowledge a passerby with a slow nod |
| Yui | B | Track a ripple with a downward look |
| Kenta | B | Peek down at a splash |
| Sota | C | Double take while keeping the ball still |
| Mina | B | Look along the horizon |
| Jiro | B | Follow the rod and then the water |
| Tanabe | B | Check the route and swing the free arm |
| Hoshino | B | Look up in thought, then nod |
| Tetsuo | B | Survey the fields |
| Sachi | B | Look along a planting row |
| Gonta | B | Acknowledge a passerby while protecting the catch |
| Genji | B | Dip the head under the weight of a shoulder sack |
| Suzu | C | Turn into the breeze, including when carrying the can |
| Kiko | B | Look back toward the counter |
| Shizuka | B | Bow gently to a passerby |
| Fuku | B | Tilt and nod to a passerby |

Both rig loaders share a single final walk pass in GhibliPerson after grips, personal actions and post hooks. Do not write walk poses in later callbacks. Only a sack for Genji and a watering can for Suzu receive a gesture during millWalk. Other load and work states keep ownership of their poses. Social looks use nearby villagers. Scenery gestures are timed and do not require a particular terrain feature.

Allow a four-second gesture after an initial stagger of 2–9 seconds, with 12–30 seconds between attempts after a gesture finishes or is interrupted. Partner cues look within 1.65 world units. Work, social actions, greetings, stops and reduced motion take priority. A skip or skid fades out the added motion. To review, run `node --test tests/unit/walk-personality.test.mjs` and compare a free walk, a prop carry and a greeting on approach.
