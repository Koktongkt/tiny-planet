// Minimap: the planet as a little globe on a plain 2D canvas (no WebGL draw calls).
// The ground (region washes, hills, water, path, river, railway) is painted once into an offscreen equirectangular texture; a ~10 Hz
// timer wraps it onto a sphere centred on the player (north up, orthographic) and shades it. Place marks, names (from 150 px across)
// and the markers (player arrow in the middle, Pip, Home) go on top in screen space, so they stay upright and crisp near the poles.
// What is on the map: places.js. Toggle: M key, the small button, or Map in the phone menu. Tap the map to enlarge it; tap anywhere,
// or press M or Esc, to shrink it again. The names over the planet in planet view are PlanetNames.jsx.
import React, { useEffect, useRef, useState } from 'react'
import { height, pathDir, streamDir, waterAt, BRIDGES, dir } from '../world.js'
import './minimap.css'
import { Icon } from '../game/icons.jsx'
import { OLD_WORLD } from '../world/flag.js'
import { inField } from '../world/meadowLayout.js'
import { railDir } from '../world/railway.js'
import { areaCentre, paintArea } from './pocketArea.js'
import { PLACES, STATIONS } from './places.js'
import { PlanetNames } from './PlanetNames.jsx'
import { subscribeView } from '../common.jsx'
import { INK, drawIcon } from './icons.js'

const TOUCH = typeof window !== 'undefined' && (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window)
const LAT0 = OLD_WORLD ? -1.25 : -1.5, LAT1 = OLD_WORLD ? 1.35 : 1.5 // the band that has anything on it (old world: poles are empty meadow; now the Peak and the sea reach them)
const ll = (n) => [Math.atan2(n.x, n.z), Math.asin(Math.max(-1, Math.min(1, n.y / Math.hypot(n.x, n.y, n.z))))]
const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const clamp01 = (v) => Math.max(0, Math.min(1, v))
const LAND = hex('#86b862'), HILL = hex('#a08f6a'), FIELD = hex('#d8cd74'), SEA = hex('#5aaad2'), SHORE = hex('#e8d9a6'), LINE = hex(INK)
const WASHES = PLACES.filter(p => p.wash).map(p => ({ n: p.n, c: hex(p.wash[0]), r: p.wash[1] }))

