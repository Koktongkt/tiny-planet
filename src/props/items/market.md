# Village market props

Use the prop studio at `/propstudio.html?id=market-fuku-seed-stall&her=0&spin=0`. Swap the ID for any of the pieces below. Add `&dusk=1` to preview the dusk lighting.

| Catalog ID | Asset |
| --- | --- |
| `market-well` | Blue-roofed stone well with a rope bucket, hand crank and optional flower ring |
| `market-general-store` | Open market stall with a low terracotta tile roof, honey-yellow awning, stocked shelves and a lantern |
| `market-fuku-seed-stall` | Sage awning, seed trays, packets, watering can, and sprout sign |
| `market-shizuka-tea-house` | Slate roof, noren, parasol, tea table, and potted blossom tree |
| `market-oharu-fish-stall` | Teal awning, iced fish, dried fish, and carved fish sign |
| `market-red-bakery-stall` | Rolls and baguettes under a red awning, with a chalkboard |
| `market-teal-bakery-stall` | Teal bakery variant |
| `market-soup-cart` | Ochre awning, wheel, soup and bowls, and bunting |
| `market-indigo-kiosk` | Indigo tile roof, noren, and paper lantern |
| `market-lantern-string` | Freestanding posts with pennants, paper lanterns, and dusk bulbs |
| `market-coin-box` | Timber box with a coin slot, brass medallion, and red side box |
| `market-notice-board` | Freestanding A-board with a pinned notice |
| `market-streetlamp` | Iron post with warm glass panels |
| `market-flower-barrel` | Timber planter with mixed flowers |

Import `src/props/items/market.js` to register these IDs. Use `makeProp(id, { lit: true })` for the emissive dusk variants. All pieces use the prop kit's room units, with +Z forward and Y up. The props bake into three meshes in daylight. Emissive variants add one merged mesh. Scene lights can be placed separately where an emissive prop needs to light nearby scenery.

Use `makeProp('market-well', { garden: false })` to place the well without its flower ring and curb. The bucket and crank are static geometry.
