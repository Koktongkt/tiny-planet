// The playful part of the Cloud pocket (KT's picks, 25 Dec 2026): food is eaten bite by bite, a gift floats off with
// hearts, and taps make a soft pop. The CSS halves (growing, tumbling in, new finds waving) are in pocket.css.
// What is drawn here floats on <body>, so it can outlive the menu that started it. Each piece removes itself.
import { picture } from '../bag/artStyle.js'
import { biteAt, tidy } from './bites.js'

const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches
/** Plays through the game's own sound, so the Sounds slider and mute count. Silent where there is none (the studios). */
export const sound = (name, rate = 1) => { window.__tpAudio?.fx(name, { rate }) }

const INK = '#4a3a35', SIZE = 288, CHEW = 230
const heart = '<svg viewBox="0 0 24 24"><path d="M12 21C3 14 2 9 3.5 6.500 6 2.500 10.500 3.500 12 7c1.500-3.500 6-4.500 8.500-.5C22 9 21 14 12 21Z"/></svg>'

function float(el, box, className) {
  el.className = 'pk-float ' + className; el.setAttribute('aria-hidden', 'true')
  Object.assign(el.style, { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px' })
  document.body.append(el)
  return el
}
function bit(x, y, dx, dy, wait, kind, fill) {
  const el = document.createElement('i')
  el.className = 'pk-bit ' + kind; if (kind === 'heart') el.innerHTML = heart; else el.style.background = fill
  el.style.cssText += `;left:${x}px;top:${y}px;--x:${dx}px;--y:${dy}px;--wait:${wait}ms`
  el.addEventListener('animationend', () => el.remove()); document.body.append(el)
}

function circles(g, bite, more) {
  g.beginPath()
  for (const [x, y, r] of bite) { g.moveTo(x + r + more, y); g.arc(x, y, r + more, 0, Math.PI * 2) }
  g.fill()
}
let meal = null
/** Eats the picture `art` in bites until nothing is left. `root` hides the picture underneath meanwhile. */
export async function munch(art, id, root) {
  meal?.()
  const cell = picture(id), from = art?.getBoundingClientRect()
  if (!cell || !from?.width || still()) return
  // In a list the picture is small, so it is held up closer while she eats.
  const w = Math.max(from.width, 96), box = { left: Math.max(6, Math.min(innerWidth - w - 6, from.left + (from.width - w) / 2)), top: Math.max(6, from.bottom - w), width: w, height: w }
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE
  let timer = 0, over = false
  const done = meal = () => { if (over) return; over = true; clearTimeout(timer); canvas.remove(); canvas.width = canvas.height = 0; delete root.dataset.eating; if (meal === done) meal = null }
  root.dataset.eating = ''
  const sheet = new Image(); sheet.src = cell.src
  try { await sheet.decode() } catch { return done() }
  if (over) return
  const g = canvas.getContext('2d', { willReadFrequently: true }), cw = sheet.naturalWidth / cell.columns, ch = sheet.naturalHeight / cell.rows
  g.drawImage(sheet, cell.x * cw, cell.y * ch, cw, ch, 0, 0, SIZE, SIZE)
  float(canvas, box, 'eaten')
  if (w > from.width) canvas.animate([{ transform: `scale(${from.width / w})` }, { transform: 'none' }], { duration: 160, easing: 'cubic-bezier(.3,1.6,.5,1)' })
  let whole = 0
  const chew = n => {
    const { data } = g.getImageData(0, 0, SIZE, SIZE), bite = biteAt(data, SIZE, n, whole)
    whole ||= bite.area
    const px = w / SIZE, [x, y] = bite.at
    bite.crumbs.forEach((fill, i) => { const a = i * 2.4 + n; bit(box.left + x * px, box.top + y * px, Math.cos(a) * (16 + i * 4), Math.sin(a) * 14 + 20, i * 18, 'crumb', fill) })
    sound('munch', 1 + n % 3 * .09)
    if (bite.last) return done()
    g.fillStyle = INK
    g.globalCompositeOperation = 'source-atop'; circles(g, bite.circles, 5) // the bitten edge gets an ink line
    g.globalCompositeOperation = 'destination-out'; circles(g, bite.circles, 0)
    const left = g.getImageData(0, 0, SIZE, SIZE)
    if (tidy(left.data, SIZE)) g.putImageData(left, 0, 0)
    canvas.animate([{ transform: 'none' }, { transform: 'scale(1.08,.9) rotate(-3deg)' }, { transform: 'scale(.97,1.04) rotate(2deg)' }, { transform: 'none' }], { duration: 190 })
    timer = setTimeout(chew, CHEW, n + 1)
  }
  timer = setTimeout(chew, 190, 0)
}

/** Lifts a copy of the picture off the menu, with hearts when the neighbour is pleased. */
export function handOver(art, pleased = true) {
  const box = art?.getBoundingClientRect()
  if (!box?.width || still()) return
  const el = float(art.cloneNode(true), box, 'given')
  el.addEventListener('animationend', () => el.remove())
  if (!pleased) return
  for (let i = -2; i <= 2; i++) bit(box.left + box.width / 2, box.top + box.height * .4, i * 24, -58 + Math.abs(i) * 10, 90 + (i + 2) * 60, 'heart')
  sound('gift_off')
}