function paintGround(W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')
  const X = (lon) => ((lon + Math.PI) / (2 * Math.PI)) * W, Y = (lat) => ((LAT1 - lat) / (LAT1 - LAT0)) * H
  // sample the world on a coarse grid (the slow part), then paint every texel from its smoothed values, so shores curve
  const GX = 180, GY = Math.round(GX * H / W), wet = new Float32Array(GX * GY), hill = new Float32Array(GX * GY), field = new Float32Array(GX * GY)
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const n = dir(LAT1 - (j + .5) / GY * (LAT1 - LAT0), -Math.PI + (i + .5) / GX * 2 * Math.PI), k = j * GX + i
    if (waterAt(n, 0)) { wet[k] = 1; continue } hill[k] = height(n); field[k] = !OLD_WORLD && inField(n) ? 1 : 0 }
  const soften = (a) => { const o = new Float32Array(a.length); for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { let s = 0, w = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const y = j + v; if (y < 0 || y >= GY) continue; const m = (2 - Math.abs(u)) * (2 - Math.abs(v)); s += m * a[y * GX + (i + u + GX) % GX]; w += m } o[j * GX + i] = s / w } return o }
  const grids = [soften(wet), soften(hill), soften(field)], px = g.createImageData(W, H), d = px.data
  const at = (a, i, j, fx, fy) => { const i1 = (i + 1) % GX, j0 = Math.max(0, j), j1 = Math.min(GY - 1, j + 1); return (a[j0 * GX + i] * (1 - fx) + a[j0 * GX + i1] * fx) * (1 - fy) + (a[j1 * GX + i] * (1 - fx) + a[j1 * GX + i1] * fx) * fy }
  const col = [0, 0, 0], to = (c, t) => { for (let q = 0; q < 3; q++) col[q] += (c[q] - col[q]) * t }
  for (let y = 0; y < H; y++) { const lat = LAT1 - (y + .5) / H * (LAT1 - LAT0), sy = Math.sin(lat), cy = Math.cos(lat), v = (y + .5) / H * GY - .5, j = Math.floor(v), fy = v - j
    for (let x = 0; x < W; x++) { const lon = -Math.PI + (x + .5) / W * 2 * Math.PI, u = (x + .5) / W * GX - .5, i0 = Math.floor(u), i = (i0 + GX) % GX, fx = u - i0, w = at(grids[0], i, j, fx, fy)
      col[0] = LAND[0]; col[1] = LAND[1]; col[2] = LAND[2]
      if (w > .5) { to(SEA, 1); to([255, 255, 255], .22 * clamp01((.72 - w) / .22)) } else {
        to(FIELD, .8 * clamp01(at(grids[2], i, j, fx, fy)))
        const nx = cy * Math.sin(lon), nz = cy * Math.cos(lon)
        for (const s of WASHES) { const a = Math.acos(Math.min(1, nx * s.n.x + sy * s.n.y + nz * s.n.z)); if (a < s.r) to(s.c, .85 * clamp01((s.r - a) / (s.r * .45))) }
        const h = at(grids[1], i, j, fx, fy); to(HILL, Math.min(.5, Math.max(0, h - .35) * .6)); to(SHORE, .7 * clamp01((w - .2) / .2)) }
      to(LINE, .75 * clamp01(1 - Math.abs(w - .5) / .07))
      const k = (y * W + x) * 4, grain = 1 + .05 * (((x * 73 ^ y * 151) % 17) / 17 - .5); d[k] = col[0] * grain; d[k + 1] = col[1] * grain; d[k + 2] = col[2] * grain; d[k + 3] = 255 } }
  g.putImageData(px, 0, 0); g.lineCap = g.lineJoin = 'round'
  // lines on the ground, split where they wrap round the date line; widths grow toward the poles, where the texture is stretched
  const curve = (f, N, strokes) => { let last = null; const seg = []; for (let k = 0; k <= N; k++) { const [lon, lat] = ll(f(k / N * Math.PI * 2)), p = [X(lon), Y(lat)]; if (last && Math.abs(p[0] - last[0]) < W / 2) seg.push([last, p]); last = p }
    for (const [style, width, dash] of strokes) { g.strokeStyle = style; g.lineWidth = width; seg.forEach(([a, b], k) => { if (dash && k % dash >= dash / 2) return; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke() }) } }
  curve(streamDir, 600, [['#5aaad2', 3.4]]) // keeps the narrow reaches joined up; the banks are inked by the water mask
  curve(pathDir, 500, [['rgba(122,92,58,.6)', 3.6], ['#f0dfb2', 2.4]])
  if (!OLD_WORLD) curve(railDir, 420, [['#5b4a42', 1.5], ['#5b4a42', 3.6, 6]])
  for (const b of BRIDGES) { const [lo, la] = ll(b.c), [l2, a2] = ll(b.c.clone().addScaledVector(b.tan, .01).normalize()); g.save(); g.translate(X(lo), Y(la)); g.rotate(Math.atan2(Y(a2) - Y(la), X(l2) - X(lo))); g.fillStyle = '#b07a4f'; g.strokeStyle = INK; g.lineWidth = .7; g.fillRect(-4, -1.6, 8, 3.2); g.strokeRect(-4, -1.6, 8, 3.2); g.restore() }
  return c
}

