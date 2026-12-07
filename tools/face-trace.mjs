// Face tracing: measure a chibi face's front outline and features in eye-spacing units (E = eye centre to eye centre),
// so a concept sheet and a render (or the head SDF itself) can be compared by numbers instead of by eye.
// Framework: docs/characters/chibi-character-design.md, "Face tracing framework".
//
//   node tools/face-trace.mjs image <png|jpg> --seed x,y [--seed x,y ...] [--out trace.json] [--svg outline.svg]
//       Flood-fills the face skin from the seed(s) (ink lines, hair, eyes and ears stop it), finds the two eyes (the
//       largest dark blobs left and right of the face centre) and the open mouth (the largest red blob), and prints
//       the half-width of the face at each row in E below the eye line, the chin depth, mouth depth and width, eye
//       size. Seeds: a few skin pixels, e.g. both cheeks and the middle of the forehead.
//   node tools/face-trace.mjs model --cheek '[cx,cy,cz,rx,ry,rz,k,jh]' [--lumps '[[y,z,rx,ry,rz,k,lx]]']
//       [--midface '[...]'] [--eyeDx .0025] [--eyeDy 0] [--featDy 0]
//       The front silhouette of the head SDF (src/art/chibi/headShape.js) in the same units, no rendering needed.
//       Only the rows below the ears are the visible face edge; above them the hair decides it.
//   node tools/face-trace.mjs side <png|jpg> --seed x,y [...] --E <px> [--facing left|right] [--out side.json]
//       A side view: the face profile (how far each row is behind the face front at the eye line) and the jaw underside
//       (the lowest face-skin row at each depth, back to where the neck starts), in E. E comes from the front view at the
//       same scale (sheet views share a scale; studio shots: the same zoom). If the fill runs on down the neck, the jaw
//       and neck have no ink line or crease between them.
//   node tools/face-trace.mjs model ... --side
//       The same profile from the head SDF (front depth per row, underside height per depth).
//   node tools/face-trace.mjs compare <a.json> <b.json> [--svg overlay.svg]
//       Row by row difference of two traces (first = the target, usually the sheet), and an overlay drawing.
import fs from 'node:fs'
import { makeHeadSDF, EYE_X, EYE_Y, CHEEK, MIDFACE, MID_FADE } from '../src/art/chibi/headShape.js'

const [, , mode, ...rest] = process.argv
const arg = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : rest[i + 1] }
const args = (k) => rest.flatMap((v, i) => rest[i - 1] === '--' + k ? [v] : [])
const ROWS = Array.from({ length: 13 }, (_, i) => +(-0.2 + i * 0.1).toFixed(2)) // E below the eye line
const r3 = (v) => v == null ? null : +v.toFixed(3)

