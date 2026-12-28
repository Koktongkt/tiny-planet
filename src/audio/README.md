# src/audio: ambience, the score and activity SFX (Stage B + audio-d)

See the [cross-platform audio contract](../../docs/living-soundscape.md) for routing, preferences and listening checks.

The UI arms audio lazily. Area recordings load on demand.

| chunk | gz | loads |
|---|---|---|
| `arm.js` and `music/slots.js` | part of UI | first eligible pointer, touch or key event |
| `ambient` (runtime, engine, zones, sfx, hooks, dsp) | ~12.4 KB | on the first gesture |
| `player` (score, instruments, player) | ~7.4 KB | 3 s later (only if Music > 0) |
| `bees` (in `ambient`) | ~0.6 KB | the bee farm's hum: six soft wing tones, live only within earshot (`zones.js` `bees`, `beefarm/rhythm.js`) |
| `chip` | ~1.5 KB | only with `chip: true` (the SettingsPanel replaces it in the game) |

The [adaptive score](../../docs/living-soundscape.md) streams 20 instrumental tracks on demand. The director selects music from player location, activity, weather and world time. A finished stream releases its media element during musical rests. The procedural score provides fallback music. Ambience and effects have separate controls.

The [district resolver](music/districts.js) covers the expanded world. The [ruin bank](ruins.js) plays on the effects bus and never calls the director. [Close ambience](localAmbience.js) owns one active recording for the stove, lakeshore or sea. [Kinako](kinako.js) uses Mochi’s decoded slices on her own animal voice. See the [selection and trigger checks](../../docs/living-soundscape.md).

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
Gains: `master` (Volume, mute) → `amb` / `music` (Music × 1.4) / `sfx` (Sounds × 1.8) → soft limiter. Settings: `live.js applySettings` now also persists and applies `sfx` (save schema default `sfx: 0.8`, so the SettingsPanel shows its "Sounds" slider).

