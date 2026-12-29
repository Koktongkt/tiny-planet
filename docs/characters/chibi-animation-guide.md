# Cozy Chibi animation (Tiny Planet)

[Shared controller and current file locations](shared-motion.md) · [Six-phase workflow for new characters and migrations](six-phase-guide.md)


In-repo animation reference for Tiny Planet humans in the approved lifelike Cozy Chibi style. Taken from her (the player) and written so any chibi human (villagers, Hoshino) can share the same life layer.

Companion design guide (proportions, face, hair, colours, mesh perf): [`chibi-character-design.md`](chibi-character-design.md). Do **not** build a new villager until KT asks.

Procedural "life" for Cozy Chibi humans: breathing, fidgets, a bouncier walk, head-led turns, look-at, blinks, saccades, expression crossfades, and secondary motion on hair, scarf and satchel. The approved baseline is her (`src/art/chibi/`). Reuse this layer for any new chibi human; do not invent a second animation system.

## Quick start: a new character's motion (read this, not the code)

Everything a character's personality needs is data. Most characters need only steps 1-3 (about 20 lines):

1. **How they behave**: in `src/characters/motion.js`, make a profile from hers and change only what differs:
   ```js
   export const FUKU_MOTION = motionProfile(HER_MOTION, {
     name: 'fuku', lively: 0.6,                    // calmer: smaller fidgets and reactions
     sets: { day: ['look', 'hum', 'rock'], night: ['yawn', 'look'] },  // what she does when idle
     sitAfter: 8, lieChance: 0,                    // sits early, never lies on the grass
     can: { skip: false, skid: false },            // no skipping or skidding
     waveEvery: [20, 30],                          // waves at neighbours more often
     gestures: { wood: 'pluck' },                  // per item: pluck, sniff, bush, pull, heavy, scoop, chip, catch, wool
   })
   ```
   Fields: `lively`, `fidgets` (name -> seconds), `sets` (day, rain, night, seated, hungry), `fidgetAfter`,
   `fidgetEvery`, `sitAfter`, `lieChance`, `lieAfter`, `sleepyAfter`, `can` (skip, skid, wave, dodge, sit, lie,
   rainHunch, glanceAtCamera), `skipEvery`, `skidAfterRun`, `skidChance`, `waveEvery`, `sighEvery`, `tiredBelow`, `hungryAt`, `yawnUp`, `lieLift`,
   `gestures`. All commented in the file.
2. **How they walk**: `cfg.walk` in their character config (`rate`, `stride`, `bounce`, `smooth`, `land`, `arm`,
   `lean`, `twist`, `sway`). Her values are the starting point; an elder walks slower and lower, a kid bouncier.
3. **Their size and shape**: `cfg.body` / `cfg.outfit` / `cfg.hair` (see `chibi-character-design.md`). Motion scales
   with the body; check `yawnUp` and `lieLift` if their head or belly is much bigger.
4. **Only if they need something new**:
   - a new idle fidget: add its pose in `life.js` (fidget block) and its name to the profile;
   - a new item gesture: `acts.js`;
   - a new tool: copy the pattern of `fishing.js` / `watering.js`.

   Pass the profile with `makeLife(Math.random, profile)` (her: `CHIBI.motion`). Film the result with
   `tools/chibi-clip.mjs`. Tests: `tests/unit/chibi-motion.test.mjs`.

## Animation template (approved with KT on her): start every character here

Her motion is the **template for every chibi character's animation**, the same way her look is the template for their
design (`chibi-character-design.md`). A new character reuses this system and these rules, and changes only what its
personality and props ask for. The sections after this one hold her exact numbers.

### What KT approved, and what KT rejected

| Area | Keep | Rejected (do not go back to it) |
|---|---|---|
| Walk | A low, rounded bob (`walk.smooth`, `bounce ~0.011`); weight shown by hip sway and shoulder twist; a longer stride; lean into turns | The old hop (`1 - abs(sin)`, `bounce 0.026`): it read as bouncing, not walking |
| Idle | Many small fidgets, never the same twice in a row; seated and lying variants for long idles | Overhead arm stretches (hands through the hair) |
| Yawn | Both arms up and out, beside the hair | A hand to the mouth (read as a tiny gesture) |
| Rare moments | Lie back and watch the sky: rarer than sitting, dry days only | Anything that fires every time she stands still |
| Reel | Both hands on the rod, heaving it up from a braced stance | One hand cranking while the other hangs |
| Actions | A different gesture per item, a different touch per pet | One generic crouch-and-reach for everything |

### Principles

1. **Alive, not busy.** Motion is layered on the base rig (breathing, weight shift, blinks, glances), always additive,
   frame-rate independent, and scaled down under `prefers-reduced-motion`.
2. **Weight over bounce.** Show effort and weight with lean, crouch depth, a braced stance and a slower lift, not with
   vertical hops.
3. **Context changes behaviour.** The same idle reads differently with weather (rain: catch drops, shiver, hunched
   walk), time (night: yawns, stargazing), energy (tired walk, hungry fidgets, a happy pat after eating) and company
   (waving at a villager, following a butterfly, ducking one at her face).
4. **Rare things stay rare.** Use cooldowns and one roll per idle spell (the wave: 40-70 s; lying back: 35% after she
   has sat). Surprise beats repetition.
5. **Every action is specific.** Pick the gesture from what she touches (`src/game/actItems.js`), give each its own
   duration, and finish with a beat (look at it, smell it, step back to admire it).
6. **The face carries the feeling.** Each pose names its mood: `strain` (focus face) for effort, `calm` (eyes softly
   closed) for gentle moments, `wow` (excited) for discoveries and catches; tired and hungry have their own faces.
7. **Tools are real objects in her hands.** If an action uses a tool, the tool appears in her hand at the start and
   goes away at the end, and it does what it does (the line flies out, water pours).
8. **Make it readable from the game camera.** The follow camera sits behind her. If her body hides the action, swing
   the camera partway round while it plays (`FZ`, `FZ_ACTS` in `App.jsx`).

### Recipes (how to build each kind of behaviour)

- **Idle fidget.** Add it to `FID` (duration) and a pick list (`FIDS`, or the rain, night, seated or hungry lists) in
  `life.js`, then pose it inside the fidget block with an envelope `e` (0..1, eased in and out). Point the eyes with
  `fidLookY` and narrow them with `L.fsq`. Keep arms clear of the hair and the head pitch small (the face decal reads as
  sliding when the head tips far).
- **One-shot reaction** (wave, skid, dodge, yum): a timer in the life state (`waveU`, `skidU`...) reset to 0 by a
  trigger and shaped by `envelope(timer, duration, ramp)`; add a cooldown so it cannot repeat back to back.
- **Long state** (sit, lie, tired): a 0..1 value eased with `approach()` toward the wanted state, blended into the
  pose; leave it quickly (rate 5-6) and enter it slowly (1-1.5).
- **Item gesture.** Map the item to a gesture in `actItems.js` (with its duration), write the gesture in
  `src/characters/player/acts.js` from the shared helpers (`crouch`, `kneel`, `arm`), and return its mood.
- **Tool action** (rod, watering can): see `fishing.js` and `watering.js`.
  - The tool hangs from her fist through the shared `ext.HandR` hook and is oriented each frame in her root frame
    (pitch and yaw values set by the pose), not by the arm, so the tool's motion stays clean whatever the arm does.
  - World-space parts (the line, the bobber, the water drops) are added to the scene once and moved each frame in
    `ext.post`. Keep them to one draw each (an InstancedMesh for particles).
  - Drive the phases from the game's own state (`window.__fishSt`, `st.act` plus `st.actItem`), and add a studio
    override (`window.__herFish`, `__herWater`) for captures.
  - Put targets where the game's surfaces are (the bobber floats at `R + LAKE_W`, not at the spot's buried position).
  - Mark the character as busy (`st.fishing`) so idle fidgets, sitting and glances stay out of the way.
- **Faces.** New moods map onto the existing atlas cells (`CELL` in `ChibiHer.jsx`) plus the continuous controls
  (lids, squint, blush); do not add atlas cells for a mood the existing ones can express.

### Adapting it to another character

- **Keep:** the life layer and its hooks, the principles above, the reduced-motion scaling, the glitch checklist and
  the capture workflow.
- **Tune per character:** walk numbers (an elder walks slower and lower), which fidgets they own (Grandma Fuku might
  hum and sweep, not tiptoe), their tools and gestures, reaction rarity, and hair or costume spring limits.
- **Do not fork:** parameterise `life.js`, `acts.js` and the tool modules (or wrap them) rather than copying them.

### Reviewing motion

- Film frame-exact clips with `node tools/chibi-clip.mjs` (studio or game; see the script header), then make an MP4
  with ffmpeg and show KT side by side (before | after, or several options).
- Check from the front, 3/4, side and behind, and from the real follow camera in the game.
- For a taste call (how big, how often), show a few small steps and let KT pick.

## Architecture

All motion is **additive** on bones the shared base pose already resets each frame. Never write `root.rotation.y` or `root.rotation.z` (the base does not reset those; values accumulate). Frame-rate independent. No per-frame allocations.

| Piece | Where | Role |
|---|---|---|
| `lifeCore.js` | `src/animation/lifeCore.js` | Pure helpers (no three / react): damped `spring` (sub-steps ≤ 1/120 s, zeta 0.5–0.8 reads "alive"), `approach`, blink scheduler, gaze/saccade scheduler, `envelope`. Unit-tested in `tests/unit/chibi-life.test.mjs`. |
| `life.js` | `src/animation/life.js` (lazy chunk) | `makeLife`, `lifeStep`, `lifePost`, `HAIR_OFF`. Body, look-at, mood, blinks, gaze, hair springs. |
| Face shader | `src/characters/player/ChibiHer.jsx`, `ChibiFace` | Analytic eyes and blush (pass-8 look when static). Atlas holds brows, nose and mouth only. Reads `st.life` (`open`, `gx`/`gy`, `blush`, `squint`, `mood`). Cell crossfade via `uCellA` / `uCellB` / `uMix`. |
| Hair offsets | same file, `aW` attribute + `HOFF` in the hair shader and ink hull | Vertex offsets from `HAIR_OFF` (side bun L/R, top bun, front locks). Still **two draws**. |
| Hooks in `GhibliPerson.jsx` | `cfg.ext.life(B, st, dt, t, R_, mem, state)` after the walk/idle/activity pose; `cfg.ext.post(R_, st, dt, t)` after the base scarf/bag springs | Tiny, shared, opt-in. Characters without `ext` (current villagers) are unchanged. Also exports `mkOutline` so a hair ink hull can share the offset uniform. |

`CHIBI.ext.life` constructs `mem.life` once, sets `st.life`, then calls `lifeStep`. `CHIBI.ext.post` calls `lifePost`. Keep **all new logic in the lazy character chunk**. The startup chunk may only gain the two hook call-sites (budget below).

