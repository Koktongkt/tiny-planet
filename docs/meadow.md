# Windmill Meadow

Phase 1 combines the Windmill Highlands terrain with the wide, tree-free heart of Gentle Pastures. The grass extends to 0.82 radians, with a tapered edge before the railway and both reserved plots. Keep the inner 0.69 radians free of trees. The road, kite, hollows and mill yard have their own clearances.

The ground and the walking surface share the height function in `src/world/meadowRelief.js`. The mill and well sit on a 0.93-unit terrace. When adjusting the rise, check the silhouette from the Whispering Lookout slab and the walk up from the main path. The sails face the sea. The back of the tower faces the lookout.

Use `node --test tests/unit/meadow-relief.test.mjs` to verify the clearances and mill yard.

Phase 2 keeps six flower families in 18 groups. Grass and flowers use the shared wind clock, and the sails respond to the same gust at the hub. Retain the clear road verges, kite stake and hollows. The sightline from Whispering Lookout uses a local grass height adjustment in meadowLayout.js.

Phase 3A retains the original teal wall colour (#4f8a80), the Dutch mill proportions and open lattice. The approved detail includes the stone plinth, teal shutters, framed windows on the lookout side, entry steps and brass fittings.
