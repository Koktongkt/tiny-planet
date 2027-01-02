// Ren's painting of one of her photos: which photo it is, when it is dry, and how a photo becomes a painting. The picture is kept
// by itself (localStorage), like the album's thumbnails (systems/photo.js), so that the save stays small and the painting stays
// on the wall if she takes the photo out of her album. The save holds only the day she gave it (`taken.painting`).
// On the wall: Painting.jsx. In the album: G.painter, ui/pocket/JournalPages.jsx. Guide: docs/characters/village-stories.md
export const KEY = 'tinyplanet.painting'
/** whether Ren may be asked: the story is over */
export const asked = s => s.stories.twelfth?.done != null
/** a night's work: what hangs on the wall today, given `kept` { now, next } (each { id, url }) */
export const hangs = (s, kept) => s.taken.painting == null ? null : s.day > s.taken.painting && kept.next || kept.now || null
/** what Ren is painting tonight */
export const wet = (s, kept) => s.taken.painting === s.day ? kept.next || null : null
/** she gives Ren another one: what hangs now stays until the new one is dry */
export const handed = (s, kept, next) => ({ now: hangs(s, kept), next })

/** the part of a photo that Ren paints: the middle of it, upright or lying down like the photo */
export function crop(w, h) {
  const size = w >= h ? [480, 360] : [360, 480], k = Math.min(w / size[0], h / size[1]), cw = size[0] * k, ch = size[1] * k
  return { size, from: [(w - cw) / 2, (h - ch) / 2, cw, ch] }
}
const PAPER = [252, 244, 228], rough = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v) }
const wave = (t, seed) => Math.sin(t * .041 + seed) * 3.1 + Math.sin(t * .091 + seed * 2.3) * 2.2 + Math.sin(t * .207 + seed * 1.7) * 1.2
/** soft clouds, 0 to 1: how the paint pools on the paper */
function cloud(x, y) { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v)
  return (rough(a, b) * (1 - p) + rough(a + 1, b) * p) * (1 - q) + (rough(a, b + 1) * (1 - p) + rough(a + 1, b + 1) * p) * q }
/** Brushwork: every spot takes the colour of the calmest patch beside it, so a photo falls into flat dabs, and a hand that isn't
 *  quite steady draws the edges. Then thin paint on warm paper: deeper where it pooled and along an edge where it dried, and bare
 *  paper round it. `px` is RGBA and is painted over. */
export function brush(px, w, h, r = 3) {
  const W = w + 1, n = w * h, sum = [0, 1, 2, 3].map(() => new Float64Array(W * (h + 1))) // red, green, blue, and how much the light varies
  for (let y = 0; y < h; y++) { const row = [0, 0, 0, 0]
    for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, l = px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11, at = (y + 1) * W + x + 1
      row[0] += px[i]; row[1] += px[i + 1]; row[2] += px[i + 2]; row[3] += l * l; for (let c = 0; c < 4; c++) sum[c][at] = sum[c][at - W] + row[c] } }
  const box = (c, x0, y0, x1, y1) => sum[c][(y1 + 1) * W + x1 + 1] - sum[c][y0 * W + x1 + 1] - sum[c][(y1 + 1) * W + x0] + sum[c][y0 * W + x0]
  const dab = new Float32Array(n * 3)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = Math.max(0, Math.min(w - 1, Math.round(x + (cloud(x / 11, y / 11) - .5) * 4.5))), Y = Math.max(0, Math.min(h - 1, Math.round(y + (cloud(x / 11 + 40, y / 11) - .5) * 4.5)))
    let best = Infinity
    for (let q = 0; q < 4; q++) {
      const x0 = Math.max(0, q & 1 ? X : X - r), x1 = Math.min(w - 1, q & 1 ? X + r : X), y0 = Math.max(0, q & 2 ? Y : Y - r), y1 = Math.min(h - 1, q & 2 ? Y + r : Y), m = (x1 - x0 + 1) * (y1 - y0 + 1)
      const a = box(0, x0, y0, x1, y1) / m, b = box(1, x0, y0, x1, y1) / m, c = box(2, x0, y0, x1, y1) / m, l = a * .3 + b * .59 + c * .11, v = box(3, x0, y0, x1, y1) / m - l * l
      if (v < best) { best = v; const i = (y * w + x) * 3; dab[i] = a; dab[i + 1] = b; dab[i + 2] = c }
    }
  }
  const near = (x, y) => (Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))) * 3, light = i => dab[i] * .3 + dab[i + 1] * .59 + dab[i + 2] * .11
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = near(x, y), L = near(x - 1, y), R = near(x + 1, y), U = near(x, y - 1), D = near(x, y + 1), i = (y * w + x) * 4
    const dry = Math.min(1, Math.max(0, (Math.max(light(near(x - 2, y)), light(near(x + 2, y)), light(near(x, y - 2)), light(near(x, y + 2))) - light(o)) / 46)) * .1
    const edge = Math.min(x + wave(y, 1), y + wave(x, 4), w - 1 - x + wave(y, 7), h - 1 - y + wave(x, 11)) - 16, on = Math.max(0, Math.min(1, edge / 2.6))
    const pool = Math.max(0, 1 - edge / 9) * .15 + (cloud(x / 46, y / 46 + 9) - .5) * .12 + dry, grain = (rough(x, y) - .5) * 5 + (rough(x >> 1, y >> 1) - .5) * 5
    const col = [0, 1, 2].map(c => (dab[o + c] * 2 + dab[L + c] + dab[R + c] + dab[U + c] + dab[D + c]) / 6), mid = (col[0] + col[1] + col[2]) / 3
    for (let c = 0; c < 3; c++) { const paint = ((mid + (col[c] - mid) * 1.2) * .92 + PAPER[c] * .13) * (1 - pool); px[i + c] = PAPER[c] * (1 - on) + paint * on + grain * (.4 + .6 * on) }
    px[i + 3] = 255
  }
  return px
}
/** an R, with a tail, in the corner */
function sign(c, w, h) {
  c.strokeStyle = '#4a3a35'; c.lineWidth = 1.7; c.lineCap = c.lineJoin = 'round'; c.globalAlpha = .8
  c.beginPath(); c.translate(w - 52, h - 44); c.scale(1.4, 1.4); c.moveTo(0, 10); c.quadraticCurveTo(.6, 4, 1.4, 0); c.bezierCurveTo(8, -3, 9, 4, 2, 5); c.quadraticCurveTo(5, 9, 15, 9.4); c.stroke()
}
/** a photo's address in, a painting's address out */
export async function paint(src) {
  const pic = new Image(); pic.src = src; await pic.decode()
  const { size: [w, h], from } = crop(pic.naturalWidth, pic.naturalHeight), cv = document.createElement('canvas'); cv.width = w; cv.height = h
  try {
    const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#f7ead2'; c.fillRect(0, 0, w, h); c.imageSmoothingQuality = 'high'; c.drawImage(pic, ...from, 0, 0, w, h)
    const all = c.getImageData(0, 0, w, h); brush(all.data, w, h); c.putImageData(all, 0, 0); sign(c, w, h)
    return cv.toDataURL('image/jpeg', .84)
  } finally { cv.width = cv.height = 0 }
}
