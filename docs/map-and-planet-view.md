# Map and planet view

The round map in the corner (M, its button, or Map in the phone menu) and planet view (V, the planet button, or the phone menu).

## The map

| File | What it holds |
| --- | --- |
| [places.js](../src/minimap/places.js) | Every named place and railway halt. Positions are imported from the modules that build the world |
| [icons.js](../src/minimap/icons.js) | Hand-drawn landmarks, the map’s canvas strip and the player arrow |
| [Minimap.jsx](../src/minimap/Minimap.jsx) | The painted ground, the globe projection, names, the player, Pip and Home markers, and the enlarged map |
| [PlanetNames.jsx](../src/minimap/PlanetNames.jsx) | The names, Home and the "you are here" pin over the planet in planet view |

- Never type a latitude or longitude for a place. Import it, so the map follows when the place moves. The old map kept the village and the
  mill where they stood before the planet was rearranged.
- A new area gets one line in `PLACES`. `p` decides which name wins when two would touch: lower first.
- Marks and names are drawn over the globe in screen space. Only ground belongs in the texture, which is stretched near the poles.
- Names appear from 150 px across, so the 96 px phone map shows marks alone. Tapping the map enlarges it with names on every screen; a tap
  anywhere, M or Esc shrinks it.
- When home is round the back, its mark sits on the rim with an arrow pointing the short way round. Nothing is drawn over it.
- The ground is shaded at 440 px at most and only when she moves; marks and names are drawn at full resolution on top.
- The map is a plain 2D canvas in a lazy chunk. It adds nothing to WebGL draw calls or the startup chunk.

### Landmark illustrations

Each place has its own silhouette. Use curved eaves for the cottage, overlapping roofs for the village and the
stone arch with its gold seal for the museum. Give the forms sunlit and shaded faces with a narrow cream edge.
The small map leaves out details like the lanterns and window bars. The folded yellow arrow stays centred.
Only the mark underneath it fades as the player crosses a landmark, so the map keeps every place at its real position.

[Minimap](../src/minimap/Minimap.jsx) owns one 2D strip of the ten drawings while visible. Each mark fits in
an 80 × 80 pixel cell including its margin. Reuse the painted cells when the player moves and release the
strip with the timer on close, resize or unmount. Check the compact map directly over the village in daylight
and at night, then open the enlarged map and check Home, nearby names and the arrow on the rim.

### Optional bookmark guidance

In Focus mode, [pocketArea.js](../src/minimap/pocketArea.js) washes one area behind the existing marks.
A region behind the globe gets a short rim arc. Use the place centre or its existing layout module.
No individual plant positions, new map timer, texture or 3D draws are needed. The small map moves to the
opposite phone corner when the quest or bookmark needs space under the clock.

## Planet view

- `orbitGeometry` ([orbitDetail.js](../src/world/orbitDetail.js)) merges nearby vertices of large meshes. It must skip vertices with a zero
  normal: a triangle shaded with one is NaN, and the bloom blur spreads one NaN pixel across the whole screen. That left desktop planet
  view white until 23 December 2026. `guardBloom` ([renderWorld.js](../src/memory/renderWorld.js)) also drops such pixels before the blur.
- Keeper’s Peak grass keeps all three blades, both colour and ink passes, and the same wind and placement.
  On desktop, [KeeperLookout](../src/KeeperLookout.jsx) uses the shared lighter mesh beyond 48 world units
  from the planet centre in Orbit. It restores the original meshes at 44 units or closer, or as soon as
  the player leaves Orbit. Between those distances it keeps the current detail to avoid flicker.
  Touch always uses the original meshes. Approved after day, night and zoom comparisons on 30 December 2026.
- It opens on her side of the planet: the planet turns while the camera pulls out, and stops if the player drags.
- Names come from `PLACES`. They fade out toward the edge and give way to each other in the same order as on the map.
- Grandma's note folds to its slip while planet view is open. The saved open or folded choice comes back with walking.
- World prompts and the E key are off in planet view. Indoors, V says to step outside.

## Checks

`node --test tests/unit/minimap.test.mjs tests/unit/map-art.test.mjs tests/unit/orbit-detail.test.mjs tests/unit/render-memory.test.mjs`, and
`npm run test:smoke -- --project=desktop hud.spec.js`, which opens the map behind a panel and enlarges it, then checks in a second test that planet view draws the planet, her pin and the names.

For the Keeper’s Peak trail, run `npm run perf:budget -- http://localhost:4173/ --only desktop --view orbit`
against the production preview. Zoom both ways and return to walking. In distant Orbit the 549 tufts use
65,880 triangles across two draws, down from 263,520 at full detail. Check that the trail and shoreline
keep their outlines and that small zoom corrections inside the 44–48 range do not change the mesh.
