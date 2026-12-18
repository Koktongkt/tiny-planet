# 10C • Harbour handling trial

Run npm run dev and open /sea.html. This isolated review page does not write to your save. It shares the boats, pier, navigation marks, stone gate, swell, houses and terrain sampler. Water and scenery are simplified. Distances in the controller are local chart units. The test boundary covers the bay around the sanctuary.

## Player

The striped skiff is always available independently of the trawler. Board and Cast off move the player through two interaction states. The prototype represents the pilot through the camera. Steering is relative to the bow. Use the same floating glass Stick component and PAD as walking. Drag from the lower-left quadrant or use arrows or WASD. Release to coast. Hold back to slow through neutral into reverse. Tap Chart or press C for an elevated view. E or Space activates the visible interaction.

The inner harbour speed limit is 0.47 units per second. Open water permits 0.96, reverse 0.32. The skiff is 0.88 units long. From top speed it coasts about 0.65 units. A full turn uses a speed-dependent yaw rate with a 0.24 second response time. The stern swings out, while the camera ignores roll. Approach at no more than 0.16 units per second, less than 0.59 units from the berth and within 0.44 units of its approach. Come roughly parallel from either direction and check the displayed name. One short curve preserves incoming speed and turn rate, then settles the hull alongside. Casting off clears the posts by moving about half a hull length. No throttle means no further advance. With straight throttle, the skiff gently straightens in the channel. Any deliberate turn overrides the assist. When moored facing inland, reverse clear first. Only this sequence completes a landing.

Register future platforms in docks with a stable id, name, dry landing normal, moored position, approach and forward heading. Add their physical footprints to the clearance check. Test the whole path in both directions. The current collision approximation samples a capsule in a local chart. Production should use a spherical hull sweep with tidal draft, occupied berths and clearance from any new piers.

## Gonta

The trial repeats a short 109 second fishing run after an initial 11 second wait. Gonta reverses out, crosses the buoy line, sets floats offshore, retrieves them and returns. He waits if the skiff obstructs the route. Choose Gonta from the pier to watch the boat. Move the skiff clear if he is waiting.

For regular play, reserve the cabin boat only on selected clear days during Gonta’s second daytime fishing block (43–61 percent of daytime). Walk Gonta to the cabin boat, hide his shore actor only after boarding, restore him at the pier on return, then resume the sorting stop. Skip departure if the route or return window is unavailable. Protect lunch, evening net repair and the shared bench. Persist the player’s last completed dock and distinguish sea travel from the existing lake ride. Move the live reflections, ropes and player camera with the boat. These integrations are pending review.

Run node --test tests/unit/sea-helm.test.mjs tests/unit/harbour-passage.test.mjs before changing the docks.
