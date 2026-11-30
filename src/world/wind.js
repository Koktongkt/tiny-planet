// The world's shared wind clock (uTime for every swaying material). A leaf module, so assets can import it without
// pulling in world.js (and its import graph).
export const wind = { time: { value: 0 } }