function printTrace(t) {
  console.log(`E (eye spacing) = ${r3(t.E)} ${t.unit}; chin ${r3(t.chin)} E below the eye line` +
    (t.mouth ? `; mouth centre ${r3(t.mouth.y)} E down, ${r3(t.mouth.w)} E wide, ${r3(t.mouth.h)} E deep` : '') +
    (t.eye ? `; eye ${r3(t.eye.w)} E wide, ${r3(t.eye.h)} E tall` : ''))
  console.log('row (E below eyes)  half-width (E)')
  for (const [y, w] of t.rows) console.log(`  ${String(y).padStart(5)}            ${w == null ? '-' : w.toFixed(3)}`)
}
function svg(traces, file) { // outlines in E units, eyes at (±0.5, 0), one colour per trace
  const S = 200, X = (x) => 300 + x * S, Y = (y) => 120 + y * S, cols = ['#d33', '#27c', '#2a2', '#a3c']
  let body = ''
  traces.forEach((t, k) => {
    const pts = t.outline.filter(([, w]) => w != null)
    const L = pts.map(([y, w]) => `${X(-w).toFixed(1)},${Y(y).toFixed(1)}`), R = pts.map(([y, w]) => `${X(w).toFixed(1)},${Y(y).toFixed(1)}`).reverse()
    body += `<polyline fill="none" stroke="${cols[k]}" stroke-width="2" points="${[...L, ...R].join(' ')}"/>`
    if (t.mouth) body += `<ellipse cx="300" cy="${Y(t.mouth.y)}" rx="${t.mouth.w / 2 * S}" ry="${t.mouth.h / 2 * S}" fill="none" stroke="${cols[k]}" stroke-dasharray="4 3"/>`
    body += `<text x="10" y="${20 + 18 * k}" fill="${cols[k]}" font-family="sans-serif" font-size="14">${t.name}</text>`
  })
  body += [-0.5, 0.5].map(x => `<circle cx="${X(x)}" cy="${Y(0)}" r="4" fill="#333"/>`).join('')
  for (const y of ROWS) body += `<line x1="40" x2="560" y1="${Y(y)}" y2="${Y(y)}" stroke="#ccc" stroke-width=".5"/><text x="4" y="${Y(y) + 4}" font-size="10" fill="#999">${y}</text>`
  fs.writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="420" viewBox="0 0 600 420"><rect width="600" height="420" fill="#fff"/>${body}</svg>`)
}

async function traceImage(file) {
  const { default: sharp } = await import('sharp')
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const W = info.width, H = info.height, at = (x, y) => (y * W + x) * 3
  const px = (x, y) => [data[at(x, y)], data[at(x, y) + 1], data[at(x, y) + 2]]
  const skin = ([r, g, b]) => r > 195 && g > 145 && b > 110 && r - b > 22 && r + g + b > 520
  const seeds = args('seed').map(s => s.split(',').map(Number))
  if (!seeds.length) throw new Error('give at least one --seed x,y on the face skin')
  const fill = new Uint8Array(W * H), Q = []
  for (const [x, y] of seeds) { if (!skin(px(x, y))) console.warn(`seed ${x},${y} is not skin: ${px(x, y)}`); fill[y * W + x] = 1; Q.push([x, y]) }
  while (Q.length) { const [x, y] = Q.pop()
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || fill[ny * W + nx] || !skin(px(nx, ny))) continue
      fill[ny * W + nx] = 1; Q.push([nx, ny]) } }
  const ext = new Map()
  for (let y = 0; y < H; y++) { let l = -1, r = -1; for (let x = 0; x < W; x++) if (fill[y * W + x]) { if (l < 0) l = x; r = x } if (l >= 0) ext.set(y, [l, r]) }
  const ys = [...ext.keys()], top = Math.min(...ys), bot = Math.max(...ys)
  // blobs inside the face's row extents (holes in the fill): dark = eyes, red = open mouth
  function blobs(test) {
    const seen = new Uint8Array(W * H), out = []
    for (const [y, [l, r]] of ext) for (let x = l; x <= r; x++) { const k = y * W + x; if (seen[k] || fill[k] || !test(px(x, y))) continue
      const st = [[x, y]], pts = []; seen[k] = 1
      while (st.length) { const [cx, cy] = st.pop(); pts.push([cx, cy])
        for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) { const e = ext.get(ny); if (!e || nx < e[0] || nx > e[1]) continue
          const kk = ny * W + nx; if (seen[kk] || fill[kk] || !test(px(nx, ny))) continue; seen[kk] = 1; st.push([nx, ny]) } }
      out.push(pts) }
    return out.sort((a, b) => b.length - a.length)
  }
  const box = (p) => { const xs = p.map(v => v[0]), yy = p.map(v => v[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...yy), y1: Math.max(...yy), cx: xs.reduce((a, b) => a + b) / p.length, cy: yy.reduce((a, b) => a + b) / p.length } }
  const midX = [...ext.values()].reduce((a, [l, r]) => a + (l + r) / 2, 0) / ext.size
  const dark = blobs(([r, g, b]) => r + g + b < 260 && r - b < 70).map(box)
  const eL = dark.find(b => b.cx < midX), eR = dark.find(b => b.cx > midX)
  if (!eL || !eR) throw new Error('could not find both eyes inside the face fill')
  const E = eR.cx - eL.cx, cx = (eL.cx + eR.cx) / 2, ey = (eL.cy + eR.cy) / 2
  const red = blobs(([r, g, b]) => r > 140 && g < 140 && r - g > 60).map(box).find(b => Math.abs(b.cx - cx) < E * 0.3 && b.cy > ey)
  const halfAt = (yE) => { const y = Math.round(ey + yE * E), e = ext.get(y); return e ? Math.max(cx - e[0], e[1] - cx) / E : null }
  const outline = []; for (let y = top; y <= bot; y++) { const e = ext.get(y); if (e) outline.push([(y - ey) / E, Math.max(cx - e[0], e[1] - cx) / E]) }
  return { name: file.split('/').pop(), unit: 'px', E, chin: (bot - ey) / E, rows: ROWS.map(y => [y, halfAt(y)]), outline,
    eye: { w: ((eL.x1 - eL.x0) + (eR.x1 - eR.x0)) / 2 / E, h: ((eL.y1 - eL.y0) + (eR.y1 - eR.y0)) / 2 / E },
    mouth: red && { y: (red.cy - ey) / E, w: (red.x1 - red.x0) / E, h: (red.y1 - red.y0) / E } }
}

async function traceSide(file) {
  const { default: sharp } = await import('sharp')
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const W = info.width, H = info.height, px = (x, y) => { const i = (y * W + x) * 3; return [data[i], data[i + 1], data[i + 2]] }
  const skin = ([r, g, b]) => r > 195 && g > 145 && b > 110 && r - b > 22 && r + g + b > 520
  const E = +arg('E'), left = arg('facing', 'left') === 'left'
  const fill = new Uint8Array(W * H), Q = args('seed').map(s => s.split(',').map(Number))
  for (const [x, y] of Q) fill[y * W + x] = 1
  while (Q.length) { const [x, y] = Q.pop(); for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
    if (nx < 0 || ny < 0 || nx >= W || ny >= H || fill[ny * W + nx] || !skin(px(nx, ny))) continue; fill[ny * W + nx] = 1; Q.push([nx, ny]) } }
  const front = new Map(); let top = H, bot = 0
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (fill[y * W + x]) { const f = left ? x : -x; if (!front.has(y) || f < front.get(y)) front.set(y, f); top = Math.min(top, y); bot = Math.max(bot, y) }
  // the eye: the largest dark blob touching the fill's rows, near the front
  let best = null
  for (let y = top; y <= bot; y++) for (let x = 0; x < W; x++) { const [r, g, b] = px(x, y); if (r + g + b < 200 && Math.abs((left ? x : -x) - front.get(y)) < E * .6) { best = best || { n: 0, y: 0 }; best.n++; best.y += y } }
  const ey = best ? best.y / best.n : +arg('eyeY')
  const f0 = front.get(Math.round(ey)), rows = ROWS.map(yE => { const f = front.get(Math.round(ey + yE * E)); return [yE, f == null ? null : (f - f0) / E] })
  const under = []; for (let k = 0; k <= 12; k++) { const d = k * .1, fx = f0 + d * E; let low = null
    for (let y = bot; y >= top; y--) { const x = left ? Math.round(fx) : Math.round(-fx); if (x >= 0 && x < W && fill[y * W + x]) { low = (y - ey) / E; break } }
    under.push([d, low]) }
  return { name: file.split('/').pop(), unit: 'px', E, side: true, rows, under, chin: (bot - ey) / E }
}
function printSide(t) {
  console.log(`side ${t.name}: lowest face skin ${r3(t.chin)} E below the eye line`)
  console.log('row (E below eyes)  depth behind the face front at the eye line (E)'); for (const [y, d] of t.rows) console.log(`  ${String(y).padStart(5)}            ${d == null ? '-' : d.toFixed(3)}`)
  console.log('depth behind front (E)  jaw underside (E below eyes)'); for (const [d, y] of t.under) console.log(`  ${d.toFixed(1).padStart(5)}               ${y == null ? '-' : y.toFixed(3)}`)
}
function traceModel() {
  const J = (k, d) => { const v = arg(k); return v == null ? d : JSON.parse(v.replace(/(^|[^0-9])\.([0-9])/g, '$10.$2')) } // allows .029 for 0.029
  const sdf = makeHeadSDF({ cheek: J('cheek', CHEEK), lumps: J('lumps', []), midface: J('midface', MIDFACE), fade: J('fade', MID_FADE), headS: J('headS', [1, 1, 1]) })
  const eyeX = EYE_X + +arg('eyeDx', 0), eyeY = EYE_Y + +arg('eyeDy', 0) - +arg('featDy', 0), E = 2 * eyeX
  const half = (y) => { let best = null; for (let x = 0.09; x > 0; x -= 0.0002) { for (let z = -0.08; z < 0.1; z += 0.0015) if (sdf(x, y, z) < 0) { best = x; break } if (best != null) break } return best }
  let chin = 0; for (let y = eyeY; y > -0.12; y -= 0.0002) { let hit = false; for (let z = -0.08; z < 0.1; z += 0.001) if (sdf(0, y, z) < 0) { hit = true; break } if (!hit) { chin = (eyeY - y) / E; break } }
  const outline = []; for (let yE = -0.6; yE <= chin + 1e-6; yE += 0.02) { const h = half(eyeY - yE * E); outline.push([yE, h == null ? null : h / E]) }
  if (rest.includes('--side')) { // profile at x = 0 and the jaw underside at x = 0 (in E)
    const frontZ = (y) => { for (let z = .1; z > -.08; z -= .0002) if (sdf(0, y, z) < 0) return z; return null }, f0 = frontZ(eyeY)
    const rows = ROWS.map(yE => { const z = frontZ(eyeY - yE * E); return [yE, z == null ? null : (f0 - z) / E] })
    const under = []; for (let k = 0; k <= 12; k++) { const z = f0 - k * .1 * E; let low = null
      for (let y = eyeY - 1.4 * E; y < eyeY; y += .0002) if (sdf(0, y, z) < 0) { low = (eyeY - y) / E; break }
      under.push([k * .1, low]) }
    return { name: 'model', unit: 'head units', E, side: true, rows, under, chin }
  }
  return { name: 'model', unit: 'head units', E, chin, rows: ROWS.map(y => [y, y <= chin ? (half(eyeY - y * E) ?? 0) / E : null]), outline }
}

if (mode === 'image' || mode === 'model' || mode === 'side') {
  const t = mode === 'image' ? await traceImage(rest[0]) : mode === 'side' ? await traceSide(rest[0]) : traceModel()
  if (t.side) printSide(t); else printTrace(t)
  if (arg('out')) fs.writeFileSync(arg('out'), JSON.stringify(t))
  if (arg('svg')) svg([t], arg('svg'))
} else if (mode === 'compare') {
  const [a, b] = rest.slice(0, 2).map(f => JSON.parse(fs.readFileSync(f, 'utf8')))
  if (a.side) { console.log(`side: target ${a.name} vs ${b.name} (E)`)
    for (let i = 0; i < a.rows.length; i++) console.log(`  row ${String(a.rows[i][0]).padStart(5)} depth  ${a.rows[i][1]?.toFixed(3) ?? '  -  '}  ${b.rows[i]?.[1]?.toFixed(3) ?? '  -  '}`)
    for (let i = 0; i < a.under.length; i++) console.log(`  depth ${a.under[i][0].toFixed(1)} underside  ${a.under[i][1]?.toFixed(3) ?? '  -  '}  ${b.under[i]?.[1]?.toFixed(3) ?? '  -  '}`)
    process.exit(0) }
  console.log(`target ${a.name} vs ${b.name}  (E units; + = ${b.name} wider / lower)`)
  console.log(`  chin  ${r3(a.chin)}  ${r3(b.chin)}  ${r3(b.chin - a.chin)}`)
  if (a.mouth && b.mouth) for (const k of ['y', 'w', 'h']) console.log(`  mouth ${k}  ${r3(a.mouth[k])}  ${r3(b.mouth[k])}  ${r3(b.mouth[k] - a.mouth[k])}`)
  if (a.eye && b.eye) for (const k of ['w', 'h']) console.log(`  eye ${k}  ${r3(a.eye[k])}  ${r3(b.eye[k])}  ${r3(b.eye[k] - a.eye[k])}`)
  for (let i = 0; i < a.rows.length; i++) { const [y, wa] = a.rows[i], wb = b.rows[i]?.[1]
    console.log(`  row ${String(y).padStart(5)}  ${wa == null ? '  -  ' : wa.toFixed(3)}  ${wb == null ? '  -  ' : wb.toFixed(3)}  ${wa == null || wb == null ? '' : (wb - wa >= 0 ? '+' : '') + (wb - wa).toFixed(3)}`) }
  if (arg('svg')) svg([a, b], arg('svg'))
} else {
  console.log('usage: node tools/face-trace.mjs image <file> --seed x,y ... | model --cheek [...] | compare a.json b.json')
}
