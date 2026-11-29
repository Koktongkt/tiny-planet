// Outline hulls for clustered instance batches (common.jsx Instanced, prop `hull`): the hull draws only with its close
// mesh, so HorizonCull mirrors the close mesh's visibility onto it after each LOD / horizon decision.
export function hullMirror(h) { if (h.hull) h.hull.layers.mask = h.mesh.layers.mask }
