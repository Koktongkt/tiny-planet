// Words painted by hand on signs and boards, as thin boxes: capitals, a full stop and a question mark, a little uneven.
import { at } from './models.js'

// each letter on a grid 4 wide and 6 high: strokes from point to point
const INK = {
  A: '00 26 40|12 32', B: '00 06 36 45 44 33 03|33 42 41 30 00', C: '45 36 16 05 01 10 30 41', D: '00 06 26 44 42 20 00', E: '40 00 06 46|03 33', F: '00 06 46|03 33', G: '45 36 16 05 01 10 30 41 43 23', H: '00 06|40 46|03 43',
  I: '20 26', K: '00 06|46 03 40', L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46', O: '10 01 05 16 36 45 41 30 10', P: '00 06 36 45 44 33 03', R: '00 06 36 45 44 33 03|23 40', S: '45 36 16 05 04 13 33 42 41 30 10 01',
  T: '06 46|26 20', U: '06 01 10 30 41 46', V: '06 20 46', W: '06 10 23 30 46', Y: '06 23 46|23 20', 1: '05 26 20', '.': '20 21', '?': '05 16 36 45 44 23 22|20 21', '(': '36 14 12 30', ')': '16 34 32 10', ':': '21 22|24 25',
}
/** `text` centred on x, its foot at y, `h` high, standing up with its front to +z */
export function letters(k, text, { x = 0, y = 0, z = 0, h = .03, c = '#4a3a35', gap = 1.5, thick = .17, deep = .0016 } = {}) {
  const u = h / 6, step = 4 * u + gap * u, narrow = t => t === ' ' ? 2.6 * u : 'I1.:()'.includes(t) ? 3.4 * u : step
  const wide = [...text].reduce((w, t) => w + narrow(t), -gap * u); let left = x - wide / 2
  ;[...text].forEach((t, i) => {
    if (INK[t]) k.within(at(left + (narrow(t) - gap * u) / 2, y + h / 2 + Math.sin(i * 2.3) * h * .02, z, 1, 0, 0, Math.sin(i * 5.1) * .045), () => {
      for (const line of INK[t].split('|')) line.split(' ').map(p => [(p[0] - 2) * u, (p[1] - 3) * u]).forEach((b, j, all) => {
        if (!j) return
        const a = all[j - 1], dx = b[0] - a[0], dy = b[1] - a[1]
        k.box([Math.hypot(dx, dy) + h * thick * .8, h * thick, deep], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], c, { r: 0, out: false, rot: [0, 0, Math.atan2(dy, dx)] })
      })
    })
    left += narrow(t)
  })
}
