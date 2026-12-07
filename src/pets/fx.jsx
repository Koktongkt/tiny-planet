// little floating effects: hearts (petting), speech bubbles ("Woof!"), dirt / water puffs
import * as THREE from 'three'
import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { canvasTex, GEO } from '../home/kit.jsx'
// Petting hearts in the same hand-inked watercolour as the UI's hearts (ui/gifts/Hearts.jsx): a rose wash pooling darker
// at the edges and along the bottom, paper grain, a slightly wobbly warm-brown ink line and a white glint. Four variants,
// each drawn from the same heart with its own wobble and wash, so a burst never shows the same stamp twice.
const HEART_SEG = [[16, 27.5], [7, 21, 2.6, 15.2, 3, 9.8], [3.4, 5.2, 6.8, 2.8, 10.4, 3], [13.2, 3.2, 15, 5.1, 16, 7.4], [17, 5.1, 18.8, 3.2, 21.6, 3], [25.2, 2.8, 28.6, 5.2, 29, 9.8], [29.4, 15.2, 25, 21, 16, 27.5]] // = HEART_D
const WASH = [['#ffa9b6', '#ee7186', '#c94a62'], ['#ffb3a8', '#f07a7a', '#c9505a'], ['#ff9fb4', '#e86a8a', '#bf4566'], ['#ffb0bd', '#f28296', '#cf5670']]
function heartPoly(seed) { // the outline sampled, then nudged by a low, smooth wobble (hand-drawn, never quite symmetric)
  const pts = []; let [x0, y0] = HEART_SEG[0]
  for (let k = 1; k < HEART_SEG.length; k++) { const [a, b, c, d, e, f] = HEART_SEG[k]
    for (let i = 0; i < 16; i++) { const t = i / 16, u = 1 - t; pts.push([u * u * u * x0 + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * e, u * u * u * y0 + 3 * u * u * t * b + 3 * u * t * t * d + t * t * t * f]) } x0 = e; y0 = f }
  return pts.map(([x, y], i) => { const a = i / pts.length * Math.PI * 2, w = 0.35 * Math.sin(a * 3 + seed * 2.1) + 0.25 * Math.sin(a * 5 + seed * 4.3); return [x + w * Math.cos(a + seed), y + w * Math.sin(a * 1.3 + seed)] })
}
const heartTex = (v) => canvasTex(128, 128, (x) => {
  const S = 3.5, ox = 64 - 16 * S, oy = 64 - 15.5 * S, P = heartPoly(v + 1), path = new Path2D()
  P.forEach(([px, py], i) => (i ? path.lineTo : path.moveTo).call(path, ox + px * S, oy + py * S)); path.closePath()
  const [c0, c1, c2] = WASH[v % WASH.length]
  x.save(); x.clip(path)
  const g = x.createRadialGradient(ox + 12 * S, oy + 10 * S, 4, ox + 16 * S, oy + 14 * S, 19 * S); g.addColorStop(0, c0); g.addColorStop(0.55, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, 128, 128)
  x.globalAlpha = 0.28; x.fillStyle = c2; x.beginPath(); x.moveTo(ox, oy + 18 * S); x.quadraticCurveTo(ox + 9 * S, oy + (15 + v % 2) * S, ox + 16 * S, oy + 19 * S); x.quadraticCurveTo(ox + 24 * S, oy + 22 * S, ox + 32 * S, oy + 17 * S); x.lineTo(128, 128); x.lineTo(0, 128); x.fill() // the wash settles along the bottom
  x.globalAlpha = 0.32; x.strokeStyle = c2; x.lineWidth = 9; x.filter = 'blur(2px)'; x.stroke(path); x.filter = 'none' // pigment pools at the rim
  let r = 9301 + v * 77; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647 // paper grain
  for (let i = 0; i < 900; i++) { x.globalAlpha = 0.05 + rnd() * 0.08; x.fillStyle = rnd() < 0.5 ? '#ffffff' : '#7a2e3e'; x.fillRect(rnd() * 128, rnd() * 128, 1.5, 1.5) }
  x.restore(); x.globalAlpha = 1
  x.strokeStyle = '#4a3a35'; x.lineJoin = 'round'; x.lineWidth = 5; x.stroke(path) // warm ink, as the world's outlines
  x.globalAlpha = 0.35; x.lineWidth = 2; x.save(); x.translate(0.8, -0.6); x.stroke(path); x.restore(); x.globalAlpha = 1 // a second, offset pass: the line looks drawn, not traced
  x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineCap = 'round'; x.lineWidth = 4.5; x.beginPath(); x.moveTo(ox + 8 * S, oy + 9.5 * S); x.quadraticCurveTo(ox + 9 * S, oy + 6.6 * S, ox + 12.5 * S, oy + 6.4 * S); x.stroke()
  x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(ox + 7.6 * S, oy + 12 * S, 2.4, 0, 7); x.fill()
})
let HT = null
export const heartTextures = () => (HT = HT || [0, 1, 2, 3].map(heartTex)) // (also the studio / probes)
const easeBack = (k) => { const c = 2.2; k -= 1; return 1 + (c + 1) * k * k * k + c * k * k } // pops a touch past full size, settles
/** release up to n hearts, staggered, fanned left and right, each its own size, wash, drift and sway */
export function burst(g, n = 4) { if (!g) return; const s = g.userData.slots
  for (let i = 0; i < n; i++) { const k = s.findIndex(x => x.t >= 1); if (k < 0) return; const side = (i % 2 ? 1 : -1) * (0.3 + Math.random() * 0.7)
    Object.assign(s[k], { t: -i * (0.16 + Math.random() * 0.1), x: side * 0.045, z: (Math.random() - 0.5) * 0.05, dx: side * 0.085, w: Math.random() * 6, sz: 0.75 + Math.random() * 0.4, tilt: -side * 0.25, v: (Math.random() * 4) | 0, life: 1.5 + Math.random() * 0.5 }) } }
