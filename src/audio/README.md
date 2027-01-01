# Tiny Planet audio runtime

See the [cross-platform audio contract](../../docs/living-soundscape.md) for routing, preferences and listening checks. The first eligible gesture unlocks the graph. Short recordings share session banks. Music streams on demand.

## Field recordings

[engine.js](engine.js) mixes air, leaves, grass, river, falls, dock, rain, roof and rolling wheels on Ambience. Roof rain bypasses the exterior filter. [Bees](bees.js) and [local cricket colonies](habitats.js) use Animals. Each [field loop](fieldLoop.js) starts at a random point between 120 ms seam handles. Keep those handles when re-editing [field](field/) files. Fade and release the loop when inaudible and abort stale requests.

[Close ambience](localAmbience.js) separately selects the stove, lakeshore or sea. [Ruin responses](ruins.js) use Sounds. [Music districts](music/districts.js) select the score independently of these sources.

## Mount (done in `src/game/UI.jsx`)
```js
import { armAudio } from '../audio/arm.js'; armAudio({ chip: false })
```
`armAudio(opts)` creates and resumes the AudioContext inside the first gesture (iOS needs this), then `import()`s `./ambient.js` and calls `startAudio({ ...opts, ctx, slots })`. Prime the two reusable media elements with a single silent sample during the gesture. Keep them through changes of district and silent rests. Release the song URLs on close and the players on disposal.

## API
```js
const A = startAudio({ getListener?, getZones?, chip?, music?: true, musicDelay?: 3000 })
A.setVolume(0..1); A.setMusic(0..1); A.setSfx(0..1); A.mute(bool); A.sfx(name, opts?); A.dispose(); A.settings // {volume, music, sfx, muted}
getAudioSettings(); onAudioSettings(fn)          // persisted in localStorage 'tp-audio'
window.__tpAudio = { ctx, sfx /* bus */, play(kind) /* act.js kinds */, fx(name, { delay, at, vol, rate, pan, source, range }) }
```
The master applies Volume × 0.9 and mute before the limiter. Music uses Music × 1.4 and effects use Sounds × 1.8. See [layers.js](layers.js) for the independent device controls.

