// The map's little ink-and-wash place marks, made in code. Each is drawn round (0, 0), about 16 units across, with its foot near y = 6.
export const INK = '#4a3a35'
const TAU = Math.PI * 2
function pen(g) {
  const path = (pts, fill, close = true) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); if (fill) { g.fillStyle = fill; g.fill() } g.stroke() }
  const oval = (x, y, rx, ry, fill) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = fill; g.fill(); g.stroke() }
  const house = (x, y, s, roof, wall = '#fbf0d8') => { path([[x - s, y - s * .5], [x + s, y - s * .5], [x + s, y + s], [x - s, y + s]], wall); path([[x - s * 1.4, y - s * .4], [x, y - s * 1.7], [x + s * 1.4, y - s * .4]], roof) }
  return { path, oval, house }
}
const DRAW = {
  home: (g, { house, path }) => { house(0, 1.5, 4.4, '#d9655b'); path([[-1.3, 6], [-1.3, 2.4], [1.3, 2.4], [1.3, 6]], '#b07a4f') },
  village: (g, { house }) => { house(-4.4, 2, 2.9, '#c9574b'); house(4.4, 2, 2.9, '#5a8fa8'); house(0, 3.6, 2.9, '#e2a33f') },
  hive: (g, { oval }) => { oval(0, 4, 5.4, 2.6, '#f0b93f'); oval(0, .4, 4.6, 2.6, '#f6c952'); oval(0, -3, 3, 2.2, '#fbdc7a'); g.beginPath(); g.arc(0, 4, 1.3, 0, TAU); g.fillStyle = INK; g.fill() },
  mill: (g, { path }) => { path([[-2.6, -1], [2.6, -1], [3.8, 7], [-3.8, 7]], '#c98f5e'); path([[-3, -1], [0, -4], [3, -1]], '#8a5a3c')
    for (let k = 0; k < 4; k++) { g.save(); g.translate(0, -1.4); g.rotate(k * Math.PI / 2 + .5); path([[-.2, -1], [2.1, -1.4], [2.1, -7], [-.2, -7]], '#fff6e0'); g.restore() } },
  tree: (g, { path, oval }) => { path([[-1.2, 2], [1.2, 2], [1.5, 7], [-1.5, 7]], '#a06a45'); oval(-3, 0, 3.6, 3.2, '#5f9a4e'); oval(3, 0, 3.6, 3.2, '#5f9a4e'); oval(0, -2.8, 4.2, 3.7, '#76b05e') },
  rice: (g, { oval }) => { oval(0, 4, 6.6, 2.6, '#7ec6d0'); g.beginPath(); for (const x of [-3.6, 0, 3.6]) { g.moveTo(x, 4); g.lineTo(x, -3.5); g.moveTo(x, 1.5); g.quadraticCurveTo(x - 2, 0, x - 2.2, -2.4); g.moveTo(x, 1.5); g.quadraticCurveTo(x + 2, 0, x + 2.2, -2.4) } g.stroke() },
  museum: (g, { path }) => { path([[-6.4, 6.4], [-6.4, 4.4], [6.4, 4.4], [6.4, 6.4]], '#e8dcc0'); for (const x of [-4.4, 0, 4.4]) path([[x - 1.1, 4.4], [x - 1.1, -1], [x + 1.1, -1], [x + 1.1, 4.4]], '#fbf0d8'); path([[-6.8, -1], [0, -5.6], [6.8, -1]], '#7fa3b8') },
  boat: (g, { path }) => { path([[0, 2.4], [0, -6.4], [5.4, 1.4]], '#fff6e0'); path([[-.9, 1.4], [-.9, -4.4], [-4.6, 1.4]], '#f3b9a8'); path([[-6.6, 2.8], [6.6, 2.8], [4.2, 6.6], [-4.2, 6.6]], '#c9574b') },
  light: (g, { path }) => { path([[-2, -3], [2, -3], [3, 7], [-3, 7]], '#fff6e0'); path([[-2.4, .4], [2.4, .4], [2.7, 3.4], [-2.7, 3.4]], '#d9655b'); path([[-2, -3], [2, -3], [2, -5.6], [-2, -5.6]], '#ffd45e'); path([[-2.6, -5.6], [0, -8], [2.6, -5.6]], '#d9655b') },
  peak: (g, { path }) => { path([[-7.6, 6], [-2.2, -5.4], [1, -.6], [3, -3.6], [7.8, 6]], '#c9bca5'); path([[-3.7, -2.2], [-2.2, -5.4], [-.3, -2.6], [-1.6, -1.6], [-2.6, -2.8]], '#ffffff') },
}
export const ICONS = Object.keys(DRAW)
/** one mark at (x, y), `size` px across, on a soft paper halo so it reads on any ground */
export function drawIcon(g, id, x, y, size) {
  g.save(); g.translate(x, y); g.scale(size / 16, size / 16)
  g.fillStyle = 'rgba(255,248,228,.5)'; g.beginPath(); g.arc(0, 0, 9.2, 0, TAU); g.fill()
  g.strokeStyle = INK; g.lineWidth = 1.1; g.lineJoin = 'round'; g.lineCap = 'round'
  DRAW[id](g, pen(g)); g.restore()
}