export function Hearts({ gref, y = 0.2, size = 0.11 }) {
  const mats = useMemo(() => { heartTextures(); return [...Array(8)].map(() => new THREE.SpriteMaterial({ map: HT[0], transparent: true, depthWrite: false, toneMapped: false })) }, [])
  const g = useRef(), slots = useMemo(() => mats.map(() => ({ t: 1, x: 0, z: 0, dx: 0, w: 0, sz: 1, tilt: 0, v: 0, life: 1.6 })), [])
  useFrame((_, dt) => { const G = g.current; if (!G) return; G.userData.slots = slots; if (gref) gref.current = G; dt = Math.min(dt, 0.05) // a hitch must not skip the whole float
    G.children.forEach((sp, i) => { const s = slots[i]; if (s.t < 1) s.t += dt / s.life; const k = Math.max(0, s.t); sp.visible = s.t >= 0 && s.t < 1; if (!sp.visible) return
      const m = sp.material; if (m.map !== HT[s.v]) { m.map = HT[s.v]; m.needsUpdate = true }
      const rise = 1 - (1 - k) * (1 - k) // quick lift that slows as it floats away
      sp.position.set(s.x + s.dx * rise + Math.sin(k * 5 + s.w) * 0.014 * k, y + rise * 0.2, s.z)
      const pop = easeBack(Math.min(1, k * 5)), out = k > 0.7 ? 1 - (k - 0.7) / 0.3 * 0.35 : 1, sc = size * s.sz * pop * out
      sp.scale.set(sc * (1 + Math.sin(k * 14 + s.w) * 0.04), sc * (1 - Math.sin(k * 14 + s.w) * 0.04), 1) // a soft wobble, like it's light as paper
      m.rotation = s.tilt * (1 - k) + Math.sin(k * 6 + s.w) * 0.18; m.opacity = k < 0.6 ? 1 : 1 - ((k - 0.6) / 0.4) ** 1.5 }) })
  return <group ref={g} userData={{ slots }}>{mats.map((m, i) => <sprite key={i} material={m} visible={false} renderOrder={3} />)}</group>
}
const bubbleTex = (txt) => canvasTex(256, 128, (x) => { x.fillStyle = '#fffaf0'; x.strokeStyle = '#4a3a35'; x.lineWidth = 6; x.beginPath(); x.ellipse(128, 56, 110, 46, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(70, 92); x.lineTo(56, 124); x.lineTo(100, 98); x.fill(); x.stroke(); x.fillStyle = '#fffaf0'; x.fillRect(66, 86, 40, 12); x.fillStyle = '#5a3a24'; x.font = '600 54px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 58) })
export function Bubble({ bref, text = 'Woof!', scale = 1 }) {
  const m = useMemo(() => new THREE.SpriteMaterial({ map: bubbleTex(text), transparent: true, depthWrite: false }), [])
  return <sprite ref={bref} material={m} visible={false} scale={[0.22 * scale, 0.11 * scale, 1]} />
}
// puffs: dirt (dig) or droplets (splash)
export function Puffs({ pref, color = '#a8835a', n = 10 }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }), [])
  const g = useRef(), P = useMemo(() => [...Array(n)].map(() => ({ t: 1, v: new THREE.Vector3(), p: new THREE.Vector3() })), [])
  useFrame((_, dt) => { const G = g.current; if (!G) return; if (pref) pref.current = { emit: (k = 3, up = 0.6, spread = 0.4, o) => { for (let i = 0; i < k; i++) { const s = P.find(s => s.t >= 1); if (!s) return; s.t = 0; s.p.set(o ? o[0] : 0, o ? o[1] : 0.02, o ? o[2] : 0); s.v.set((Math.random() - 0.5) * spread, up * (0.6 + Math.random() * 0.6), (Math.random() - 0.5) * spread - (o ? 0 : 0.2)) } } }
    G.children.forEach((c, i) => { const s = P[i]; if (s.t < 1) { s.t += dt / 0.7; s.v.y -= 2.2 * dt; s.p.addScaledVector(s.v, dt) } c.visible = s.t < 1; c.position.copy(s.p); c.scale.setScalar(0.012 * (1 - s.t * 0.5)) }); mat.opacity = 0.9 })
  return <group ref={g}>{P.map((_, i) => <mesh key={i} geometry={GEO.sphL} material={mat} visible={false} />)}</group>
}
