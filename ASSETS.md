# Assets & licences

Tiny Planet uses **no third-party 3D models, textures or images**. Every mesh (terrain, houses, people, trees, train, boats, ruins, water) is generated in code with three.js primitives, lathe shapes and shaders.

- Font: Fredoka, bundled locally via `@fontsource/fredoka` (SIL Open Font License 1.1).
- Code libraries: three.js (MIT), React (MIT), @react-three/fiber, drei, postprocessing (MIT).
- No CC0 model packs (Quaternius or Kenney) are included, so no CC0 attribution is needed.

## Gather & Craft assets (first-party)
- `src/assets/traveller-sheet.png/.svg`: our own 2.5D sprite sheet. It is generated in code by `tools/sprites.mjs`.
- Item and UI icons (`src/ui/bag/*.webp`): pictures baked from our own models in `studios/`. The few SVG marks in `src/game/icons.jsx` are written in code. None are taken from any icon set.
- 3D props, sheep, the bench and decor (`src/game/World.jsx`): built from three.js primitives in code.
- The Home sign texture is drawn at runtime on a canvas with the bundled Fredoka font (OFL).
- No third-party art, icons, sounds or fonts were added this round.

- All loader art is inline SVG made in code.

## Audio and music

All runtime sounds are first-party. See the [soundscape guide](docs/living-soundscape.md) for playback and the music catalogue.

- The 20 instrumental MP3s in `src/audio/music/volume-01/` and `volume-02/` were generated with Sound for Tiny Planet. The older recordings in `tracks/` are inactive.
- The 11 mono loops in [field](src/audio/field/) are original Sound effects for air, leaves, grass, river, falls, dock, rain, roof, bees, crickets and rails. Each has 120 ms of repeated audio at both ends to keep MP3 padding outside the loop.
- `field/objects.mp3` contains short original Sound effects edited for Tiny Planet and one bell made by pitching down the game's own forge knock from `contacts.mp3`. [objectIndex.js](src/audio/objectIndex.js) lists all 19 slices with 100 ms guards.
- `ruins.mp3` contains five original activation effects and one column reply. `hearth.mp3`, `lapping.mp3` and `shorebreak.mp3` are isolated, crossfaded recordings. These effects were created with Sound separately from music.
- `chimes.mp3` holds the quest card's three wind chimes. [tools/chimes.py](tools/chimes.py) makes them from plain maths, with no recordings.
- KT supplied the source walks, dog and cat recordings for `steps/footsteps.mp3`, `pip/pip.mp3` and `mochi/mochi.mp3`. See the [editing tools and inputs](src/audio/README.md). The cats share the same recordings with separate playback.
- Movement, work, fishing impacts and wildlife share `contacts.mp3`, `activities.mp3`, `village.mp3` and `fauna.mp3`. The [29 residents](src/audio/reactionIndex.js) have their own recorded reactions.
- Original code still creates interface and reward accents, fishing droplets, reel and line sounds, and 51 [character and prop effects](src/audio/hobbyClips.js). Another 22 animated cues reuse recordings.
