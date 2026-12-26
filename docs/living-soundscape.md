# Tiny Planet living soundscape

This is the shared audio contract for web, installed apps, native ports, editors and future engines. Keep timing, mix controls and source ownership consistent across targets. Map these behaviours to each platform's audio APIs. The web adapter lives in [src/audio](../src/audio/README.md).

## One cause per sound

Ship clean instrumental masters. Never load a combined scene preview as a track, ambience loop or fallback. Store reviews separately from game assets. A music-only audition must contain no voices, animals, weather, incidental movement or actions. A location bed can contain diffuse crowd murmur or foliage, never an identifiable event that can disagree with the simulation. Avoid the same source in both a bed and a close recording.

| Source | Owner and trigger | End condition |
| --- | --- | --- |
| Music | Score director, time, weather and sustained region visits | Fade or finish a phrase, leave quiet gaps |
| Water, wind, crowd | Shoreline, weather or active market, weighted by listener position | Fade past boundary or indoors, release inactive recordings |
| Wildlife | Animal state, distance, species and individual cooldown, animation contact | Cancel queued calls on departure or sleep, fade continuous sounds |
| Villagers | Speaker, dialogue page or actual social reaction | Stop on interruption, avoid simultaneous greetings |
| Movement | Foot contact, surface, wetness and speed | No timer while idle or travelling as a passenger |
| Work, gathering and transport | Owner, tool and animation event, engine speed or wheel contact | Cancel on interrupted action, despawn or dismount |
| Interface | Local action, no world position | One cue per accepted action |

Keep one listener per active player and one mixer per session. For positional events provide a stable source ID, cue ID, local event sequence, simulation time and current position. Suppress repeated contacts for the same event. For loops update the same voice, then fade, stop and release it. Project world direction onto the listener's local tangent plane and camera right axis. Use surface distance on the planet and room coordinates indoors. Keep focus sounds intelligible on mono devices. Lower competing layers during conversations.

Preserve mute, independent volumes, captions and quiet fishing. Stop background playback and handle audio interruptions without creating duplicate graphs. Follow the [memory checklist](memory-framework.md#memory-checklist). Load after activation, share short effects, stream long cues where supported, bound decoded audio and cancel stale loads. Check a round trip for retained buffers, voices and requests. Measure actual targets separately from emulation.

## Four listening checks

1. Village square in sunshine. Walk in and out of market range. Stop walking and stop the cook independently. Check that the stove, footfalls, Pip and the instrumental each respond only to their own owner.
2. Camphor forest in late afternoon. Turn the camera near a bird, let an animal leave and listen while stationary. No scripted chorus or baked footsteps.
3. Lake at sunset. Let the ducks move away, interrupt a cast and stop rowing. The water continues without a repeated quack, splash or paddle.
4. Cottage on a rainy evening. Change rain intensity, extinguish the fire, put away the book and let Mochi leave. No noise from an inactive source.

Solo each layer, test all muted and music off, then repeat on desktop, mobile and installed builds. Check headphones and mono. Verify old preferences, reload, suspend and resume. Record gaps explicitly. These are acceptance scenarios, not claims that every source is already wired.

## Delivery plan

| Milestone | Phases | Deliverable |
| --- | --- | --- |
| A | 1–3 | Audit, listening and performance baseline. Recheck full-length tracks and physical devices at validation |
| B | 4–7 | Mixer and preferences, spatial listener, streaming and cache limits, priorities and transitions |
| C | 8–11 | Review isolated originals from the four auditions, themes, arrangements and loop edits |
| D | 12–15 | Regional dwell, time and weather transitions, musical rests |
| E | 16–20 | Local ambience, weather, interiors and shoreline separation |
| F | 21–25 | Pets and wildlife by species and behaviour |
| G | 26–30 | Individual villager voices and emotion |
| H | 31–34 | Routines, occupations and social interactions |
| I | 35–39 | Movement surfaces, gathering, crafting, cooking, fishing and donations |
| J | 40–43 | Rail, rowing, sailing and special encounters |
| K | 44–47 | Levels, accessibility, controls and mobile tuning |
| L | 48–51 | Whole-world listening, regression, 3D smoke, memory and device checks |

## Current implementation at B4

[Layer routing](../src/audio/layers.js) adds device-local controls under the existing master. Music stays separate. Sounds retains its existing effects gain for gameplay, nearby pets, dialogue, footsteps and interface cues. Animals also adjusts ambient wildlife independently of weather. Ambience controls outdoor beds, market, train bed and roof rain. The new controls are stored in tp-audio-layers-v1, separate from progress. Missing settings default to unity.

Run `node --test tests/unit/audio*.test.mjs tests/unit/stagec-art-weather.test.mjs` and the [mobile mixer test](../tests/smoke/layers.mobile.spec.js). Verify that reducing Animals leaves footsteps and background weather intact. The cottage uses the existing live roof synthesizer at 32% of the museum roof input in rain. No new music files or combined recordings are enabled here.