Browser playback streams long recordings through the music bus. See [B5–B7](../../docs/living-soundscape.md#b5b7-runtime-behaviour) for ownership, source positions, cache limits, priorities and stream retries.

## Music (`music/`)
Recordings only. `player.js` asks the director for a song, crossfades between two decks and rests between songs. When a song cannot start, the place stays quiet and is asked again later. The first score, made in code, was removed on 29 December 2026: it played whenever a recording failed to start.

## SFX (`sfx.js` + `hooks.js`)

[objects.js](objects.js) maps each physical action to a recording, level and optional rate. [ambient.js](ambient.js) looks up the slice in object, contact, activity, then fauna or village banks. Keep the 100 ms guards between the 19 slices of `field/objects.mp3` and update [objectIndex.js](objectIndex.js) after edits. The bell is a pitched-down forge knock from `contacts.mp3`.

Physical actions and interface or reward accents share a 12-voice limit. The session borrows slices from the recorded banks including detail.mp3 (about 5 MiB at 48 kHz). There is no procedural effect cache. Keep 100 ms between clips and maintain detailIndex.js when editing. A missed contact stays quiet. The old action blip is gone. Speech, footsteps, pets, birds and embers no longer have synthetic substitutes.

| event | sound | hook |
|---|---|---|
| `startAct` / `blip(kind)` | e.g. pick, craft, water, place, feed, cook, bath, tea, read → page, reel → splash | [act.js](../act.js) forwards the requested sound to `__tpAudio.play` |
| doors and gate | opening and closing at the cottage and gate, heavy hall latch at the museum, silent scene changes | [doors.js](../home/doors.js) shares cottage state with Pip and delays opening until hand contact |
| petting | Pip's soft recorded woof after a dog interaction. Each cat owns her reply. | `act('pet')` and [kinako.js](kinako.js) or `Cat.jsx` |
| Pip's barks | recorded `woof` / `bark` (`pip.js`), called by `Dog.jsx` as `__tpAudio.pip(kind)` on the frame his mouth opens; level from his distance to her (`pipNear`) | direct call |
| Pip's panting | the recorded loop (`pip.js`), level = `DOG.breath` × `pipNear` | 10 Hz, `hooks.js tick` |
| Mochi's meows | recorded `meow` / `mew` (`mochi.js`), called by `Cat.jsx` as `__tpAudio.mochi(kind)` with her mouth opening in time: a mew when petted or coming to say hello, a meow when her bowl is filled, a chattering mew at a bird on the sill, now and then a squeak in a yawn; level from her distance to her in the room (`mochiNear`) | direct call |
| Mochi's purr | the recorded loop (`mochi.js`), level = `CAT.purr` (petted, weaving round her ankles, kneading) × `mochiNear` | 10 Hz, `hooks.js tick` |
| [fishing](../../docs/fishing.md#sound) | recorded plunge, breach and slap, recorded droplets, reel and line | `waterView.js` calls `hit` for each visible contact and `Handline.jsx` calls `drive` every frame |
| dialogue | Recorded reactions on Villagers. Skip a cue if it takes over 350 ms to load. | [dialogueVoice.js](dialogueVoice.js) handles opening, page changes, gifts and completion |
| village moments | 73 cues using shared recordings. Animal clips use Animals and other cues use Villagers. | [hobbyClips.js](hobbyClips.js) follows the pose clock |
| panel open / close | `page` (journal), `ui_open`, `ui_close` | diffs `G.ui.panel` |
| item into the bag / coins | `bag` (throttled), `coin` / `coin_spend` | physical stow for the bag, balance changes for coins |
| tutorial step | silent | tracks `G.s.tutorial.done`, silently during fades. Doorway repositioning never counts as walking. |
| photo mode / shutter / saved | `photo_open`, `ui_close`; `shutter` only | `SC.PH.on`; wraps `SC.shutter` |
| donate | display or paper after success, once per batch | Exhibitions.jsx and liveC.js |
| dig | `dig`, then `relic` (only when something was found) | wraps `SC.digAt` |
| board / alight | `bell` / `alight` (the departure whistle stays in the engine's train bus) | diffs `__scRide.riding` |
| gift / errand delivered | `gift` (or `slip` for a disliked gift), `quest` | wraps `SB.giveGift`, `SB.deliverErrand` |
| footsteps | grass, packed dirt, wood, stone, bridge, sand and gravel with outdoor wet overlay | hooks.js schedules planted feet, ground.js resolves surfaces, steps.js rotates recorded takes |

## Checks

Run `node --test tests/unit/{audio-d,audio-habitats,audio-rail,door-contacts,fishing-sound,foley,music-crossfade}.test.mjs`. Follow the [listening checks](../../docs/living-soundscape.md#four-listening-checks) with Music off. Confirm that muting or hiding stops the field loops and pauses the song.

## Household contacts

[Hand contacts](../home/contacts.js) follow the reach, cup or seat animation. Ignore stale timers, indoor cuts and interrupted actions. The gate and cottage door still follow their visible movement. Both wells share the bucket travel clock and the player refill owns the pour. Run the audio-household, well-bucket and door-contacts tests.

## Her footsteps (`steps.js`, `steps/footsteps.mp3`)
The carved Keeper trail and court use stone. The main, woodland and mill trails use packed earth. Six earth takes combine a softened pavement heel with dry grass grit at decode, using about 0.24 MiB at 48 kHz. Each footfall uses one source plus the existing optional wet overlay.
KT's three recordings (grass, pavement, house floor) are continuous walks at someone else's pace (grass ~0.33 s a step, pavement ~0.5 s heel + toe, house floor ~0.55 s in boots), so they are never looped under her. `tools/footsteps.py` cleans each surface (grass: wind rumble and hiss removed; house floor: some boom removed), cuts six isolated single steps per surface and lays them out one per 0.5 s slot in a 57 KB mono sprite. At start-up `steps.js` decodes it and cuts each slice from its first sample, so mp3 encoder padding can't shift the hit. Each footfall plays one slice: no repeats in a row, ±3% pitch, a small level spread, and the left and right feet a hair apart in pitch and pan. Each surface is pitched up a little (wood ×1.14, pavement ×1.1) so it sounds like a small girl in soft shoes, not an adult in boots, and it lands harder as she speeds up. Rebuild: `python3 tools/footsteps.py GRASS.mp3 PAVEMENT.mp3 FLOOR.mp3`.

## Pip's voice (`pip.js`, `pip/pip.mp3`)
KT's three recordings (a gentle three-woof take and two 'happy dog panting' takes with bright barks between the breaths) are cut by `tools/pipsounds.py` into one 71 KB mono sprite: three woofs, seven barks (one per 0.5 s slot, onset found at load as for the footsteps) and a 3.6 s panting loop with a 60 ms equal-power seam. The panting is ~35 dB below the barks in the recordings, so it is normalised on its own and `PIP_SPRITE.pant.vol` sets its level. The loop starts silent once decoded and `hooks.js` turns it up from `DOG.breath` (1 after a run, 0.55 at a gallop, 0.35 being fussed, 0 with his mouth shut). Rebuild: `python3 tools/pipsounds.py WOOF.mp3 PANT_3.mp3 PANT_4.mp3`.

## Mochi's voice (`mochi.js`, `mochi/mochi.mp3`)
KT's four cat recordings (two single meows, a 'playful cat meowing' take with one bright meow and a run of soft mews and trills, and five seconds of purring) are cut by `tools/mochisounds.py` into one 76 KB mono sprite: three meows (one per 1.1 s slot), six soft mews (one per 0.6 s slot; onset found at load as for Pip) and a 2.5 s purr loop with a 120 ms equal-power seam. The mews are ~12 dB below the meows in the recording, so each group is normalised on its own and `MOCHI_SPRITE` sets their levels. The purr loop starts silent once decoded and `hooks.js` turns it up from `CAT.purr`. She lives indoors, so she is silent while you're outside. Rebuild: `python3 tools/mochisounds.py MEOW_1.mp3 MEOW_2.mp3 PLAYFUL.mp3 PURR.mp3`.

### Windmill axle

[MeadowField.jsx](../world/MeadowField.jsx) plays one soft `mill_axle` recording on Sounds per half-turn, following actual speed and distance. The separate grass recording tapers around the yard. Suzu’s listening pose leaves the mill in charge of the sound.

## Collections · Milestone K

The unlocked graph loads `activities.mp3` once. This mono bank contains 13 original nonmusical effects cut and leveled from two generated effects recordings. Allow about 1.9 MiB for decoded samples at 48 kHz in addition to earlier estimates. Keep the slice lengths in `activities.js` synchronized with the file and retain 100 ms between slices.

The effects bus limits this bank to four simultaneous voices. Muting or hiding the page stops playback. Disposal aborts pending loading and releases the buffer. A missed or unavailable cue never queues a late replay. The action layer emits captions independently, so they remain usable with audio off.

[Activity mappings](../collections/activity.js) follow the specific item material, then its work station. The kitchen uses a tray for the oven and a soft press for rice. Shared alternate slices use the original 13-contact bank as an offline fallback. A satchel contact requires an actual stow. Batch rewards coalesce within 400 ms. Keep captions independent of the mix.

### Travel

The railway clock drives [railAudio.js](railAudio.js). Rolling wheels, brake, whistle, chuffs, bell and doors share a distance filter and pan from the nearest carriage. The wheel recording stops at the platform. voyage.js reads the rowboat and skiff from the player at the audio tick. lakeRide.js owns voluntary landing contact. harbourGulls.js and Lakeside.jsx trigger the two close encounters. The sliding carriage latch uses `rail_open` and `rail_close`. The cabin softens treble and each car crossing the trestle contributes a little more rolling weight.

[Travel detail](travelDetail.js) reuses short recordings on Sounds with a single active playback slot. Read bicycle distance, trolley spin, oar angle and the skiff’s helm clock from their owners. Stop on interrupted travel and skip missed contacts. The skiff lowers the wake tone, its canopy flutters on a hard turn and the oars drip on recovery. Moored ropes and fender knocks track crests at tied hulls. The three skipping-stone contacts follow each visible ring without using wildlife cooldowns. Check `node --test tests/unit/audio-{j,rail,travel}.test.mjs`.

### Device output

The five level controls, mono downmix and Gentle mix are managed in layers.js. The master folds stereo to one speaker channel before the limiter. The trim compensates for automatic compressor gain. The ambient tick scales incidental voices separately from the foreground speaker. See the Milestone K section of the [soundscape guide](../../docs/living-soundscape.md) for defaults and release conditions.

### Shelter and direction

The 10 Hz listener uses the square and harbour counters, station shelters and carriage state to blend open rain into patter. The shrine court eases the exposed wind. Keep cottage and museum roof levels independent. The pier, coast and lake follow camera right. Keep the audible shore during a competing decode, but cancel it on boarding, going indoors, orbit or mute. Interruptions never restore an old request. Lower incidental contacts under cover and during dialogue and fishing.
