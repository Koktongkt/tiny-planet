// Extra interactables registered by lazy world chunks (world/MeadowLife.jsx: the kite, the hollows, the critters).
// Each entry is called every frame by the game's proximity loop (game/World.jsx) as f(ctx), ctx = { consider, P, pp,
// night, dt, glint, focus }, and offers its prompts through ctx.consider(o, distance, reach) like the built-in ones. A place whose finds are its own
// (world/growing.jsx) also calls ctx.glint(find, distance), so the one shared cue lands on the nearest find of all.
// When focus?.item matches a live source, call focus.offer(planetPosition, height) before the usual range check.
// Only the closest available source gets a marker. Never use the guidance range to decide if the player can interact.
export const NEAR = new Set()