Studio helpers (do not ship in the player path): `?still` freezes the life layer for matched stills; add `&life` to keep it. `?seq=walkrun` scripts idle → walk → turn → run → stop. `window.__chibiFace` / `?face=` still force a face. `window.__herLife` / `__herProf` are debug/perf probes.

## Behaviours and key numbers

Scale every additive angle and offset by `MOT` (`1`, or **0.35** when `prefers-reduced-motion: reduce`). Saccade amplitude also drops to `0.4` under reduced motion (and while focused on the bike).

**Breathing and weight shift** (idle only, `idleK = 1` when not moving and not in an activity). Breath `sin(t * 2.05)`: chest scale y × `1 + 0.014`, x × `1 + 0.006`; hips scale y × `1 + 0.008`, x/z slightly inverse; arms counter-rotate on z (`±0.025`); head pitches `−0.012`. Weight shift `sin(t * 0.52) + 0.45 * sin(t * 0.21 + 1.3)` on hips x / hips z / chest z / head z.

**Idle fidgets.** After **2.5 s** still, then every **5–11 s**, never the same action twice in a row. Envelope ramp 0.45 s.

| Fidget | Duration | What it does |
|---|---|---|
| `look` | 3.4 s | Head (and a little chest) yaws; eyes lead; blink at mid-point. |
| `stretch` | 2.6 s | **Forward reach, not overhead.** Upper arms `x −1.55`, `z ±0.55`; forearms `x −0.15`; chest `x −0.05`; head `x −0.08`; a little rise and heel press. Peak head pitch stays ~0.13 rad so the face does not appear to slide, and the hands stay clear of the side buns. An overhead yawn (`z ±2.3`, head `−0.3`, chest `−0.16`) put the hands through the buns and pitched the head so far back the decal looked like it was sliding up the forehead — do not go back to that. |
| `rock` | 2.8 s | Rocks on the heels; arms settle slightly. |
| `satchel` | 2.0 s | Right arm reaches to the bag; a small bag kick. |
| `hum` | 3.6 s | Anim pass 2. Hums a tune: head and body sway in time, hands clasped behind, eyes happily narrowed. |
| `pebble` | 2.6 s | Eyes and head down, two small kicks at a pebble with the right foot. |
| `hands` | 2.8 s | Brings both mittens up in front and looks at them, turning the wrists. |
| `tiptoe` | 2.4 s | Bounces up onto her toes twice, arms out a little, pleased with herself. |
| `catch` | 3.2 s | Rain only. Holds her right hand out, palm up, looking up at the sky. |
| `shiver` | 1.6 s | Rain only. A quick shiver, shoulders up and arms in, eyes squeezed. |

| `yawn` | 2.6 s | Night only. Both arms up and out (KT; `YAWN_UP` 1.75 plus forearms 0.6, so the hands sit beside the hair, not in it), eyes shut (`L.shut`), the open-mouth cell (mood `yawn`), head back a touch. |

**More behaviours (anim pass 3)**, all in the life layer:

- **Happy skip.** After 9-21 s of steady walking (not running) in fine daytime weather, a 2.2 s skip: a little hop on each step (`0.014 * max(0, sin 2φ)²`), bigger arm swing, head bob, excited face.
- **Skid** (KT). Stopping hard (`dm < -2.2`) after running at least `skidAfterRun` (5 s) rolls `skidChance` (0.3) once; no cooldown (the run timer resets on every hard stop). 1.3 s in three beats: **slide** (heels planted, lean back 0.42, front foot out toes up, back foot dragging, arms flung up, body carried forward, dust puffs at the front heel via `puffs.js`), **teeter** (forward onto her toes with a wobble, arms windmilling), **catch** (upright with a little bounce). Excited face, happy at the end. Speed rising again cancels it. (A brow-wipe 'phew' beat was tried and removed by KT.) Note: the base rig never resets `root.position.z`, so set it (do not add to it) and zero it afterwards.
- **Sit on the grass.** After 18 s idle (not in rain): sits, legs out, hands on the ground (`L.sit`, root down 0.088). Stands back up quickly when she moves. Only look / hum fidgets while seated; the sleepy face still comes at 25 s.
- **Lie back and watch the sky.** Rarer than sitting: once she has sat down, one roll per idle spell (`LIE_CHANCE` 0.35); if it hits, she lies back at 32 s idle (`LIE_AFTER`). Only when it is not raining or snowing and the ground is dry (`T.rain < 0.05`, `T.wet < 0.3`). The hips tip back 1.32 rad with the thighs counter-rotated so the legs stay on the ground; arms out to the sides; the head drifts slowly (watching clouds). Eyes stay open and happy (not sleepy) while lying. Gets up quickly when she moves. Studio: `window.__herLie = 1` forces it.
- **Energy (tired and hungry).** Reads `window.__game.G.s.energy` (0-100; `systems/energy.js`, LOW = 25; there is no separate hunger stat, and eating is what refills energy). Studio override: `window.__herEnergy`.
  - *Tired* (`L.tired` ramps from 0 at 35 energy to 1 at 5): walking slouched (chest +0.17, head +0.13), arm swing -60%, knees and shins lifted less, flatter bob, more hip sway; the `tired` face (flat mouth, lids at 0.66); a sigh every 6-12 s. The game already slows her to x0.75 at LOW.
  - *Hungry* (energy <= LOW, idle): fidgets `tummy` (hands on her tummy, slow rub), `growl` (a rumble jolt, hugging her middle, blushing), `peek` (reaches into the satchel, nothing, a sigh), with the odd `look`; the `hungry` face (the little frown, eyes open).
  - *Yum*: when energy jumps up by 8 or more (she ate), a 1.6 s happy tummy pat with a little bounce and the excited face.
