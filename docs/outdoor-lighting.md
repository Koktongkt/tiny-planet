# Outdoor lighting and clouds

The shared clock drives the sky from cornflower daylight through golden hour, periwinkle blue hour and indigo night. A narrow peach band sits above the cloudy sunset horizon, strongest toward the sun. Rain cools the band to mauve. The sun and moon share their directions with the scene lights.

## Walking and planet view

The sunlight follows the local ground normal and clock. Turning the walking camera does not rotate it. The close shadow camera covers a 12-unit square around the current area. Overview expands its coverage to the globe. Clear daylight uses a shadow-map intensity of 0.58. Cloudy forecasts retain 42% of that strength, and active rain interpolates to 3.5% at its peak. Dusk multiplies these strengths down to zero. Weather does not change the exposure of the whole scene.

The approved cloud set uses twelve fair-weather cumulus (A), five windswept layers (B), and one towering cumulus (C) across eighteen placements. The three baked meshes retain their studio silhouettes and painted undersides. Walking mode distributes them at varied heights and distances around the local sky; an upward camera drag reveals more sky. Overview places them in a shell above the surface and reduces their size near the centre of the visible hemisphere. The cloud pass uses three instanced draws and sits outside the ground-shadow pass.

## Adding outdoor assets

Place architectural or landscape groups under OutdoorScenery so solid meshes receive shadows and larger pieces cast. Lazy additions are registered when attached. Use the shadows prop on Instanced for a tree or another important silhouette across all its geometry tiers. Leave small grass blades, outline hulls, particles and decorative glows out of the caster pass. Use a shadow receiver for painted unlit surfaces, as in the market paving. Existing foot and paw contact marks provide grounding at night or in rain.

## Static shadow ranges

The [shadow pass](../src/world/shadowRanges.js) groups consecutive parts of the
cottage yard, harbour deck and headland by their bounds at build time. It trims
a prefix or suffix only if every part there is outside the actual light camera.
Reuse the range only for the same light projection and model-view transform.
Keep the wind-driven drying racks, all intermediate parts and every intersecting
bound. Always restore the full geometry before the colour pass. Geometry changes,
custom depth materials, displacement and unsupported cameras bypass trimming.
The shadow map size, update schedule, filtering and intensity remain unchanged.
Check shadows from off-screen casters as well as objects near the screen edges.

## Visual review

Use the same desktop and touch camera to compare a tree silhouette across grass and paving. Rotate and cross a slope, then switch to overview. Watch for detached shadows, obstructed landmarks and visible cloud edges at the horizon. Use the village sky review camera with a frozen phase of 1.45 for the cloudy peach band on day zero. In normal walking and overview, the clock continues to advance.
