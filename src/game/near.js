// Extra interactables registered by lazy world chunks (world/MeadowLife.jsx: the kite, the hollows, the critters).
// Each entry is called every frame by the game's proximity loop (game/World.jsx) as f(ctx), ctx = { consider, P, pp,
// night, dt, glint }, and offers its prompts through ctx.consider(o, distance, reach) like the built-in ones. A place whose finds are its own
// (world/growing.jsx) also calls ctx.glint(find, distance), so the one shared cue lands on the nearest find of all.
export const NEAR = new Set()
