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

## Ambient audio & music (Stage B, first-party, no third-party sounds)
- Wind, river/stream, lake lapping, night insects, birdsong and river bubbles (`src/audio/engine.js`): synthesised live in the browser with WebAudio (filtered white/brown noise, oscillators, LFOs). No sample files, no downloads.
- The 20 original instrumental MP3s in `src/audio/music/volume-01/` and `volume-02/` were generated with Sound for Tiny Planet. See the [music catalogue](docs/living-soundscape.md) for titles and levels. The older recordings in `tracks/` are inactive. Nothing else plays as music.
- Fishing water, reel and line (`src/audio/fishing.js`): made in code, over the recorded water in the effects bank.
- Activity SFX (`src/audio/sfx.js`): footsteps, foraging, digging, camera, journal, donations, dialogue voices, doors, coins, train bell, jingles, pet meow — all synthesised once in the browser (first-party).
- `src/audio/ruins.mp3` contains five original activation effects and one column reply. `hearth.mp3`, `lapping.mp3` and `shorebreak.mp3` are isolated, crossfaded recordings. These first-party effects were created with Sound for Tiny Planet and edited separately from music. The river and rain use the existing synthesizer.
- The village calico shares Mochi’s original recorded sprite in `src/audio/mochi/mochi.mp3`. Each cat owns her own playback.
- Pip's voice (`src/audio/pip/pip.mp3`, 71 KB): three gentle woofs, seven happy barks and a panting loop cut by `tools/pipsounds.py` from KT's three supplied dog recordings. The synthesised bark in `sfx.js` is the fallback until the sprite has loaded.
- UI blips (`src/act.js`): synthesised WebAudio tones (first-party); a fallback until the audio chunk's SFX are loaded.