- **Actions with items and pets (anim pass 4).** (Dec 2026: `shake` joins the gather gestures for the bee farm's fruit trees: both palms on the trunk, rocked with her whole body in time with the tree, then a look up.) Her own poses live in `src/characters/player/acts.js`, called through `cfg.ext.act` before the shared rig's generic poses (villagers unchanged). `startAct(kind, { item })` now carries the item (`st.actItem`, `st.actDur`). Gathering picks a gesture from `src/game/actItems.js` (`ITEM_GESTURE`, with per-gesture durations): `pluck` (mushroom, acorn, moss...: reach, pinch, look at it), `sniff` (flower, herbs: pick and smell, eyes softly closed), `bush` (berries, tea, rice: both hands picking at chest height), `pull` (reed, bamboo: grip low, lean back, pull free), `heavy` (wood, stone, driftwood: deep squat, strain, hug it up), `scoop` (shell, clay: kneel, scoop, little shake), `chip` (crystal, shard: steady, three taps, hold it up), `catch` (firefly, fluff: reach up, clap shut, peek inside), `wool` (pat the sheep, gentle tug). Petting: Pip gets a fast two-handed ruffle, Mochi slow one-handed strokes while kneeling. Placing decor ends with a step back to admire it; feeding Pip ends with an open palm. Each pose sets `st.actMood` (`strain` = focus face, `calm` = eyes softly closed, `wow` = excited) which `life.js` uses for her face. Studio: `?view=charstudio&act=pick&item=flower&dur=1.3` loops an action (`window.__actClock = 0` restarts it).
- **Fishing (anim pass 5).** `src/art/chibi/fishing.js`. A rod (cork grip, reel, tapered blank, guides, red tip; one vertex-coloured mesh + ink) sits in her right fist through the shared rig's `ext.HandR` hook and is oriented each frame in her root frame (pitch `L.rodP`, yaw `L.rodY`) so the cast reads cleanly whatever the arm does. The line (a sagging 20-point line) and a red-and-white bobber live in world space. The pose mirrors the player's hand, read from `cast.reel` ([fishing guide](../fishing.md)): `ready` (the rod goes back as far as the thumb does), `cast` (snap forward, the bobber flies out in an arc and lands on the water), `wait` and `bite` (tip bobbing, then yanked down), `reel` (her left hand turns the handle once for each circle drawn; on a run she leans and swings the rod the way the player pulls), `lift` and `caught` (the rod whips up and the fish hangs from the line, struggling) or `slipped` (slack line, a slump). Fidgets and sitting are off while fishing (`st.fishing` counts as busy). Faces: strain on the wind-up and reel, excited on the snap, bite and catch. The follow camera hands over to `src/world/fishingCamera.js` while `G.ui.fish` is open, so she, the rod and the fish are all in view. The stick throw for Pip still uses the generic cast (no item). Studio: `window.__herFish = { phase: 'reel', k: 0.3 }` forces a phase.
- **Watering (anim pass 6).** `src/art/chibi/watering.js`. A teal watering can with a brass rose hangs from her fist (through `ext.HandR`, oriented in her root frame like the rod: `L.canP`, `L.canY`); the other hand steadies it. *Pour* (act 'water', garden beds 1.8 s, house plants 2.6 s): lift it in front, tip it forward, sweep gently while seven thin jets arc from the rose, break into drops and splash on the soil (one InstancedMesh, 1 draw), tip back; calm face. *Fill* (act 'water' with item 'water', gathering water at the falls, 1.6 s): crouch and dip the can, lift it with effort, a slow drip. The follow camera swings partway round to her side during watering too (`FZ_ACTS` in `App.jsx`). Studio: `?view=charstudio&act=water&dur=1.8` (pour), `&item=water` (fill).
- **Wave at villagers.** A villager close by (`near > 0.3`), at most every 40-70 s: the upper arm out to the side, the forearm up and waving, excited face.
- **Chopping a birch (KT, 26 December 2026).** `src/art/chibi/hatchet.js`: a two-handed axe for `pick` with item `birch` (gesture `chop`, 3 s). Each stroke is a drawn-back and a cutting pose of the axe in her root frame (`STROKES`); after the pose, `hatchetPost` pulls the handle within reach of both arms and reaches each hand onto it with `reachHand`. Her upper arms lengthen a little inside the puffed sleeves during the swing. Timing is shared with the tree in `src/world/birchWork.js`. See the [birch grove](../birch-grove.md).
- **Meadow tools (meadow pass 1).** `src/art/chibi/meadowTools.js`, hooked into `acts.js` (`kite`, `net`) and `ChibiHer` (spool and net in `ext.HandR`, oriented in `meadowToolsPost` like the rod). **Kite:** a long hold (`startAct('kite', { dur: 1e6, lock: 0 })`): both hands forward on the spool, small tugs on the line, a lean back, head up, mood "wow"; the world reads her hand from `window.__herKiteHand` for the line. She can walk while flying it (`window.__kiteMove`: App.jsx keeps her facing the kite and steps her any way the keys say; backing away runs the step cycle backwards). The pose reads `window.__kitePull` (hauling it up: harder tugs, leaning back; slack: leaning forward) and `window.__kiteLoop` (the loop trick: both arms sweep up); the braced legs apply only while she stands. **Net:** a 1.05 s catch: wind-up, a swing down into the grass, then lifted to look (strain, then wow); the follow camera swings partway to her side (`FZ_ACTS.net` 0.6) so the net reads. **Lying in the grass:** `window.__herRest = 'lie'` sits her down and lies her back straight away (same sit and lie layers as the idle lie-back, no idle wait); clearing it stands her up.
- **Butterflies.** `window.__bfly.list` (from `App.jsx`) is scanned with the look-at targets: a butterfly within 2.4 head-heights wins her gaze and is tracked every frame; one inside 0.95 head-heights makes her blink, duck and lean away (0.7 s).

Studio triggers for captures: `__herLife.skipU = 0`, `waveU = 0`, `dodgeU = 0` (with `dodgeSd = ±1`), `idle = 17.6` (sit), `__herFids = ['yawn']`. Set `window.__herNoSit = true` to keep her standing.

Dry weather picks from look, stretch, rock, satchel, hum, pebble, hands and tiptoe; at night (`T.night > 0.6`) from yawn, look, rock and hum; when `T.rain > 0.3` she picks from catch, shiver, look, satchel and hands, and walks with her shoulders a little hunched. `L.fsq` narrows the eyes during a fidget; `fidLookY` points the eyes up or down. Studio: `window.__herFids = ['hum']` forces a fidget (set `__herLife.fidN = 0` to start it now).

**Walk and run.** Anim pass 2 (KT: the old walk was too bouncy, a hop): her walk is `{ stride: 0.6, knee: 0.8, bounce: 0.011, smooth: true, land: 0.35, arm: 0.72, lean: 0.06, twist: 0.15, sway: 0.095, idle: 'contra' }`. `walk.smooth` (shared rig, default off) makes the bob a rounded `1 - sin²` wave instead of the hop-shaped `1 - |sin|` (a sharp corner at every step); `walk.land` scales the footfall squash. Weight shows in hip sway and shoulder twist, not vertical bounce: the measured body bob is about half the old one. Turns lean `-0.07 * turn * move`, up to 1.6x when running (clamp ±0.14). The old walk was `{ rate: 11, stride: 0.55, bounce: 0.026, arm: 0.7, twist: 0.12, sway: 0.075 }`. Run is detected from the phase rate (walk ~7.4/s, run ~10/s): `clamp((rate - 8.3) / 1.6, 0, 1)`. Extra forward lean **0.13 rad**, small extra bounce `0.004 * run * (1 − |sin phase|)`, bigger arm swing, head overlap spring on the bob (`freq 3.2`, `zeta 0.5`, clamp ±0.08).

**Start / stop.** A spring (`freq 1.7`, `zeta 0.42`) kicked by `−Δspeed * 1.6`: a small rock back on start, a forward pitch and settle on a sudden stop, hip squash. Lean clamp `−0.18 … 0.2`.

**Head-led turns.** The shared base rig turns the head by `~0.22 * turn` *against* the turn — cancel that, then add a lead of `0.2 * turn` (clamp ±0.4). A small body lean `−0.04 * turn * move` (clamp ±0.08). Blink when `|turn|` crosses **1.1**.

**Look-at.** Scan villagers and Pip (~3 Hz). Head takes **55%** of the offset via a spring (`freq 2.2`, `zeta 0.75`); the eyes take the rest. Yaw clamp ±1.1 rad, pitch ±0.3. **Ignore** a target behind the character (`|atan2(x, z)| > 1.9`) or **on the head** (`offset.lengthSq() < 9e-4`, about 0.03 units) — a target inside the head makes yaw flip and the eyes twitch. Occasional glance at the camera after 6 s idle (wait 8–18 s, hold ~2–4 s).

**Bike.** Lean into turns `clamp(−turn * 0.12, ±0.2)`, a happy wobble `0.025 * sin(t * 2.1)`, head tilt and a little bop. Mood is `focus` for 4.6 s of every 7 s, then a smile.

**Hair / bun springs.** Four damped springs driven by head acceleration and yaw velocity, written into `HAIR_OFF` and read by the hair + ink shaders (no extra draws). Params `[freq, zeta, gain, limit]`: side L/R `[3.0, 0.42, 1.0, 0.0045]` / `[3.1, 0.42, 1.0, 0.0045]`, top bun `[4.2, 0.5, 0.7, 0.003]`, front locks `[5.0, 0.55, 0.45, 0.002]`. **Side buns may only travel out and up from rest** (`y ≥ 0`, inward ≤ 0.4 mm). Do not let them overshoot down or in toward the shoulder on a down-bounce.

**Scarf and satchel.** `lifePost` runs *after* the base scarf/bag springs (the base kick `−bobVel * 6` and a sideways swing of ~0.8 rad will put the tails into the chest or shoulder). Then: extra overshoot on start/stop/turns; **while moving, scarf `rotation.x` must stay `≤ −0.5 * move`** (tails swing out from the chest, never into the bib); **`rotation.z` clamped to ±0.3**. Satchel gets a lean kick and the fidget bag kick. Villagers that do not opt into `ext.post` are unaffected.

**Gait from real speed (anim pass, Dec 2026; `src/gait.js`).** Her step cycle now comes from how fast she really moves, after collisions, both outdoors and in the house. Before, outdoors followed distance (a light stick push gave tiny slow-motion steps) and indoors followed time (feet slid, and she kept stepping against furniture). Cadence `7.4 * (v / 0.88)^0.555` and stride `min(1, (v / 0.88)^0.445)` keep cadence × stride equal to speed below her walk, so her feet stay planted. At 0.88/s it is exactly the approved walk, and the walk-to-run blend to 10/s at 1.51/s is unchanged (the run keeps its stride). The game passes `st.stepK`, which scales stride, knee, foot, arm swing and bob in the shared rig (only when set: villagers are unchanged), and `st.runK` (run from speed, `(v − 1) / 0.4`), so the indoor brisk walk (~0.9/s) is not read as a run. She sets off a little slower than she stops: travel speed eases in at 6/s and out at 10/s (`speedEase`), and `move` at 6 and 9. Indoors the turn signal now reads her body yaw (it read 0 before, so there was no turn lean or head-first turn inside). Lean amounts are unchanged (KT: leave the lean for now).

**Smooth knee / foot rectifier.** The base knee is `max(0, cos(phase))` — a kink as the leg straightens, worse with a bouncier walk. In the life layer, replace that kink with a smooth rectifier of width **`KE = 0.3`** on knee and foot, and keep the extra run bounce small (0.004). The knee must never lock straight or pop.

**Blinks.** Random every **2–6 s**; **~18%** are double blinks (gap 0.16 s). Close 60 ms, hold 40 ms, open 120 ms (smoothstep). Extra blinks on a quick head turn and at the mid-point of a look-around. Sleepy: drowsy half-lids (`open ≈ 0.42`), fully shut on a nap or a very long idle (>25 s). Forced `?face=blink` / `sleepy` still work.

**Saccades.** Calm, never twitchy. Hold **0.35–1.5 s**. Each move is at least **0.12** eye-units from the last (no micro back-and-forth). Wanted focus is low-passed first (`approach` rate 8). The eye itself approaches at rate 22, **slew-limited to 12 eye-units/s**, monotonic — no spring, so no ringing. Unit-test holds, reversals and the slew limit at 30 / 60 / 144 fps.

**Expressions.** Cells: `happy`, `focus` (flatter smile, slightly lower brows), `sleepy`, `excited` (eyes × 1.05, open mouth). Crossfade at rate **9 / s** (`uCellA` / `uCellB` / `uMix`), not a hard swap. Continuous params for lids, lash shape, eye size, squint and blush. Blush pulses when happy or excited: `1 + 0.32 * blush * (0.75 + 0.25 * sin(t * 2.6))`. Smile + blush + slight squint near friends or while dialogue is open; excited on waves, pickups, pets, photos. They do not speak in dialogue — listen with a nod and a smile; hook a mouth-cell crossfade only if a character gets voice lines.

## Perf rules

- **No new draw calls for life.** Hair stays two draws (cel + ink); face stays one. No new meshes or textures for life. Tools are the exception, and only while in use: hidden otherwise, one cel + one ink mesh per tool, one draw per world-space part. The atlas stays 2×2 cells.
- **No per-frame allocations.** Reuse module-level scratch vectors; springs and schedulers mutate existing state.
- **Life-layer CPU:** keep it well under **0.2 ms/frame** even with 4× mobile CPU throttle (her baseline ≈ 0.03–0.05 ms desktop, 0.09–0.15 ms on iPhone 13 emulation at 4×). Profile with `window.__herProf = { ms: 0, n: 0 }` around `lifeStep`.
- **Startup chunk** (entry, gzip **level 9**, `tests/perf/budget.mjs`): target **≤ 100 KB**, fail **> 110 KB**. New animation code belongs in the lazy character chunk. A hook in `GhibliPerson.jsx` must stay tiny (her life layer added **+0.03 KB**; the cap for that hook is about **+0.3 KB**).
- **Walk-view scene budgets:** mobile **350 calls / 1000k tris**, desktop **500 / 1300k**. Desktop orbit is **900 calls / 1100k tris**. Her own share is 22 calls / 58,380 tris — do not grow it.
- No lag on iPhone. `prefers-reduced-motion` is mandatory (`MOT = 0.35`).

## Glitch checklist

Review clips (or stepped frames) before showing KT. For each item, fix in the life layer or the capture path, not by weakening the shared villager pose unless the bug is truly in the shared rig and KT agrees.

1. **Eye jitter / twitch.** Eyes must hold 0.35–1.5 s and move once, smoothly, in one direction. Check: a gaze spring that is underdamped; a look target that changes every frame; a target on or inside the head (including a debug hook that writes `0,0,0`); excited mode raising the saccade rate. Confirm with the gaze unit test and by sampling `gx` during an expression change.
2. **Scarf in the chest or bib.** Watch downward walk bounces and turns from the front. After `lifePost`, tails must stay off the bib (`rotation.x ≤ −0.5 * move`) and near the centre line (`z` in ±0.3).
3. **Side bun in the shoulder or arm.** Watch the near bun on the down-bounce (front and 3/4). It must not travel below or inward of rest. If a new hairstyle sits on the shoulder, give it the same out-and-up clamp (or a tighter one).
4. **Knee pop as the leg straightens.** Watch the far leg at mid-stride, especially into a run. Plot knee/foot `rotation.x` if needed: a kink in the first or second difference means the rectifier is missing or too sharp. Never let the knee lock at 0.
5. **Hands through the hair, or the face “sliding” up the head.** The face decal is a rigid child of the head bone (skin weight at the eyes/mouth should be ≥ 0.95). If the features look like they slide, the head is pitching too far, not the UVs coming loose — reduce the idle/fidget head pitch (keep stretch ≲ 0.13 rad). Arms that go overhead will hit side buns; use a forward/outward reach instead. Check the peak from front, 3/4, side and back.

Also: do not capture with the **hero** camera (see below). A solid wall filling the frame is almost always the camera inside scenery.

## Capture and verify

- In-game clips use the **follow** camera (what players use; it raycasts against `OCC` and will not go through walls). **Never** `?view=hero` or `window.__setView('hero')` — hero sits 0.95 forward and 0.45 to the side with no occlusion, and will clip through houses.
- Start bike (and other in-world action) clips in the **meadow** (`?at=meadow`), not the village square, so the whole clip stays in the open. Capture zoom may be tightened in the script (`window.__cam.zoom = 0.7`) without changing the game camera.
- Review the stepped frames yourself (especially starts, stops, turns, down-bounces, stretches, blinks, expression changes, and 1 s either side of any suspected glitch) **before** showing KT.
- `npm run build` and `node --test tests/unit/*.test.mjs` must pass. Add or extend tests when you change `lifeCore` (springs, blink, gaze).
- Check the startup chunk with `tests/perf/budget.mjs` (gzip level 9) and confirm draw calls / tris have not grown.

## Process

- Work in a **new worktree**, branched from `origin/main`. `/workspace/tiny-planet-repo` is read-only and must never be used.
- **Commit after each milestone. Never push.** Codor pushes. Nothing merges or goes live without **KT's yes**.
- Leave other characters unchanged unless the task is specifically to give them this layer.
- Do not send or post anything externally.

## Adding a new villager

Do not start a villager until KT asks. When they do:

1. Read the companion design guide (`docs/characters/chibi-character-design.md`) first, then this document. Match approved proportions, face recipe and hair construction; change identity with hair, colour, age and outfit, not a new body language.
2. Put the character in a **lazy** module. Do not add animation logic to the startup chunk.
3. Reuse `lifeCore.js`. Parameterise `life.js` (or a thin wrapper) with that character's fidget set, walk params and hair-spring weights. Wire `cfg.ext.life` and `cfg.ext.post` only — do not grow `GhibliPerson` beyond the existing hooks.
4. Drive the face from `st.life` (analytic eyes if they share the shader; otherwise still blink / gaze / crossfade rather than hard swaps).
5. Tune hair and scarf clamps for *their* hair and costume (a bob, a hat, or no satchel will need different limits than her side buns).
6. Run the unit tests, the startup-chunk check, the glitch checklist, and a follow-camera capture (meadow or another open spot). Confirm reduced-motion still damps them.
7. Commit, do not push, and wait for KT.

## Grandma Fuku (pass 40): gentle, wise, caring, friendly

Review: [`ref/fuku-animations-pass40.mp4`](ref/fuku-animations-pass40.mp4), stills [`ref/fuku-animations-pass40.jpg`](ref/fuku-animations-pass40.jpg).

- **Arms that move.** Her sleeves are no longer one mesh on the chest: per side a static part (sloped shoulder, joint ball, yoke), an upper sleeve on a pivot at the shoulder joint and a forearm (cuff, hand) on a pivot at the elbow (`armsParts` / `attachLook` in `ChibiFuku.jsx`, stored on `chest.userData.fukuArms`). The skinned rig arms stay collapsed. `fukuArms` aims each piece at target directions in the chest frame (`aimArm`: shortest-arc rotation, blended from the clasped rest pose by a weight). Note: `Quaternion.slerpQuaternions(a, b)` copies `a` into the target first, so never pass the target as `b`.
- **Wave hello** (6): right upper arm out and forward, forearm up, a slow small wave (6.5 rad/s, +-0.32). Fires on the shared wave trigger (`L.waveU`, villager nearby, `waveEvery`), 2.6 s.
- **Delighted surprise** (11): both hands up to her chin, excited face, blush, a tiny bounce, 2.0 s. Fires when a chat starts (`st.act` becomes `chat`).
- **Knowing nod** (3): new fidget `nod` (life.js): two slow nods, closed-eye smile, slight tilt.
- **Fond look** (4): new fidget `fond`: turns slowly to one side, tilts, warm smile, a little nod, back.
- **Contented hum** (2): the shared `hum` with her eyes nearly closed (new profile field `humEyes`, Fuku 0.85).
- **Slow breathing and a soft sway** (1): `fukuSway`, on top of the shared breathing while idle (0.85 rad/s sway, slower deeper breath).
- **Gentle shuffle** (14): `cfg.walk` rate 6.0, stride 0.30, knee 0.32, bounce 0.004, lean 0.15, sway 0.09; the clasped hands bob a little with the steps.
- Profile: the teacup fidgets are gone; sets are built from `fond`, `hum`, `nod`, `look`, `rock` (and `yawn` at night).
- Debug: `window.__fukuDo = 'wave' | 'delight'` starts a reaction; `window.__fukuLife` is her life state (the clip tool waits on `__herLife`; a copy that waits on `__fukuLife` films her alone).
- Cost: the moving sleeves are 8 extra draw calls (studio ~24).

## Grandpa Ishi (motion pass 1)

Vibe (KT): slow-moving, chill and loud. Clips: [`ref/ishi-anim-pass1.jpg`](ref/ishi-anim-pass1.jpg). Code: `ISHI_MOTION` in `motion.js`; his own poses in `src/characters/villagers/ChibiIshi.jsx` (`restArms`, `ishiActs`, `smokeStep`), on top of the shared life layer (which times them as fidgets).

- **Arms on the rig.** Until now the drafts hid the rig's arms and drew fixed chest-parented sleeves, so nothing could move. Ishi has real arms; the wide haori sleeves (upper arm + forearm with the mouth and hanging bag), the cane and the pipe ride the arm bones. `REST` is his rest pose (right fist on the cane, left fist holding the pipe at the belly), blended in under game actions; the cane arm steps along when he walks.
- New opt-in body knob `armStrict`: a vertex nearer an arm's surface than the torso's follows only that arm's bones. Without it the hips' wide skin falloff held the hand back at the waist whenever the forearm bent away from the body (a stretched hand floating off the fist).
- **Walk**: slow and chill: `rate 5.8`, `stride 0.36`, `bounce 0.005`, `sway 0.09`, `arm 0.2`, a slight stoop (`lean 0.14`).
- **Profile**: `lively 0.6`; idle every 4-9 s after 3 s still; picks between `smoke` (6.5 s) and `laugh` (3 s) with the odd look round; no sitting on the grass, no skip, skid, lie or dodge.
- **Smoke** (6.5 s): raises the pipe to his lips, a slow draw (eyes shut, chest swells), lowers it, tips his head back and lets the smoke out (squinting, content). His arms are too short to reach his mouth, so the pose is solved once (`solveDraw`, a small coordinate search): upper arm, forearm (the elbow bends forward only), a nod of up to 0.32 and the pipe tipping up to 1.4 rad in his fist; error 0.002 unit. The bowl smoulders with a thin wisp, faster while he draws; the exhale is a stream from under the mustache. Smoke is one InstancedMesh in the scene (22 puffs, 1 draw while alive).
- **Laugh** (3 s): a big loud "ho ho ho": leans way back (root -0.09, chest -0.26, head -0.2), the belly bounces at 9 Hz, his free hand on his belly, blush up. Face: a new `laugh` mood (the excited atlas cell with an open laughing mouth under the mustache) and `uArc` in the face shader, which flips the closed-eye lash into a squeezed happy ^. The mustache lifts off the mouth and the brows rise through hair groups 0 and 3 (`aW`), so no extra draws.
- Face decal can reach lower per character (`makeFace({ fy0 })`) for the mouth under his mustache.
- Pitfall: `hips.position.z` is not reset by the base rig; adding to it slid him across the floor every frame. Use root y and rotations only.
- Not done yet: a loud laugh triggered by talking to him or by events (it is an idle fidget for now), smoking while seated on the bench, the in-game follow camera check (he is still a dev-only draft).

### Ishi motion pass 2 (KT: no mouth in the laugh, it hides under the mustache; more animations, used when talking to him)

Clips: [`ref/ishi-anim-pass2.jpg`](ref/ishi-anim-pass2.jpg).

- **Laugh**: no mouth any more (the excited cell is blank for `kind: 'ishi'`); the mustache bounces with each "ho" (lift 0.0010 + 0.0014 per beat) instead of lifting off a mouth.
- **New gestures** (poses in `ishiActs`, durations in `ISHI_MOTION.fidgets`; some also join his idle sets):
  - `nod` (2.2 s): a slow "mm-hm", three soft nods, eyes half closed, brows up a touch.
  - `ponder` (3.4 s): strokes his mustache with the pipe hand (the solved pipe pose at 82%, the forearm rocking), eyes up and to the side, head tilted, brows raised, a blink midway.
  - `point` (2.6 s): telling a story: the arm reaches out in front, the stem aimed at you (pipe tip -1.1), jabbing on each beat, leaning in, brows down.
  - `thump` (2.2 s): "Hmph!": lifts the cane and thumps it down twice with a jolt, chin up, eyes shut, head turned away, brows down.
- **Talking**: `src/characters/villagers/ishiTalk.js` (pure, tested in `tests/unit/ishi-talk.test.mjs`) maps a line to a gesture: his pipe -> smoke; "Hmph", the young, too fast -> thump; jokes, "funny", "orders" -> laugh; stories, tales, "sit", "listen" -> point; a question or a musing -> ponder; anything else -> nod. Never the same gesture twice in a row unless only one fits. `talkGestures` starts it each time the dialogue page changes while `TALK.open` is the grandpa. Studio: `window.__ishiSay(line)`.

### Ishi motion pass 3 (KT: the gift chuckle; dozing off now and then, also when he sits, sometimes by day)

Clips: [`ref/ishi-anim-pass3.jpg`](ref/ishi-anim-pass3.jpg).

- **Chuckle** (2.6 s): a gift he loves ("I love this!", "For me?", "How thoughtful" -> `ishiGesture` 'chuckle'): pats his belly with the pipe fist, shoulders shaking, eyes ^ ^, cheeks pink, the mustache jiggling.
- **Doze**: rolled once per idle spell after `dozeAfter` (10 s) of idle time (fidgets do not reset it): standing at night 40%, seated at night 75%, seated by day 35% (`ISHI_MOTION.doze`), never standing by day. Standing he leans on his cane; his head sinks over ~5.5 s, catches itself, sinks again (6.5 s cycle); slow deep breaths; eyes shut, the pipe hand drops. Fidgets stop while he dozes. Talking to him wakes him with a start (a jolt, wide eyes, brows up, a blush) and that idle spell does not roll again. Studio: `window.__ishiDoze = 1` forces the roll.
- Seated is the game's bench `sit` act; the studio's `act=sit` preview does not bend his legs, so check the seated doze on the bench once he is in the game.

### Ishi in the game (KT: put him in the real game)

Shots: [`ref/ishi-in-game.jpg`](ref/ishi-in-game.jpg).

- `App.jsx` renders `ChibiIshi` (lazy chunk) in the grandpa walker's slot when `CHIBI` is on (`?chibi=0` keeps the old grandpa). He keeps grandpa's routine: morning stretch, chatting at the square by day, the bench with Fuku in the evening and at night (`sit` act), and dialogue (`TALK.open.key === 'grandpa'`) drives his talk gestures. Startup entry 98.3 -> 98.4 KB gz.
- Fix in the shared life layer: a chibi villager is in `NPCS` too, so the look-at scan skips its own entry (it looked at, and waved at, itself).
- The wide trouser legs now ride the thigh and shin bones (`trouserLegGeos`), so they fold over his knees when he sits; the seat piece stays on the hips.
- Fuku and Hoshino stay dev-only drafts.
- Size (KT: he looked small next to her): villager slots draw at scale 0.8 (sized for the old long-legged villagers), so Ishi stood 0.349 tall to her 0.434 (80%). KT: the same height as her: he is drawn at 0.995 (head top 0.434, the same as hers). `st.seatDrop = 0.035` keeps his seat on the bench where the old grandpa sat.

## Professor Hoshino: curious, clever, excitable, passionate (approved list from KT)

His own poses are in `src/characters/villagers/hoshinoActs.js`. They run after `lifeStep` and add to the same bones. The profile is `HOSHINO_MOTION` in `motion.js`, and he fidgets often (`fidgetEvery [4, 9]`).

| Fidget | s | What it shows |
|---|---|---|
| `eureka` | 3.2 | Sudden idea. He freezes, a finger goes up beside his head (forward, clear of the hair), he rises onto his toes, then gives a quick double nod. It plays at most once per idle spell; a second roll becomes `chin`. |
| `peer` | 3.8 | Bends from the hips to look at something by his feet, pushes his glasses up halfway through, squints. |
| `chin` | 4.2 | "Hmm." Hand on his chin, the other forearm across his middle, head tilted, eyes up and aside, fingers tapping. |
| `lecture` | 4.4 | Explains to the air. One hand open and presenting on the beats, the other counting points, the mouth talking (excited and happy faces alternating). |
| `behind` | 5.0 | Hands clasped behind his back, rocking gently heel to toe, gazing about. His calm default. |
| `notebook` | 6.0 | Takes a small red pocket notebook and a pencil out of his jacket, scribbles (life.js writing pose, brought in to his middle), puts them back. The props sit on the forearm bones and are drawn only while out (`L.book`). |
| `greet` | 2.8 | When she comes near (App's scholar walker, within 0.6 units, 65% of the time, at most every 30 s), he stops, turns to her, rises onto his toes with both hands up, then beckons, delighted. Studio: `window.__hoshinoGreet()`. |

Rules found while building these:

- **No head pitch up.** Tipping his big head back hid the face decal. The eyes do the looking up instead (`L.gy`).
- **Keep raised arms forward.** Raise his arms forward rather than out to the side. Two new opt-in body knobs keep raised arms looking right: `armAO` lifts the rest-pose body shadow off the arms, so a raised sleeve does not turn pink, and `headStrict` binds everything above the neck to the head bone, so a turning head does not bury one eye under the skin.

**Walk:** brisk, short steps with a forward lean, as if he is always off to something interesting: `rate 9.4, stride 0.38, lean 0.17, arm 0.3`.

## Gonta (motion pass 1)

Vibe (KT): patient, resilient, adaptable, close to nature; a fisherman. Clips: [`ref/gonta-anim-pass1.jpg`](ref/gonta-anim-pass1.jpg) (walk with the rod, reel, catch while seated, cast, stubble, back stretch, gift hum, nod). Code: `GONTA_MOTION` in `motion.js`; his poses, props and fishing phases in `src/characters/villagers/ChibiGonta.jsx` (`fishPose`, `gontaActs`, `fishStep`, `Rod`, `GontaGear`, `rodPost`), on top of the shared life layer.

- **Walk** (`cfg.walk`): heavy and unhurried: `rate 6.4`, `stride 0.40`, `bounce 0.007`, `sway 0.085`, `twist 0.07`, `arm 0.30`, `land 0.35`.
- **Rod over the shoulder**: rolled each time he sets off walking (`carryChance 0.5`); otherwise he walks empty-handed. The right arm lifts to hold the rod's butt in front of the shoulder; the rod hangs from the fist through `ext.HandR` and is oriented each frame in his root frame (`rodPost`), not by the arm.
- **Fishing** (the game's `fish` act, through `ext.act`): he either stands or sits on his folding chair (`sitChance 0.5`, rolled per session; the seat drops the root 0.051 so the boots stay on the ground). The chair, tackle box and bucket (with two fish) are set on the ground while he fishes (`GontaGear`, in his ground frame; standing, the chair stands beside him). Phases: wait (rod across the body over the left fist, a slow bob, calm face, `fishWait 7-14 s`) -> reel (2.4 s, both hands, a heave and a crank, strain face, the bobber pulled in) -> catch (3.0 s, `catchChance 0.4`: the rod up, the fish dangling and wriggling, the wow face, then it drops into the bucket) or straight to cast (1.5 s: the rod back over the shoulder and forward, the bobber flying out) -> wait. The line is one `Line` with a gentle sag; bobber, fish and gear are small merged meshes shown only while fishing.
- **Idle**: `stubble` (3.2 s, the left hand up to the jaw, a quick scratch, chin up, eyes narrowed) and `backstretch` (3.4 s, hands to the lower back, a slow arch back with the eyes shut); with the rod on his shoulder he only scratches. No sitting on the grass, no skip, skid, lie or dodge.
- **Reactions**: a nod instead of a wave when a villager is near (`nodEvery 25-45 s`); a pleased hum when given a gift (hands clasped, a little sway, eyes shut, blush): set `st.gift = true` or call `window.__gontaGift()`.
- Studio hooks: `?act=fish&dur=999` with `&gsit=0|1` and `&gphase=wait|reel|catch|cast`; `&gcarry=0|1`; `&greact=nod|gift`; `&gfid=stubble|backstretch`; `window.__gontaG` (his state) for clips.
- Not done yet: Gonta is still a dev-only draft (`?dev=chibi-drafts`), so the game's villager routine (and its follow camera) has not been checked with him; the gift hook is not yet wired to the game's gifting.

### Gonta pass 2: the chair, and in the game

- **Chair** ([`ref/gonta-chair-pass2.jpg`](ref/gonta-chair-pass2.jpg)): bigger and taller (seat 0.072 high, 0.098 wide, backrest to about 0.12) and set a little back, so it reads beside and behind him; standing, it stands 0.14 to his side. Seated, the root drops only 0.034 and the knees sit lower and a little apart (thighs -0.95, shins 0.85), so the boots come out at the coat hem instead of through the front of the rigid coat.
- **In the game**: `CHIBI_IN_GAME` in `App.jsx` swaps the shipped fisherman for Gonta (a lazy chunk; `?chibi=0` keeps the old look). His routine (`npc/villagers/gontaOharu.js`) is unchanged: fishing at the long pier's root in the morning, day and evening, eating and resting at the pier seat. The game's greeting `wave` becomes his nod (`ext.act`), a gift that is not disliked sets `st.gift` (`systems/Panels.jsx`), and the bobber floats on the harbour water (`R + HARB_W - WATER_DROP`), not on the pier.
- Debug spot: `?at=pier` (`&pierA=` angle round his spot, 0 = out along the pier; `&pierD=` distance) puts her beside him.
- Known: his spot sits tight between the fishers' house and the pier root (it was the old fisherman's spot too), so the follow camera mostly sees him from above or behind the house ([`ref/gonta-in-game-pier.jpg`](ref/gonta-in-game-pier.jpg)). Moving his fishing spot out onto the pier deck would fix that; it needs the deck height for walkers on the pier.

### Gonta pass 3: coat off the chair, height

- **Seated: a bigger chair, the coat unchanged** ([`ref/gonta-chair-pass4.jpg`](ref/gonta-chair-pass4.jpg)). Tried and rejected (KT): gathering the coat up from the shoulders when he sits. Instead the camp chair is about as wide as his coat (seat 0.19 x 0.16 at 0.072; 0.27 and 0.225 were too wide, KT), with armrests at 0.135 and a tall backrest behind him (to 0.235, at z -0.118), so it reads round him from the side, the front and behind. Standing, it stands 0.24 to his side; the tackle box and bucket moved out to clear it.
- **Height** ([`ref/gonta-height-vs-her.jpg`](ref/gonta-height-vs-her.jpg)): at the same scale he and she are equally tall (eyes level, his beanie crown level with her bun), but the game draws villagers at 0.8 of her. `CHIBI_IN_GAME` now carries a scale per character: Gonta 1.06 of her, slightly taller (KT). Studio check: `?view=charstudio&dev=chibi-drafts&cast=gonta&gscale=1.06`.

## Hana (motion pass 1): cheerful, bubbly, energetic, loves flowers (list approved by KT)

Review sheet: [`ref/hana-motion-pass1.jpg`](ref/hana-motion-pass1.jpg).

- **Code:** her own poses are in `src/characters/villagers/hanaActs.js` and run after `lifeStep`, adding to the same bones (the same pattern as Hoshino).
- **Profile:** `HANA_MOTION` in `motion.js` (`lively 1.12`, `fidgetEvery [4, 9]`).
- **Studio:** `?view=charstudio&dev=chibi-drafts&char=hana`, with these hooks:
  - `window.__hanaDo('twirl' | 'sniff' | 'pick' | 'bounce' | 'greet')` plays a move;
  - `window.__hanaGreet()` triggers the greeting;
  - `window.__hanaBasket(true | false)` and `&basket=1|0` turn the basket on or off.

| Move | s | What it shows |
|---|---|---|
| `twirl` | 2.6 | Spins once on the spot (a full turn, so she ends where she started), arms out. The skirt flares (the dress group scales out 16%) and the pigtails fling out. She lands with her hands clasped under her chin, head tilted, one heel kicked up. At most once per idle spell; a second roll becomes `bounce`. |
| `sniff` | 3.8 | Squats (knees, hardly any bow: a bow hides her face under the hat brim), cups a flower at her feet, sniffs with little head bobs and eyes softly closed, then a happy sway. In the studio a small flower grows in at her feet as a stand-in (in the game the meadow has real ones). |
| `pick` | 4.4 | Squats, picks a flower with her right hand (a little tug), holds it up in front of her face to admire it, then tucks it into the hat band on her right side. The flower **stays in her hat** until night. With the basket, it goes into the basket instead (one more flower shows in it). |
| `bounce` | 2.2 | Can't stand still: low bounces on her toes (0.0035) with her fists up by her chin. |
| `greet` | 2.8 | When the player comes near (`st.greetN` bumps, as for Hoshino): pops up onto her toes and waves both arms over her head in a V, forward and clear of the hat brim, pigtails hopping. In the game it needs a walker to bump `st.greetN` once she ships. |
| happy walk | | No extra spring (KT): a smile, a little side-to-side head bob in time with her steps (0.06 rad), a touch more arm swing (`walk.arm 0.78`). |
| basket | | Sometimes (50%, rolled at spawn and again each morning) she carries a small wicker basket of flowers hanging from her left hand. The arm stays slightly bent and swings less. The basket is counter-rotated against the arm chain so it hangs level, with a soft swing from her walk. Her own two-armed moves (twirl, greet, bounce) take the arm back while they play. |

Found while building these:

- **The rig never resets the root bone's yaw each frame,** so an additive `root.rotation.y` piles up (the first twirl spun 186 rad). Apply only the change each frame, and take the finished full turn back off at the end (invisible).
- **The pigtail springs only react to head movement,** and a spin on the spot hardly moves the head. So the twirl and the greeting push the springs directly (`hanaHair`).
- **The picked flower belongs past the fist along the forearm's -y,** with its stem back through the hand. At first its head sat inside the forearm.

### Hana: closed smile (KT: her mouth should not look open all the time)

Sheet: [`ref/hana-hat-mouth-pass.jpg`](ref/hana-hat-mouth-pass.jpg).

- Her `happy` face is now the closed smile (the castFace override that gave her an open smile when happy is gone). The open mouth is the `excited` face, used only at the peaks:
  - the twirl's landing pose (closed smile while spinning)
  - admiring the picked flower
  - the greeting
  - a quick giggle on about one bounce in three
- The sniff stays a contented closed smile throughout, and so does the happy walk.

### Hana: butterfly; in the game

- **`butterfly` (5.0 s).** Her own butterfly (`hanaButterfly`: two round pale-blue wings hinged on a little body, flapping) flutters in from the front right and loops in front of her face, about 0.34 out from her. She follows it with her eyes and her head; the head turns up to 0.5 rad, with no head pitch up. She gets ready (knees bend, cupped hands come up), then lunges onto her toes, leaning in, and claps her hands shut at face height, with a blink. It slips out just above. She peeks into her empty hands (focus face), then looks up and laughs while it flutters off to the left and away. It is in her day set twice.
- **The rig does not reset the root bone's z either,** so the lunge's step forward uses the same apply-the-change pattern as the twirl's yaw.
- **In the game:**
  - `App.jsx` renders her for the 'basket girl' walker as a lazy chunk (`ChibiHana`, scale 1, so she stands a little shorter than the player), at her walk rate of 11.
  - When the player comes near, she greets them the way Hoshino does: within 0.6, 65% of the time, at most every 30 s.
  - Debug spot: `?at=hana` puts the player beside her (`&hanaD=` sets the distance). She keeps walking, so `window.__toHana()` catches up with her. In slow headless runs the villagers load one at a time; `window.__npcDbg()` lists which ones are ready.
  - The sniff's little ground flower appears in the game too, wherever she stops.

### Hana's day in the game (KT: she doesn't have to keep walking; sometimes resting, idling, or in the village)

She no longer walks the loop path all day. `npc/villagers/hana.js` gives her a day plan (anchor mode). Her old path entry is still built first, so the shared `rnd()` sequence and every later random placement stay the same; it is then swapped for her plan.

- **Spots:**
  - Three flower patches on the grass just off the path, where it leaves the village, facing out over the grass: path t 0.42, 0.48 and 0.38, 0.24–0.3 off the path.
  - Two spots in the square: `sqSpot(0.34, 1.75)` and `sqSpot(0.5, 5.3)`, clear of the bench, the stalls and the chat spot.
  - Each spot is at least 0.39 clear of houses, yards and trees (checked with `?at=hana` and `window.__hanaSpots()`). An earlier patch at t 0.24 was only 0.09 from a yard and was moved.
- **Stays:** 24–40 s at each spot (60 s at night), and she walks between them. A few stays drift slowly, so she wanders about.
  - Morning: the flower patches.
  - Day: patches and the square.
  - Evening: mostly the square.
  - Night: resting in the square.
- **Moves during stays:** `HANA_MOTION.restActs ['look', 'sit']`, so standing at a spot still counts as idle. Her own moves play there (sniff, pick, twirl, bounce, butterfly, plus look and hum), every 4–9 s once she has stood 2.6 s.
- **Sitting:** after 24 s at a spot the life layer sits her down on the grass to rest (`sitAfter 24`).
- **Greeting:** this also fixes it in the game. It used to be cut off the next frame, because stopping for it set the 'look' activity, which counted as busy.
- **Checked in the game:** stays → her moves fire (look, hum…) → she walks to her next spot, waving at a villager she passes. `window.__hanaDbg()` shows her activity, idle time and current move. Headless software rendering runs the game about 7× slower than real time, so watch for a few minutes.

## Daikichi (motion pass 1): fiery, passionate, loud noodle cook (list approved by KT)

Review sheet: [`ref/daikichi-motion-pass1.jpg`](ref/daikichi-motion-pass1.jpg) · clip: [`ref/daikichi-motion-pass1.mp4`](ref/daikichi-motion-pass1.mp4) (cook, welcome at the station, laugh at the station, then welcome and laugh away from it).

- **Code:** his own poses are in `src/characters/villagers/daikichiActs.js`. They run after `lifeStep` and add to the same bones (the same pattern as Hana and Hoshino). The props (wok station, wok, spatula) are in `ChibiDaikichi.jsx` (`Gear`), mounted through portals into his bone tree.
- **Profile:** `DAIKICHI_MOTION` in `motion.js` (`lively 1.1`, `fidgetEvery [2, 5]`). It has a new `station` list: what he picks at his wok (mostly `cook`).
- **Studio:** `?view=charstudio&dev=chibi-drafts&char=daikichi` (the station is on; `&station=0` turns it off), with these hooks:
  - `window.__daikichiDo('cook' | 'welcome' | 'laugh')` plays a move;
  - `window.__daikichiGreet()` triggers the welcome;
  - `window.__daikichiStation(true | false)` turns the station on or off.
- **Shop:** later (KT). In the game his stove now stands at his stall all day (see "Daikichi in the game" below).

| Move | s | What it shows |
|---|---|---|
| station | | A clay charcoal stove (a tall shichirin with iron bands, a wok ring and a glowing draft window) stands in front of him. His left hand keeps hold of the wok handle the whole time, and his right holds a wok spatula over the bowl. Between moves: a slow idle stir, eyes on the wok, a focused face. |
| `cook` | 7.0 | An energetic stir-fry. The left hand shakes the wok back and forth (3.2 Hz). Every beat (1.35 s) brings a toss: the wok pulls back and tips up, the noodles and vegetables fly up and land back in, and the flame roars. The spatula works in quick circles. Knees bounce, the head bobs in time, and he shouts on each toss (the excited face) with fierce focus in between. |
| `welcome` | 2.8 | The player comes near (`st.greetN` bumps). He leans in and throws his right fist up high and out to his side, clear of his face (at the station, the spatula goes up with it). Then he pumps it twice with a big open-mouthed shout. Away from the station, the other fist comes up at his side. |
| `laugh` | 3.2 | A belly laugh: a hand on his belly (both hands away from the station; at the station his left stays on the wok), shoulders bouncing, the body rocking, eyes squeezed into ^ (laugh face, `L.arc`), mouth wide open. |

Found while building these:

- **The wok is not on a bone.** `daikichiPost` places it after `lifePost` each frame. Its handle end goes in his left hand (an empty `dkHandL` on the forearm), it turns toward the stove, and it pitches so the bowl rides on the ring. The shakes and tosses come from his arm and stay attached however the arm moves. Tilting the bowl 0.5 rad on the toss stood it nearly on end; 0.22 reads as a flick.
- **Props mount a frame or two after the body.** The prop lookup caches only once every prop is found; caching the first, empty lookup lost them for good.
- **Raised arms go out to his side, not up the middle.** Straight up (`upR.z` inward), the fist and spatula crossed his face.
- **Draw calls:** 20 without the station, 31 with it (stove, flame, glow, wok, food, spatula). The station is a set piece, so it does not count against the 22 per character.

### Daikichi in the game (KT: the station always there, a varied day, between Gonta and Kiko in size)

Sheet: [`ref/daikichi-in-game.jpg`](ref/daikichi-in-game.jpg) · clip: [`ref/daikichi-tout.mp4`](ref/daikichi-tout.mp4).

- **In the game:** App.jsx renders `ChibiDaikichi` for the `cook` walker when the chibi look is on (`?chibi=0` keeps the old cook with the broom). He is lazy-loaded like the rest of the cast.
- **His stove stands at his stall all the time:** `CookStove` (same chunk), placed by App.jsx at `COOK.stove`. The stove's flame flickers by itself and roars with his tosses. While he is away his wok rests on the ring, handle back toward where he stands. When he arrives for a `cook` stop he takes it up, and the wok in his hand is the one that shows.
- **He walks to the stove to cook.** The cook stop has `snap: true`: on arrival the anchor walker puts him exactly on his spot (a new, opt-in plan flag in App.jsx), so the wok in his hand lands on the stove's ring.
- **His day** (`cookPlan` in `src/npc/villagers/daikichi.js`, cycling by time like the other anchor walkers):
  - `cook` at the stove (most of the day);
  - `tout` out front beside the stove, looking round for customers: his own idle list `DAIKICHI_MOTION.tout` (look, wave, welcome, laugh);
  - `stroll`: walks across the square with his spatula in hand and looks round there (`tool: 'spatula'`; App.jsx passes the plan's `tool` on as `st.tool`, also new and opt-in);
  - night: out front, then late-night noodles.
  - The player coming near triggers his welcome (like Hoshino and Hana). A passing villager's greeting gets a big wave back (`wave`, with his free arm when the spatula is in his right hand).
- **Spots:** his stall is at `sqSpot(0.3, 5.85)`, beside the path where passers-by go, facing the middle of the square. Merging main brought Kiko's tables into the square, and his first spot in the square (0.4, 4.0) ended up 0.2 from her kneading table, so the checks now include her tables and work spots. All his spots were checked clear of houses, colliders, the path, the decor spots and the laundry line with `?at=cook` (`__cookSpots()`, `__cookFind(d0, d1)`), and kept away from the bench, the chat spot, the oven, the bakery stall and Hana's spots. His first spot (0.7, 2.45) put the laundry line's pole through him, which none of the existing checks caught. `?cookStop=cook|tout|stroll` holds one stop for review; `?at=cook&cookD=&cookA=` stands the player in front of his stall.
- **Size (KT):** see the cast heights note in `chibi-character-design.md` (all game sizes are now in `src/art/chibi/castScale.js`).
- **Spatula carry:** the right forearm comes up and the spatula is tipped up like a baton (it angles down into the wok at the stove). The welcome and the laugh pose the arm themselves.

## Kiko the baker (caring, creative, generous, friendly)

Her own poses live in `src/characters/villagers/kikoActs.js` (plain JS, tested in `tests/unit/kiko-acts.test.mjs`) and run through
`cfg.ext.act` (routine acts, blended by the act weight) or her life hook (idle fidgets). Props are hers:
`ChibiKiko.jsx` draws the dough and the bun. Her tables are `src/world/bakeryTables.js`; `BAKER_SIZE 1.34` scales her
and the tables together (KT: a little taller than the player, shorter than Gonta).

| Act / fidget | What she does | Numbers |
|---|---|---|
| `knead` (morning, kneading table) | push the dough away with both hands, fold it back, quarter turn; focus face; dough squashes on each press, flour puff every 4th | cycle 1.8 s (KT: good as is) |
| `sell` (bread table) | reach into the basket, lift a bun (in her right hand), offer it to the square with a nod, put it back, wait swaying with hands clasped | cycle 8 s |
| `greet` (in front of both tables, `BAKERY_FRONT`) | look around the square, call customers (hand by her mouth, then beckon), look, happy two-handed wave | cycle ≈ 13.3 s |
| `chat` | nods, an open right hand rising with the talk, the other hand at her apron | |
| fidget `call` / `wave2` | the same call and wave when she idles; wave uses the yawn reach (upper arms 1.7, forearms bent 0.6) and ^ ^ eyes | 3.2 s / 2.6 s |

Studio: `?view=charstudio&dev=chibi-drafts&char=kiko&act=greet&dur=99&actt=9.8` (actt freezes the act clock),
`&table=knead|bread` shows her table. Game: `?at=bakery` (orbit with `ba`, `bd`; `camd` for camera distance).

### Kiko — review fixes (after merging main's chibi Gonta / Hana)

- **Sizes (KT: Gonta > Kiko > her):** `BAKER_SIZE 1.42` (her tables scale with her). Studio line-up at game scales:
  `?view=charstudio&dev=chibi-drafts&cast=trio` (her 1, Kiko 0.8 × BAKER_SIZE, Gonta 1.06).
- **Smile balance (KT: not always mouth open):** her happy face is the closed smile; the mouth opens only at speaking
  moments: offering a bun, talking beats in chat, calling and waving (open 15–60 % of each act, tested). Moods go
  through the life layer's `st.actMood` (strain = focus, wow = open smile).
- **Layout:** `BAKER_SPOTS` in `bakeryTables.js` (selling spot moved to the far side of the chat spot; greeting and
  night spot in front of the bread table). Every walker in the square walks round her tables (`src/npc/route.js`,
  a shortest path over the table corners); the player collides with three circles along each table.
  `tests/unit/bakery-layout.test.mjs` checks every spot and every walk between them.
- **Dough:** shown only once she stands still at the kneading table (it no longer floats along as she walks off).

## Mr. Tanabe the postman (motion pass 1): hard-working, punctual, reliable, someone you can ask for help (KT picked from a list)

KT's picks: walk #1 (brisk, upright), idles #4 (pocket watch), #5 (sort the post), #10 (cap-touch bow greeting), and an
occasional short break on a square bench.

- **Profile** `TANABE_MOTION` (motion.js): his own fidgets `watch` 3.8 s, `post` 5.4 s, `bow` 2.6 s; the day set weights
  watch and post; `restActs: ['look', 'sit', 'stretch']`, so they also play seated. No skip, skid, lie or wave.
- **Walk** (ChibiTanabe.jsx): `rate 10, stride 0.52, knee 0.7, bounce 0.007, land 0.28, arm 0.6, lean 0.025, twist 0.08,
  sway 0.04`. Chest up, a purposeful arm swing, little bob or sway (was lean 0.05, sway 0.06, bounce 0.009, arm 0.5).
- **Poses** (tanabeActs.js, run after `lifeStep`, all additive with the fidget envelope):
  - `watch`: the R hand goes to the breast pocket, holds the watch up in front of his chest (dial turned to his face),
    head down a touch, eyes on it; a small satisfied nod and squint ("right on time"), then puts it back.
  - `post`: the satchel hangs at his left hip, which is the **R bone's side**. The R hand dips into the bag, holds the
    bundle in front of his middle; the L hand thumbs through three letters and both tap it square; back in the bag.
    His arms angle out at rest, so a bigger z only lifts them: the hands meet through the upper-arm twist
    (`upL.rotation.y += 0.8`), found by comparing five variants.
  - `bow`: R hand up to the cap's visor, a small bow (root 0.1, chest 0.2, head 0.08) while the hand is up, hips sit back;
    happy squint and a little blush.
- **Props** (ChibiTanabe.jsx): a gold pocket watch and a bundle of three envelopes with a red stamp, vertex-coloured cel
  meshes on the `foR` hand group, scaled in and out by `L.watch` / `L.post` through `st.hk`.
- **Greeting in the game** (App.jsx Walker): he joins Hoshino, Hana and Daikichi in the greet-near-the-player roll
  (65%, 30 s cooldown), held 3.4 s. Passing villagers get a bow instead of a wave. A greeting waits up to 1.5 s for
  him to stop (`L.bowWant`), and his round's clock (or his break walk) is held while he bows, so he doesn't glide through
  it. No bow while seated.
- **Square break** (App.jsx Walker, path mode): every 220–360 s (first after ~140 s), mornings and days, not in rain,
  and only when his round passes within 3.6 units of the square's second bench (`SLOTS.bench2`; `bench2Seat`,
  `BENCH2_FRONT` in npc/spots.js). He leaves the round (its clock waits), routes there with `routeVillager`, sits 22–30 s
  facing out from the bench, then routes back to where he left the round and carries on. A chat or a bow on the way
  pauses the walk.
- **Debug**: `?tanabeBreak` starts his round just short of the square and sends him on his break at once;
  `?at=bench2&benchD=..&benchA=..` stands her in front of that bench (distance, angle round it).

## Tetsuo, Sachi and Shizuka (motion pass 2)

Review studio: `farmerstudio.html?only=sachi|tetsuo|shizuka&act=<act>&dur=<s>#yaw=<deg>` (or `&walk=1`). Contact sheets
come from `node tools/farmer-clip.mjs <out.png> "<query>" <secs> <frames> [cols]`, which steps the clock one frame at a time.

- **Duplicate hand on Sachi's walk.** The wide hip falloff and the long-skirt rule kept her hand vertices on the hips, so
  when the arm lifted to grip the strap a second "hand" stayed on the skirt. Fixed with `armStrict:true`,
  `armK:[.014,.002]` and a new opt-in body knob, `handStrict:1.4`. Everything inside 1.4 x the hand's ellipsoid now follows
  that forearm only. Both farmers use these settings.
- **Seoi-kago back basket** (`makeBackBasket`). It is a woven lathe with staves and bands, sized from the body: the top is
  at the shoulder (`shY+.012`) and the bottom is just under the hip (`hipY-.022`). That makes it about 0.6 of torso-plus-leg
  height, against the old basket's .056. Rope straps go over the shoulders. When seated (sit, eat or tea guest) the basket
  is set down on the ground beside them.
- **Field checks** (8.5 s loops). Legs are planted with 2D leg forward kinematics (`plant`), so a squat or bend keeps the
  feet on the ground.
  - `inspectBund`: squat, press the crest twice, pinch and rub the soil, smooth it, rise with a hand on the knee, look along
    the bund and nod.
  - `checkWater`: squat, dip and swish the fingers, flick them dry, read the gauge, wipe the hand.
  - `inspectRice`: bend, cup and lift a panicle, rub it, nod, then arch the back with a hand behind it.
- **Harvest** (7 s): grab, two kama pulls, then toss the sheaf over the left shoulder into the basket.
- **Hoe** (2.6 s cycle): a real kuwa (blade at about 73 degrees to the handle). Ready, raise over the right shoulder,
  strike in front, pull back. The left hand is on the butt of the handle through `reachHand`. Chest yaw is about -.2, so
  the blade lands centred; -.12 landed it to his right and -.28 to his left.
- **Where they work** (`src/world/paddyChores.js`).
  - Hoeing and rice checks happen in the lanes between rows, inside the water. They walk in from the lane end on the bank.
  - Bund checks are on the crest, water checks at the gauges and spill gates, and harvest in a lane facing a row.
  - Each farmer has 8 to 9 stops a day across all four paddies.
  - `bankLift` puts their feet at bed level when wading and on the crest when on the bund.
- **Shizuka.**
  - `teaWelcome`: the free right hand now rises beside her face, palm out, and waves from the wrist. Before, it was the
    fan hand held at her cheek, which read as scratching. Then she bows with both hands together in front.
  - `teaPour`: the pot is held in her body's frame, spout forward, and tips .95 rad spout-down with a thin tea stream.
    Before, it twisted about the wrist and the pour did not read.
  - `teaIdle`: every 11 s she lifts the fan to her collar with wrist flicks.
  - `teaLaugh` and the walk are unchanged; both read well.

### The rice year in a farm day (Tetsuo and Sachi, motion pass 3)

KT asked for a proper paddy rice life: growing, cultivating and harvesting, ending with Sachi pushing the harvest to the
village square.

**Rice cycle** (`src/world/riceCycle.js`, pure, tested in `tests/unit/rice-cycle.test.mjs`). The farm day starts at 04:00
(`farmClock`). The four paddies are staggered on a 4-day cycle (`OFFSET=[3,1,0,2]`), so on every day one paddy is at
each stage: **plant** (hoe and flood, then seedlings go in), **grow**, **ripe** (gold, ears bowing, drained), and
**harvest** (cut, hung, threshed, baled). Each paddy has 10 segments (5 rows × 2 halves). Crop state is the greater of
the farmers' live work (`noteWork`, `noteThresh`, `noteBale`) and a clock schedule (`SCHEDULE`), so the field still
looks right when the farmers are off screen or culled.

**What you see** (`src/world/RiceCrop.jsx`, instanced; `src/world/farmYard.js`). The crop goes stubble → bare →
seedlings → tall green → gold with ears → stubble. The yard sits on the paddy side of the hut: a nursery bed (it
empties as seedlings are pulled), a crossed-pole hazakake rack that fills with sheaves, a senba-koki thresher with a
straw mat and a grain heap, a stack of tawara bales, and a hand cart (`src/world/FarmCart.js`) parked out front.

**Plans** (`src/npc/farmDays.js`, built per farmer so each keeps their own rest seat):

- Tetsuo, morning: flood the plant paddy, hoe 10 segments, cut half the harvest paddy, hang sheaves, bund, survey.
- Tetsuo, day: thresh (6 stops), drain the ripe paddy, weed, bund, inspect, scarecrow, rest.
- Sachi, morning: pull seedlings at the nursery, cut the other half of the harvest paddy, hang sheaves, water, bund.
- Sachi, day: transplant 10 segments, weed, inspect, bund, rest.
- Sachi, evening (the cart run): lift 4 bales from the stack and load the cart, push it to the square, park inside the
  gate, carry each bale to a stall (Daikichi twice, Kiko, Fuku) with a bow, push the empty cart home, rest.

**New acts** (`src/characters/villagers/ChibiFarmers.jsx`, hands placed by IK through `st.farmIK`): `plant` (5.6 s taue stoop),
`pullSeedlings`, `weed`, `hangSheaves`, `thresh` (sheaf drawn through the comb), `liftBale`, `loadCart`,
`deliverRice` (offer, bow, wave), and `pushCart`, `takeCart` and `parkCart`. Props: a seedling bundle in the left hand,
a sheaf, and a held bale. The cart rig (`src/world/CartRig.jsx`) holds the cart at arm's reach while she pushes (wheels
roll; `st.cartGrips` puts her hands on the bar), leaves it in the world when she parks, and hands it back to the yard
when she gets home.

**Cart and baskets (KT: hands on the handle, pivot the cart, baskets only for the harvest).** Sachi's cart is now the
village hand trolley (`src/world/trolley.js`, shared with the player's delivery trolley at the gate, `GateDelivery.jsx`)
with four bales on its deck instead of the crate. It pivots about its axle: parked it tips back onto its legs with the
push sticks up (`TROLLEY.parked` .48); to push she brings the sticks down to her grip height (`CART_PUSH_HEIGHT` .26,
`tiltForGrip`), and the legs fold off the ground. On slopes the tilt follows the ground, so the sticks stay at her
hands. Parking, she tips it back onto its legs with her hands still on the sticks, then lets go. Measured in the game
over a whole push: hand-to-stick gap under .01 (it was .08 with the old low cart, whose bar sat .19 below her
shoulders). KT then saw her hands sunk into the sticks: the IK aimed the hand's centre at the stick's axis, inside the
.019 capsule. Her grip targets now sit `CART_GRIP_ON_TOP` .031 above the axis in the stick's frame (the hand rests on
top, fingers over), and the sticks come down to .24 instead of .26 so her arms keep the same bend. Two bugs found on the way: the grips were swapped left/right (her arms crossed), and the passing-greeting
wave took her hands off the sticks (no wave now while pushing the cart or carrying a bale).
The back baskets are worn only for the cut and the hanging: `takeBasket` at the hut's paddy-side wall before the first
cut, `dropBasket` after the sheaves are hung (farmDays `withBasket`; App sets `st.basket`). The rest of the day they
stand against the wall (RiceCrop). The studio leaves the basket on (`st.basket` unset).

**Debug query options:** `?npcSpeed=N` (villagers walk and work N× faster; headless swiftshader crawls),
`?view=zone&z=watch&npc=farm%20wife&wa=&wd=&wh=` (camera follows a villager), `?view=zone&z=farmyard`, and
`?at=yard`. Useful clock phases: `phase=4.82` (morning), `phase=0.12` (midday), `phase=1.43` (evening cart run).

**Checked:** studio clips of every new act; in game the crop stages, the yard, midday planting and threshing, and the
whole evening run (4 bales loaded, pushed to the square, parked, unloaded and handed over at the stalls).

### The tea house stools and a cup of tea (KT: sit on either stool from close by, talk to Shizuka when facing her, villagers find a free stool, F to drink tea)

- **Sitting.**
  - Each stool offers "Sit" when she is within 0.42 of it and facing it (cos ≥ 0.3). When she faces Shizuka more than the stool, E is "Talk" instead (`World.jsx`, `seatPriority`).
  - A stool a villager is sitting on is not offered. A stool a villager is only walking to can still be taken (`teaSeats.js playerMaySit`).
  - World matches the player's stool by position, not by object identity.
- **Guests.**
  - A villager on a tea break (`teaSeat` stop in `npc/spots.js`) asks `guestStool` for a stool each frame. They take the right one by default, switch to the other if she sat there first, and wait standing by the table (`teaWait`) if both are taken.
  - Once seated, a guest keeps the stool. Checked in game: she took the scholar's stool and he walked round to the free one and sat down.
- **Tea on F.**
  - While seated, F ("Drink tea") puts in an order (`TEA.order`). Shizuka drops any greeting and pours toward her stool (`teaHost.js`: the order cuts in).
  - Only a pour started *after* the order counts (`host.pours`), so one already under way for a guest does not finish it early.
  - When she has poured, `TEA.sip` starts. `st.teaSip` (seconds) drives `acts.js teaSip`, and `teaCup.js` puts a yunomi in her right hand between 0.55 and 3.95 s.
  - The order and sip clocks run on game `dt`, not the wall clock. The first version used `performance.now()`, and slow (headless) frames timed the order out before she could pour.
- **The drink (4.6 s).**
  - She reaches to the table, holds the cup in both hands at the chest, takes two sips at the lips with her head bowed and `calm` eyes, gives a contented breath, and sets it down.
  - Getting the hands to the mouth needed the upper arms turned in (`up.y`: R -0.6·hold -0.9·sip, L +0.8·hold). Pitch and swing alone leave the cup beside the cheek. The values were fitted head-local, with the cup about 0.07 in front of the face: `SIP_R [-1.9,-0.8,-1.2]`, `SIP_L [-1.5,-0.6,-1.6]`, `HOLD_R/L [-1.1/-1.0,-0.5,-1.4]`.
  - Studio: `?view=charstudio&act=sit&dur=9&teasip=2.0` (or `&teasip` alone loops it).
- **Checks.** Unit tests: 606/607 pass. The one failure is the existing ground-geo build-time test, which also fails without these changes. `npm run build` passes.

### Yui at the rice farm

Yui stands at 82% of Sachi's sole-to-kerchief height. Open
`farmerstudio.html?only=family&ty=.315&zoom=1.16&still=1&face=happy#yaw=0&pitch=0`
for the three game models at their world scales.

Sachi offers the seedling at the nursery and Tetsuo takes the straw tie during a repair. Both walkers
must reach their marks before the handoff clock starts. The child has her own seat beside her parents
and swings her shoes. The guest seat stays available. Her bank idle follows a ripple in the paddy.
On selected market days she accompanies Sachi, pauses for the shopkeepers, and shares brief hops,
waves or a twirl with Momo, Natsu or Hana when they meet.

## Individual walking styles · direction approved for the next motion pass

Share the gait solver and contact rules. Author the timing and expression for each character through a motion profile, independent of body type. Use measured travel after collisions to drive the step phase. Coordinate preferred travel speed with the routine system. At a fixed speed, changing cadence requires compensating step length. Keep the planted foot still and let a blocked character settle into idle.

| Villager | Timing and foot placement | Weight, hands and clothing |
|---|---|---|
| Granny Ume | Slow, gentle, short steps. Give her time to settle with both feet on the ground. | Keep the head steady. Plant the cane before transferring weight and lift it before advancing. Avoid exaggerated stooping. |
| Jiro | Deliberate, heavier footfalls with a broader base. | Show weight through a soft knee bend on landing and a slower recovery. Let shoulders follow the hips. Keep his fishing hand steady. |
| Shizuka | Graceful, close steps with a smooth transfer and little vertical movement. | Stay upright. Let the sleeves trail a little and settle softly. Keep the fan poised. |
| Ren | Even, composed strides with a narrow stance. | Relax the shoulders. Reduce arm swing when his hands are full. |
| Mina | Light, purposeful steps and tidy stops. | Use a modest arm swing with delayed hair and skirt settling. |
| Sota | Quick, shorter strides and a playful push off. | Allow a little more lift and free arm movement while keeping hold of the net, jar or ball. |

Review two full cycles, acceleration, stopping, a corner and an obstructed path with and without props. Compare at natural travel speeds and again at a matched speed. Check footwear, skirt coverage and swept prop clearance. The Phase 1 stills use one common phase to inspect geometry. They do not implement these walking styles.

## Stage 5 · Walk review

In the body studio select Previous walk, Walk A or Walk B. Use the default approved grip and switch to Rest to see free arm motion. Shizuka's fan belongs to her outfit and stays visible. Select Match speed to use 0.14 world units per second. The walk comparison keeps the approved B outlines with distance adjustment. KT approved A for Ren and B for the other five. Use the Approved walks selector to replay this mix.

The previous row animates the prior rig with its configured walk rate. A and B share an ankle solver, with A halfway from a neutral gait to the individual settings. The neutral gait has 2.15 steps per second. The following timings apply to B at natural speed.

| Name | Steps per second | Step length as fraction of leg | Stance fraction per foot |
|---|---:|---:|---:|
| Ren | 2.05 | .66 | .54 |
| Mina | 2.38 | .62 | .53 |
| Sota | 2.95 | .56 | .51 |
| Jiro | 1.83 | .65 | .59 |
| Shizuka | 1.95 | .49 | .56 |
| Ume | 1.48 | .41 | .64 |

Create a walk once with the rig specification, a profile and the effective forward scale. Supply cumulative travel after collision resolution and a separate movement blend. One full cycle covers two steps. Support retreats at the same rate as forward travel. The return arc matches that velocity at both ends. Use the final arm solve after posing the torso. Ume's primary cane uses a separate support interval, with a pivot at the handle and compensation for root height.

Run `node tools/walk-study.mjs /tmp/walks http://localhost:5199` with Vite running. The six-second sequences contain 96 frames each. The matched comparison turns from side to back, stops travel at four seconds and resumes at 4.75 seconds. The studio simulates the distance and heading in place. Check actual turns, foot locking across stops, slope contact, sleeve and skirt deformation, prop clearance and navigation speed in the village before migration. A blocked step currently settles both feet toward neutral. The anchor tests cover steady straight travel on a level floor.

## Stage 6 · Travel and activity integration

The village pilot takes travel after blocking and navigation. Its gait clock ignores placement jumps of 0.1 units or more within a simulation slice. Movement weight eases to rest independently of the phase. The path clock uses local curve length to preserve preferred speed through bends. Mina uses the same preferred speed for the peak of her harbour pacing arc. Her pace eases toward zero at the ends of the arc. Schedules and time-of-day multipliers remain in the routine system.

Apply hand contact after the walking pose. During a stationary activity, allow the existing action pose to run before solving occupied hands. The tea host keeps her existing hand and sleeve logic for tea actions. The angler's rod pitches toward the lake with the fishing action. During Ume's stationary stretch keep her root level so the cane stays down. On the path loop, account for the sand above terrain. Raised bridge planks replace this height. Jiro stands on the flat plane of the dock, oriented to its normal, 0.855 units along its centreline.

These are level-ground foot targets with a correction to the support surface. They do not place each sole on a separate triangle on uneven slopes. A full-body seat, pickup and handoff library remain separate from this walking preview.

## Shared villager animation

See the [six-villager comparison](travel-study.md) for the B direction with selected terrain contact from C. KT approved the six idle accents for occasional in-game use. Phase 5 greetings and fitted seating are approved in the studio. Ume always keeps her closed smiling eyes. Phase 6 digging, planting and tea pouring are approved and active. Both Phase 7 family exchanges are approved at full strength. Phase 7B covers terrain contact. Phase 8 previews secondary motion and physical reactions.

See [Villager animation in eight phases](villager-animation.md) for the current motion profiles, live integration and review checklist.