Browser playback streams long recordings through the music bus. See [B5–B7](../../docs/living-soundscape.md#b5b7-runtime-behaviour) for ownership, source positions, cache limits, priorities and fallback behaviour.

## The score (`music/`)
- `score.js`: four original pieces as chord symbols + melody text, and `arrange(id, scene, cycle, section)`, which picks the parts per 8-bar section.
  - **outdoor**: 'Little Planet Waltz', 3/4 at 138 bpm in F, 32 bars (~42 s). The lead rotates each pass: piano, then flute (ocarina in summer, clarinet in autumn, celesta in winter) with celesta answers, then accordion doubled by piano. Under it: an oom-pah-pah of pizzicato bass with accordion / pizz / piano stabs, a pad, shaker (sleigh bells in winter), guitar arpeggios and celesta sparkles in the second half. Uses a borrowed iv (Bbm) and a D-minor middle.
    - Season shifts the key and tempo (summer G, autumn D, winter Eb).
    - Evening is slower, with guitar stabs and a triangle. Night is a music box with harp-like guitar.
    - Rain switches to soft solo piano with strings; the music bus also darkens (lowpass) and ducks about 3 dB.
  - **house**: 'Lamplight', 4/4 at 72 bpm in C. Music box (or piano on alternate passes), nylon guitar arpeggios, warm strings, lydian #11 and a borrowed Fm6.
  - **museum**: 'Professor Hoshino's Cabinet', 4/4 at 96 bpm in A minor. Celesta or clarinet lead, harpsichord Alberti, walking pizzicato, woodblock ticks, a Neapolitan Bb and Fmaj7#11 for the wonder.
  - **train**: 'Rails Through the Meadow', 4/4 at 132 bpm in G. Ocarina or flute, offbeat guitar strums, a shaker chug, an accordion pad. It plays on top of the train bus.
- Feel: swing on the eighths, a Viennese lilt on waltz beat 2, ritardando at the 4- and 8-bar phrase ends, ±6 ms humanising, accents on downbeats and long notes.
- `inst.js`: sampled voices (piano, celesta, pizz, harpsichord, guitar, plus percussion) are rendered once in JS at 24 kHz, one root every 6 semitones, and re-pitched with `playbackRate`. Live voices (flute, ocarina, clarinet, accordion, strings) are PeriodicWave oscillators with vibrato, breath chiff and a detuned twin.
- `player.js`: one **deck** per piece. A change of place fades out over 1.4 s and in over 1.6 s; two decks play only during the fade. Each 10 Hz tick schedules whole bars ahead on the audio clock. One shared convolver room: 2.4 s, or 1.5 s on touch.

### Where she is (`zones.js defaultListener` → `ambient.js sceneFor`)
`loc` comes from state the game already has:
- `'house'` when `window.__home.inside` is true (Room.jsx `HOME.inside`).
- `'museum'` when `window.__museum.inside` is true (systems/museumC.js `MU.inside`).
- `'train'` when `window.__scRide.riding` is true (liveC `RIDE`).
- `'outdoor'` otherwise.

The other scene fields:
- The house removes outdoor rain hiss and keeps live roof patter at 32% of the museum input. The museum retains muffled rain and roof patter. Weather still drives the score and window visuals.
- `period` comes from `T.night`: day below 0.15, evening up to 0.6, night above.
- `season` comes from `T.season`; `rain` from the zones (`T.rain` / `T.kind`).

## SFX (`sfx.js` + `hooks.js`)
- 56 recipes. Each is rendered into a cached mono AudioBuffer (24 kHz, ≤ 3 s) when it's first used, and all of them are pre-warmed in ≤ 4 ms idle slices after start.
- Playback is one buffer source plus one gain, with at most 12 at once (the oldest lowest-priority eligible effect is replaced first).
- Recorded footsteps rotate takes. Procedural fallback steps and talk chirps use seeded variants.

Trigger locations include the audio hooks and the activity components.

| event | sound | hook |
|---|---|---|
| any `startAct` / `blip(kind)` | pick, spark, craft, water, door, place, feed (kibble), cook, bath, tea, read → page, sleep (music box), cast (whoosh + line), reel → splash | `act.js blip` asks `__tpAudio.play(kind)` first; the old blip is the fallback |
| petting | Pip's recorded `woof` (when `Dog.jsx` sets `__lastAct.kind = 'dog'`; synthesized `bark` until the sprite loads) or `meow` (Kinako; Mochi voices her own reply, below) | `act('pet')` |
| Pip's barks | recorded `woof` / `bark` (`pip.js`), called by `Dog.jsx` as `__tpAudio.pip(kind)` on the frame his mouth opens; level from his distance to her (`pipNear`) | direct call |
| Pip's panting | the recorded loop (`pip.js`), level = `DOG.breath` × `pipNear` | 10 Hz, `hooks.js tick` |
| Mochi's meows | recorded `meow` / `mew` (`mochi.js`), called by `Cat.jsx` as `__tpAudio.mochi(kind)` with her mouth opening in time: a mew when petted or coming to say hello, a meow when her bowl is filled, a chattering mew at a bird on the sill, now and then a squeak in a yawn; level from her distance to her in the room (`mochiNear`) | direct call |
| Mochi's purr | the recorded loop (`mochi.js`), level = `CAT.purr` (petted, weaving round her ankles, kneading) × `mochiNear` | 10 Hz, `hooks.js tick` |
| fishing | Handline transitions and reel motion use activity sounds. Quiet mode retains captions, reduces gain and skips reel clicks. | Handline.jsx and fishingCue.js, with legacy bobber feedback in hooks.js |
| dialogue | Wordless character profiles and reactions on the Villagers bus. See [Milestone G](../../docs/living-soundscape.md#milestone-g--villager-voices). | open, page, gift, completion |
| panel open / close | `page` (journal), `ui_open`, `ui_close` | diffs `G.ui.panel` |
| item into the bag / coins | `bag` (throttled), `coin` / `coin_spend` | diffs `G.s.inv` |
| tutorial step | `tut` | diffs `G.s.tutorial.done` |
| photo mode / shutter / saved | `photo_open`, `ui_close`; `shutter` then `photo_saved` when the promise resolves | `SC.PH.on`; wraps `SC.shutter` |
| donate | display or paper after success, once per batch | Exhibitions.jsx and liveC.js |
| dig | `dig`, then `relic` (only when something was found) | wraps `SC.digAt` |
| board / alight | `bell` / `alight` (the departure whistle stays in the engine's train bus) | diffs `__scRide.riding` |
| gift / errand delivered | `gift` (or `slip` for a disliked gift), `quest` | wraps `SB.giveGift`, `SB.deliverErrand` |
| footsteps | grass, wood, stone, bridge, sand and gravel with outdoor wet overlay | hooks.js schedules planted feet, ground.js resolves surfaces, steps.js plays recordings with fallback |

## Cost
- Main thread:
  - Instrument samples take ~100 ms in total, rendered in ≤ 6 ms slices with the current place's instruments first. The first piece waits for its own samples.
  - Tick: ~0.1 ms typical, ≤ 2.5 ms worst.
  - SFX warm-up runs in ≤ 4 ms slices.
- Memory: ~8.6 MB of sample buffers.
- Audio thread, measured offline on the box:
  - Ambience alone: ~7% of real time.
  - With the score: ~13%, of which ~4% is the convolver.
  - On touch devices the shorter room and the lower note cap (48, where the tune and bass are never skipped) reduce this.
- The context suspends when muted or hidden; the score rejoins in time and doesn't catch up.

## Previews / tests
- `node --test tests/unit/audio-d.test.mjs`: the score parses, the accompaniment is chord-true, the voice load, crossfades, SFX renders and the hooks.
- Offline renders through the real graph: `/workspace/tiny-planet-perf/audio-d/render.mjs` (dev server).
- Live probe: `/workspace/tiny-planet-perf/audio-d/probe.mjs`.

## Her footsteps (`steps.js`, `steps/footsteps.mp3`)
KT's three recordings (grass, pavement, house floor) are continuous walks at someone else's pace (grass ~0.33 s a step, pavement ~0.5 s heel + toe, house floor ~0.55 s in boots), so they are never looped under her. `tools/footsteps.py` cleans each surface (grass: wind rumble and hiss removed; house floor: some boom removed), cuts six isolated single steps per surface and lays them out one per 0.5 s slot in a 57 KB mono sprite. At start-up `steps.js` decodes it and cuts each slice from its first sample, so mp3 encoder padding can't shift the hit. Each footfall plays one slice: no repeats in a row, ±3% pitch, a small level spread, and the left and right feet a hair apart in pitch and pan. Each surface is pitched up a little (wood ×1.14, pavement ×1.1) so it sounds like a small girl in soft shoes, not an adult in boots, and it lands harder as she speeds up. Rebuild: `python3 tools/footsteps.py GRASS.mp3 PAVEMENT.mp3 FLOOR.mp3`.

## Pip's voice (`pip.js`, `pip/pip.mp3`)
KT's three recordings (a gentle three-woof take and two 'happy dog panting' takes with bright barks between the breaths) are cut by `tools/pipsounds.py` into one 71 KB mono sprite: three woofs, seven barks (one per 0.5 s slot, onset found at load as for the footsteps) and a 3.6 s panting loop with a 60 ms equal-power seam. The panting is ~35 dB below the barks in the recordings, so it is normalised on its own and `PIP_SPRITE.pant.vol` sets its level. The loop starts silent once decoded and `hooks.js` turns it up from `DOG.breath` (1 after a run, 0.55 at a gallop, 0.35 being fussed, 0 with his mouth shut). Rebuild: `python3 tools/pipsounds.py WOOF.mp3 PANT_3.mp3 PANT_4.mp3`.

## Mochi's voice (`mochi.js`, `mochi/mochi.mp3`)
KT's four cat recordings (two single meows, a 'playful cat meowing' take with one bright meow and a run of soft mews and trills, and five seconds of purring) are cut by `tools/mochisounds.py` into one 76 KB mono sprite: three meows (one per 1.1 s slot), six soft mews (one per 0.6 s slot; onset found at load as for Pip) and a 2.5 s purr loop with a 120 ms equal-power seam. The mews are ~12 dB below the meows in the recording, so each group is normalised on its own and `MOCHI_SPRITE` sets their levels. The purr loop starts silent once decoded and `hooks.js` turns it up from `CAT.purr`. She lives indoors, so she is silent while you're outside. Rebuild: `python3 tools/mochisounds.py MEOW_1.mp3 MEOW_2.mp3 PLAYFUL.mp3 PURR.mp3`.

### Windmill axle

The meadow mill calls the `mill_axle` recipe once per half rotation. The shared Sounds slider and mute control apply. The nearby player hears a filtered wooden rub and a soft knock. Pitch follows wheel speed. Position and indoor checks live with the axle in `src/world/MeadowField.jsx`.

## Collections · Milestone K

The unlocked graph loads `activities.mp3` once. This mono bank contains 13 original nonmusical effects cut and leveled from two generated effects recordings. Allow about 1.9 MiB for decoded samples at 48 kHz in addition to earlier estimates. Keep the slice lengths in `activities.js` synchronized with the file and retain 100 ms between slices.

The effects bus limits this bank to four simultaneous voices. Muting or hiding the page stops playback. Disposal aborts pending loading and releases the buffer. A missed or unavailable cue never queues a late replay. The action layer emits captions independently, so they remain usable with audio off.

### Travel

The railway clock drives engine.js. spatial.js resolves carriage distance and camera pan. voyage.js reads the rowboat and skiff from the player at the audio tick. lakeRide.js owns voluntary landing contact. harbourGulls.js and Lakeside.jsx trigger the two close encounters. See tests/unit/audio-j.test.mjs for the transport contract.

### Device output

The five level controls, mono downmix and Gentle mix are managed in layers.js. The master folds stereo to one speaker channel before the limiter. The trim compensates for automatic compressor gain. The ambient tick scales incidental voices separately from the foreground speaker. See the Milestone K section of the [soundscape guide](../../docs/living-soundscape.md) for defaults and release conditions.