// ---- globe: orthographic view of the texture, centred on (lon0, lat0), north up ----
const TW = 720, TH = Math.round(TW * (LAT1 - LAT0) / (2 * Math.PI)) // texture covers the lat band; the poles are plain meadow
const POLE = [196, 214, 160], POLE_SEA = [90, 170, 210], POLE_PEAK = [214, 204, 186]
const DISC = 440 // the ground is shaded at most this many pixels across and scaled up; marks and names are drawn at full resolution
function makeGlobe(size, td) {
  const D = Math.min(size, DISC), R2 = D / 2, cv = document.createElement('canvas'); cv.width = cv.height = D
  const cg = cv.getContext('2d'), out = cg.createImageData(D, D), o = out.data, cells = new Float32Array(D * D * 4); let n = 0, last = null
  for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) { const x = (i + 0.5 - R2) / R2, y = (R2 - j - 0.5) / R2, rr = x * x + y * y; if (rr <= 1) { cells[n++] = (j * D + i) * 4; cells[n++] = x; cells[n++] = y; cells[n++] = Math.sqrt(1 - rr) } }
  const draw = (lon0, lat0, night = 0) => {
    if (last && Math.abs(last[0] - lon0) + Math.abs(last[1] - lat0) < .0015 && Math.abs(last[2] - night) < .02) return cv // she is standing still
    last = [lon0, lat0, night]
    const dim = 1 - 0.5 * night, s0 = Math.sin(lat0), c0 = Math.cos(lat0)
    for (let k = 0; k < n; k += 4) { const p = cells[k], x = cells[k + 1], y = cells[k + 2], z = cells[k + 3]
      const lat = Math.asin(Math.max(-1, Math.min(1, z * s0 + y * c0))), lon = lon0 + Math.atan2(x, z * c0 - y * s0)
      const l = (0.62 + 0.38 * z + 0.12 * Math.max(0, x * -0.4 + y * 0.6)) * dim // soft sphere shading, light from the upper left; dim at night
      if (lat > LAT1 || lat < LAT0) { const c = OLD_WORLD ? POLE : lat < 0 ? POLE_SEA : POLE_PEAK; for (let q = 0; q < 3; q++) o[p + q] = c[q] * l } else { // smooth between texels, so an enlarged map has no steps
        const u = ((((lon + Math.PI) / (2 * Math.PI)) % 1 + 1) % 1) * TW - .5, v = Math.max(0, Math.min(TH - 1.001, ((LAT1 - lat) / (LAT1 - LAT0)) * TH - .5)), i = Math.floor(u), j = v | 0, fx = u - i, fy = v - j
        const i0 = (i + TW) % TW, i1 = (i + 1) % TW, a = (j * TW + i0) * 4, b = (j * TW + i1) * 4, c = a + TW * 4, d = b + TW * 4
        for (let q = 0; q < 3; q++) o[p + q] = ((td[a + q] * (1 - fx) + td[b + q] * fx) * (1 - fy) + (td[c + q] * (1 - fx) + td[d + q] * fx) * fy) * l }
      o[p + 3] = 255 }
    cg.putImageData(out, 0, 0); return cv }
  // where a planet direction lands on the disc, in disc radii (the last number is negative round the back)
  const project = (lon, lat, lon0, lat0) => { const d = lon - lon0, z = Math.sin(lat0) * Math.sin(lat) + Math.cos(lat0) * Math.cos(lat) * Math.cos(d)
    return [Math.cos(lat) * Math.sin(d), Math.sin(lat0) * Math.cos(lat) * Math.cos(d) - Math.cos(lat0) * Math.sin(lat), z] } // right, down, toward you
  return { draw, project }
}
// place marks and names, nearest the middle of the disc largest; a name that would touch another, a mark or the rim is left out
const MARKS = [...PLACES].sort((a, b) => a.p - b.p).map(p => ({ ...p, ll: ll(p.n) })), HALTS = STATIONS.map(s => ll(s.n))
function drawPlaces(g, globe, lon, lat, D0, home) {
  const big = D0 >= 150, icon = Math.max(11, Math.min(30, D0 * .1)), font = Math.max(10, Math.min(18, D0 * .056)), k = D0 / 2
  const at = ([lo, la]) => { const [x, y, z] = globe.project(lo, la, lon, lat); return z < .05 ? null : [k + x * k, k + y * k] }, inside = (x, y, m) => Math.hypot(x - k, y - k) < k - m
  g.lineWidth = 1; for (const h of HALTS) { const q = at(h); if (!q || !inside(...q, 4)) continue; g.fillStyle = '#fff8e4'; g.strokeStyle = INK; g.beginPath(); g.arc(...q, Math.max(1.8, D0 * .013), 0, 6.28); g.fill(); g.stroke() }
  const taken = [[k - 9, k - 10, k + 9, k + 9]], seen = [], free = (b) => taken.every(t => b[2] < t[0] || b[0] > t[2] || b[3] < t[1] || b[1] > t[3])
  const mark = (m, x, y, s) => { if (m.icon) { drawIcon(g, m.icon, x, y, s); taken.push([x - s * .4, y - s * .4, x + s * .4, y + s * .4]) } seen.push([m, [x, y], s]) }
  const scale = (x, y) => icon * (.7 + .3 * (1 - Math.hypot(x - k, y - k) / k))
  if (home) { const m = { id: 'home', name: 'Home', icon: 'home' }, q = at(home), s = icon * .9
    if (q && inside(...q, icon * .6)) mark(m, ...q, scale(...q)); else { // round the back, or lost at the rim: the house sits on the rim with an arrow pointing the short way round
      const [x, y] = globe.project(home[0], home[1], lon, lat), a = Math.atan2(y, x), tip = s * .3 + 5, r = k - s * .62 - tip - 1, hx = k + Math.cos(a) * r, hy = k + Math.sin(a) * r
      g.save(); g.translate(hx, hy); g.rotate(a); g.fillStyle = '#ffd45e'; g.strokeStyle = '#6a4010'; g.lineWidth = 1.2; g.lineJoin = 'round'; g.beginPath(); g.moveTo(s * .62 + tip, 0); g.lineTo(s * .58, -s * .4); g.lineTo(s * .58, s * .4); g.closePath(); g.fill(); g.stroke(); g.restore()
      mark(m, hx, hy, s) } }
  const hb = seen.length && seen[0][1] // nothing sits on top of Home
  for (const m of MARKS) { const q = at(m.ll); if (!q || !inside(...q, icon * .45) || (hb && m.icon && Math.hypot(q[0] - hb[0], q[1] - hb[1]) < icon * .8)) continue; mark(m, ...q, m.icon ? scale(...q) : 0) }
  if (!big) return
  g.font = `600 ${font}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
  for (const [m, q, s] of seen) { const w = g.measureText(m.name).width / 2 + 1, h = font * .55, side = s * .6 + w
    // below, above, then toward the middle for a mark near the rim
    for (const [dx, dy] of m.icon ? [[0, s * .5 + h], [0, -s * .55 - h], [q[0] > k ? -side : side, 0]] : [[0, 0]]) { const x = q[0] + dx, y = q[1] + dy, b = [x - w, y - h, x + w, y + h]
      if (![[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].every(([a, c]) => inside(a, c, 2)) || !free(b)) continue
      taken.push(b); g.strokeStyle = m.water ? 'rgba(235,248,255,.8)' : 'rgba(255,248,228,.9)'; g.lineWidth = 3; g.strokeText(m.name, x, y); g.fillStyle = m.water ? '#2f6484' : INK; g.fillText(m.name, x, y); break } }
}
const phone = () => typeof document !== 'undefined' && document.documentElement.classList.contains('tp-touch')
export default function Minimap() {
  const ref = useRef(), ground = useRef(null) // the painted ground (about 1 MB), kept while the map is mounted so opening or enlarging it is instant
  const [big, setBig] = useState(false), [on, setOn] = useState(() => !phone()), [idle, setIdle] = useState(false), [size, setSize] = useState(null)
  useEffect(() => { const k = (e) => { if (e.key?.toLowerCase() !== 'm' || /input|textarea/i.test(e.target?.tagName || '') || document.querySelector('.tp-talk, .talk-open')) return; if (big) setBig(false); else setOn(v => !v) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [big])
  useEffect(() => {
    const show = () => { setOn(true); setBig(true) }
    addEventListener('tp:focus-map', show)
    return () => removeEventListener('tp:focus-map', show)
  }, [])
  // enlarged: Esc only shrinks the map (it must not also open or close a panel), and planet view puts it away
  useEffect(() => { if (!big) return; const k = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); setBig(false) } }, off = subscribeView(() => setBig(false)); addEventListener('keydown', k, true); return () => { removeEventListener('keydown', k, true); off() } }, [big])
  // Watch the canvas itself, not only the window: opened behind a full-screen panel (display:none) it has no size yet, and it must
  // paint when the panel closes. A hidden canvas reads 0 x 0, which stops the timer until it is back.
  useEffect(() => { const el = ref.current; if (!el) return; const fit = () => setSize(s => s && s[0] === el.clientWidth && s[1] === el.clientHeight ? s : [el.clientWidth, el.clientHeight]); fit(); const watch = new ResizeObserver(fit); watch.observe(el); return () => watch.disconnect() }, [on])
  useEffect(() => { if (!on || !size || !size[0]) return; const D0 = Math.min(size[0], size[1]), dpr = Math.min(2, devicePixelRatio || 1), D = Math.round(D0 * dpr), cv = ref.current; cv.width = D; cv.height = D
    const g = cv.getContext('2d'); let globe = null, t0 = performance.now()
    const tick = () => { const pad = document.querySelector('.tp-pad'); setIdle(!!(pad && pad.classList.contains('tp-idle')))
      if (!globe) { t0 = performance.now(); globe = makeGlobe(D, ground.current ||= paintGround(TW, TH).getContext('2d').getImageData(0, 0, TW, TH).data); window.__minimap = { paintedMs: +(performance.now() - t0).toFixed(1), ticks: 0 } }
      const P = window.__player, H_ = window.__home; if (!P) return
      const s = performance.now()
      const inside = H_?.inside, n = inside && window.__layout?.homeN ? window.__layout.homeN : P.n, [lon, lat] = ll(n)
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, D0, D0); g.imageSmoothingQuality = 'high'; g.drawImage(globe.draw(lon, lat, window.__game?.G?.night || 0), 0, 0, D0, D0)
      const k = D0 / 2, dot = (lo, la, fill, r) => { const [x, y, z] = globe.project(lo, la, lon, lat); if (z < .05) return; g.fillStyle = fill; g.strokeStyle = INK; g.lineWidth = 0.9; g.beginPath(); g.arc(k + x * k, k + y * k, r, 0, 6.28); g.fill(); g.stroke() }
      const L = window.__layout, focus = window.__game?.G?.pocketFocus
      const centre = focus && areaCentre(focus.area, L?.homeN)
      if (centre) paintArea(g, k, globe.project(...ll(centre), lon, lat))
      drawPlaces(g, globe, lon, lat, D0, L?.homeN && !inside ? ll(L.homeN) : null)
      const Dg = window.__dog; if (Dg?.n && !inside) { const [dl, da] = ll(Dg.n); dot(dl, da, '#c98a4b', 2.6) }
      const f = P.face && P.face.lengthSq() > 0.5 ? P.face : P.fwd, east = { x: Math.cos(lon), z: -Math.sin(lon) }, fe = f.x * east.x + f.z * east.z, fn = f.y * Math.cos(lat) - (f.x * Math.sin(lon) + f.z * Math.cos(lon))
      const a = Math.atan2(fe, fn); g.save(); g.translate(k, k); g.rotate(a); g.shadowColor = 'rgba(255,200,90,.9)'; g.shadowBlur = 6
      g.fillStyle = '#ffd45e'; g.strokeStyle = '#6a4010'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fill(); g.shadowBlur = 0; g.stroke(); g.restore()
      window.__minimap.ticks++; window.__minimap.lastMs = +(performance.now() - s).toFixed(2) }
    const id = setInterval(tick, 100); tick(); return () => clearInterval(id) }, [on, size])
  if (phone() && !on) return <PlanetNames />
  const stop = e => e.stopPropagation() // (the buttons drop focus after a click, so Space keeps jumping)
  return <>
    {on && big && <div className="mm-veil" onPointerDown={e => { stop(e); setBig(false) }} />}
    <div className={'mm-wrap' + (idle ? ' mm-idle' : '') + ((TOUCH || phone()) ? ' mm-touch' : '') + (on && big ? ' mm-big' : '')}>
      {on && <button className="mm-open" aria-label={big ? 'Shrink the map' : 'Enlarge the map'} aria-expanded={big} onPointerDown={stop} onClick={e => { e.currentTarget.blur(); setBig(v => !v) }}><canvas ref={ref} className="mm-map" aria-label="map" /></button>}{on && <span className="mm-n" aria-hidden="true">N</span>}
      <button className="mm-btn" title={big ? 'Shrink the map (M)' : 'Map (M)'} aria-label={on ? 'Close map' : 'Map'} onClick={e => { e.currentTarget.blur(); if (big) setBig(false); else setOn(v => !v) }} onPointerDown={stop}>{on ? '×' : <Icon id="map" style={{ width: '78%', height: '78%' }} />}</button>
    </div>
    <PlanetNames />
  </>
}
