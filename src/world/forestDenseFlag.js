// Review study: forest density ladder (?dense=a|b|c). 0 = the approved forest. A leaf module, so the ground colour
// in zones.jsx can read it without pulling in the placement code.
const v = typeof location === 'undefined' ? '' : new URLSearchParams(location.search).get('dense') || ''
export const DENSE = { a: 1, b: 2, c: 3 }[v] || 0
