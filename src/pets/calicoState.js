// Kinako, the market calico (world/MarketCalico.jsx). Her state lives apart from the component so Pip (pets/Dog.jsx) can
// see whether she is down on the ground, and startle her into a chase, without importing the market chunk.
//   mode: 'nap' (on her rail), 'hopDown' / 'hopUp', 'out' / 'back' (walking her round), 'watch' (sitting at a spot),
//         'alert' (she has seen Pip: frozen, tail up), 'flee' (running home to her rail), 'perch' (safe up there, smug)
// notice(n) and spook() are filled in by MarketCalico; until it mounts they do nothing.
export const CALICO = { name: 'Kinako', ready: false, n: null, mode: 'nap', petTime: 0, landing: null, notice() {}, spook() {} }
/** is she down on the ground where a dog could chase her? */
export const calicoAbout = (C = CALICO) => C.ready && !!C.n && C.petTime <= 0 && (C.mode === 'out' || C.mode === 'watch' || C.mode === 'back' || C.mode === 'alert')
if (typeof window !== 'undefined') window.__calico = CALICO
