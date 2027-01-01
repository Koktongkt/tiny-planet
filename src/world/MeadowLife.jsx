import { hopperLength as HOP_LEN } from '../animals/profiles.js'
import { insectHeight } from '../animals/encounters.js'
// Things to do in the meadow (KT, Dec 2026; layout in world/meadowLayout.js). A lazy chunk beside the grass:
//  - twinkles over the meadow's gathering spots, so what grows hidden in the tall grass can be found from across the field
//  - fireflies drifting over the grass at dusk and night, more of them on calm nights (the shared wind clock)
//  - a kite on its stake on the rise: fly it by moving (back away to lift it, sideways to swoop), loop it, reel it in
//    (her pose and spool: art/chibi/meadowTools.js; her stepping while she flies it: App.jsx stepPlayer, window.__kiteMove)
//  - soft hollows pressed into the grass where she lies back and watches the sky (camera shots: App.jsx SHOTS)
//  - the mill bench (the square's market-bench prop; the seat itself is in game/World.jsx's seat list)
//  - grasshoppers and butterflies startled out of the grass as she walks through; when one settles, catch it in the
//    net, have a look, and let it go
// Prompts go through game/near.js (World.jsx's proximity loop). Every visual is instanced or a single mesh; nothing
// casts shadows; no lights (the glows are basic materials).
import { BUTTERFLY_SPAN as BF_SPAN } from '../butterflies.js'
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { R, height, place, pathDir, distToCurve } from '../world.js'
import { T, toon, glow, planetRef } from '../common.jsx'
import { makeProp } from '../props/kit.js'
import '../props/items/marketBench.js'
import { meadowGust, kiteTension } from './meadowBloom.js'
import { awakening, awaken, pulseDuration } from './meadowWeather.js'
import { wind } from './wind.js'
import { addSwarm } from './liveFlies.js'
import { mulberry32 } from './scatter.js'
import { ACT, startAct } from '../act.js'
import { NEAR } from '../game/near.js'
import { G, available, emit, toast } from '../game/store.js'
import { noteInsect } from '../collections/insects.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { WIND_COMPASS, MEADOW_C, FIELD_R, GRASS_H, ROAD_VERGE, WIND_DIR, WIND_SIDE, MILL_BENCH, HOLLOWS, RIDGE_REST, KITE_STAKE, inField } from './meadowLayout.js'

const INK = '#4a3a35'
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const posOf = (n, lift = 0, out = new THREE.Vector3()) => out.copy(n).normalize().multiplyScalar(R + height(n) + lift)
const vcol = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g }
const merge = (parts) => { let n = 0; for (const p of parts) n += p.attributes.position.count; const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0
  for (const p of parts) { pos.set(p.attributes.position.array, o * 3); col.set(p.attributes.color.array, o * 3); o += p.attributes.position.count }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g }
const VC = () => toon('#ffffff', { vertexColors: true })
const HULL = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _o = new THREE.Object3D(), _s = new THREE.Vector3()
const herLocal = (P, out) => posOf(P.n, P.h || 0, out)
/** a tangent frame at n: (x, up, z) with z along d */
function frame(n, d, out = _m) { const up = _a.copy(n).normalize(), z = _b.copy(d).projectOnPlane(up).normalize(), x = _c.crossVectors(up, z); return out.makeBasis(x, up, z) }
// under the tall grass (not on the road's short verges)
const inGrass = (n) => inField(n, -0.02) && distToCurve(n, pathDir, 400) >= ROAD_VERGE / R

// ---------- twinkles over the gathering spots in the field ----------
const TW_N = 32, TW_GEO = (() => { const g = new THREE.OctahedronGeometry(1, 0); g.scale(0.7, 1.4, 0.7); return g })()
function Twinkles({ P }) {
  const ref = useRef(), mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }), [])
  React.useLayoutEffect(() => () => mat.dispose(), [mat])
  useFrame(({ clock }) => {
    const m = ref.current, L = window.__game?.L; if (!m) return
    if (!L || !P) { m.count = 0; return }
    const t = clock.elapsedTime, me = herLocal(P, _d), night = T.night > 0.5; let k = 0
    for (const sp of L.spots) {
      if (k >= TW_N) break
      if (sp.zone !== 'meadow' || sp.forage !== undefined || sp.item === 'firefly' || sp.water) continue
      if (!available(sp.id) || (sp.night && !night) || sp.pos.distanceTo(me) > 7 || sp.pos.distanceTo(me) < 0.35) continue
      const tw = 0.5 + 0.5 * Math.sin(t * 2.6 + sp.spin * 5), s = 0.011 + 0.01 * tw * tw
      _o.position.copy(sp.pos).addScaledVector(_n.copy(sp.n).normalize(), GRASS_H * 1.25 + 0.025 * Math.sin(t * 1.4 + sp.spin))
      _o.quaternion.setFromUnitVectors(_a.set(0, 1, 0), _n); _o.rotateY(t * 1.5 + sp.spin); _o.scale.setScalar(s); _o.updateMatrix(); m.setMatrixAt(k++, _o.matrix)
    }
    m.count = k; m.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[TW_GEO, mat, TW_N]} frustumCulled={false} renderOrder={5} />
}

// ---------- fireflies over the grass ----------
const FF_N = 64
const FLIES = (() => { const r = mulberry32(912611), out = []
  while (out.length < FF_N) { const d = Math.sqrt(r()) * FIELD_R * 0.95, b = r() * Math.PI * 2
    const n = MEADOW_C.clone().multiplyScalar(Math.cos(d)).addScaledVector(WIND_DIR.clone().multiplyScalar(Math.cos(b)).addScaledVector(WIND_SIDE, Math.sin(b)), Math.sin(d)).normalize()
    out.push({ n, base: posOf(n), ph: r() * 100, sp: 0.6 + r() * 0.8, h: 0.12 + r() * 0.3, rank: r() }) }
  return out })()
const FF_GEO = new THREE.SphereGeometry(1, 8, 6)
const airborne = { on: 0, shown: 0, t: 0, caught: new Set() }
/** where fly f is, and its glow (-1: resting tonight, or caught) */
function flyAt(f, out) {
  const { on, shown, t, caught } = airborne
  if (on < 0.01 || f.rank > shown || caught.has(f)) return -1
  const u = t * 0.22 * f.sp + f.ph
  _n.copy(f.n); const x = _a.copy(WIND_SIDE).projectOnPlane(_n).normalize(), z = _b.crossVectors(x, _n)
  out.copy(f.base).addScaledVector(x, Math.sin(u) * 0.35 + Math.sin(u * 2.3) * 0.08).addScaledVector(z, Math.cos(u * 0.8) * 0.3).addScaledVector(_n, f.h + 0.08 * Math.sin(u * 1.7))
  return Math.max(0, Math.sin(t * 1.25 * f.sp + f.ph * 7)) ** 3 * on
}
function Fireflies() {
  const core = useRef(), halo = useRef()
  const mats = useMemo(() => ({ core: glow('#f2ff8a'), halo: new THREE.MeshBasicMaterial({ color: '#e8ff9a', transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }) }), [])
  React.useLayoutEffect(() => () => mats.halo.dispose(), [mats])
  useEffect(() => {
    const leave = addSwarm({ size: FF_N, at: (i, out) => flyAt(FLIES[i], out), hide(i, hidden) { airborne.caught[hidden ? 'add' : 'delete'](FLIES[i]) } })
    return () => { leave(); airborne.on = 0 }
  }, [])
  useFrame(({ clock }) => {
    const c = core.current, h = halo.current; if (!c || !h) return
    const on = airborne.on = sst(0.3, 0.65, Math.max(T.night, T.dusk * 0.6)); if (on < 0.01) { c.visible = h.visible = false; return }
    c.visible = h.visible = true
    const calm = 0.5 + 0.5 * Math.sin(wind.time.value * 0.021 + 1.3); airborne.t = clock.elapsedTime; airborne.shown = 0.4 + 0.6 * calm // calmer nights: more of them
    let k = 0
    for (const f of FLIES) {
      const blink = flyAt(f, _o.position)
      if (blink < 0.02) continue
      _o.quaternion.identity(); _o.scale.setScalar(0.012 * blink); _o.updateMatrix(); c.setMatrixAt(k, _o.matrix)
      _o.scale.setScalar(0.045 * blink); _o.updateMatrix(); h.setMatrixAt(k, _o.matrix); k++
    }
    c.count = h.count = k; c.instanceMatrix.needsUpdate = h.instanceMatrix.needsUpdate = true
  })
  return <><instancedMesh ref={core} args={[FF_GEO, mats.core, FF_N]} frustumCulled={false} /><instancedMesh ref={halo} args={[FF_GEO, mats.halo, FF_N]} frustumCulled={false} renderOrder={4} /></>
}

// ---------- the kite ----------
const KW = 0.17, KH = 0.24 // the kite's half span and height (world units)
const KITE_GEO = (() => { // a diamond sail in four panels with cross spars, facing +z, its bridle point at the origin
  const tri = (a, b, c, hex) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3)); return vcol(g, hex) }
  const top = [0, KH * 0.62, 0], bot = [0, -KH * 0.38 - KH * 0.62, 0], l = [-KW, 0, 0], r = [KW, 0, 0], mid = [0, 0, 0.01]
  const spar = (a, b) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), g = new THREE.CylinderGeometry(0.004, 0.004, v.length(), 5); g.rotateZ(Math.atan2(-v.x, v.y)); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.012); return vcol(g, '#8a5a3c') }
  const badge = [-.017,.017].flatMap(z=>[
    tri([0,.062,z],[-.05,0,z],[.05,0,z],'#f7b73e'),
    tri([-.05,0,z],[0,-.077,z],[.05,0,z],'#f7b73e')
  ])
  return merge([...badge,tri(top, l, mid, '#d95137'), tri(top, mid, r, '#ffebba'), tri(l, bot, mid, '#ffebba'), tri(mid, bot, r, '#36988f'), spar(top, bot), spar(l, r),spar(top,bot).translate(0,0,-.024),spar(l,r).translate(0,0,-.024)])
})()
const KITE_INK = (() => { // the ink edge: a thin frame round the diamond (both faces), so the sail shows from behind too
  const D = (s) => [[0, KH * 0.62 * s], [-KW * s, 0], [0, -KH * s], [KW * s, 0]], o = D(1.1), i = D(0.97), p = []
  for (let k = 0; k < 4; k++) { const a = o[k], b = o[(k + 1) % 4], c = i[(k + 1) % 4], d = i[k]; p.push(a[0], a[1], 0, b[0], b[1], 0, c[0], c[1], 0, a[0], a[1], 0, c[0], c[1], 0, d[0], d[1], 0) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g })()
const BOW_GEO = (() => { const g = new THREE.ConeGeometry(0.018, 0.03, 4); g.rotateZ(Math.PI / 2); const h = g.clone(); h.rotateZ(Math.PI); return merge([vcol(g, '#d9503f'), vcol(h, '#388c83')]) })()
const STAKE_GEO = (() => { const g = new THREE.CylinderGeometry(0.012, 0.015, 0.3, 6); g.translate(0, 0.15, 0); const k = new THREE.SphereGeometry(0.02, 8, 6); k.translate(0, 0.3, 0); return merge([vcol(g, '#a8744c'), vcol(k, '#8a5a3c')]) })()
const KITE = { on: false, L: 0, Lt: 0, el: 0.75, az: 0, azV: 0, loop: -1, low: false, hand: new THREE.Vector3(), pos: new THREE.Vector3(), prev: new THREE.Vector3(), vel: new THREE.Vector3(), face: new THREE.Vector3() }
const _hz = new THREE.Vector3()
const KITE_MAX = 6, KITE_START = 2.2, KITE_WALK = 0.55 // line (world units), her pace while flying it
// KT: fly it by moving. She keeps facing the kite and steps any way: backing away pulls it up and lets out line, walking
// toward it lets it sink (into the grass if she keeps on; back away again to lift it), stepping sideways swoops it across
// the sky. E loops it; F reels it in.
function stopKite() { if (!KITE.on) return; KITE.on = false; KITE.loop = -1; window.__camShot = null; window.__kiteMove = null; window.__kitePull = 0; window.__kiteLoop = 0
  if (ACT.kind === 'kite') { const e = (performance.now() - ACT.t0) / 1000; ACT.dur = e + 0.45; ACT.lock = 0 } }
function Kite({ P }) {
  const kite = useRef(), ink = useRef(), bows = useRef(), line = useRef(), stake = useRef()
  const mats = useMemo(() => ({ body: VC(), sail:toon('#ffffff',{vertexColors:true,emissive:'#5b422c',emissiveIntensity:.24}), ink: new THREE.MeshBasicMaterial({ color: INK, side: THREE.DoubleSide }), line: new THREE.LineBasicMaterial({ color: INK }) }), [])
  const lineGeo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3)); return g }, [])
  const rest = useMemo(() => { const p = place(KITE_STAKE, 0, 0.7); const pos = p.pos.clone().addScaledVector(KITE_STAKE, 0.205), q = p.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35, 0, 0.15))); return { stake: p, pos, q } }, [])
  const tail = useMemo(() => [...Array(4)].map(() => new THREE.Vector3()), [])
  useEffect(() => {
    const f = (ctx) => {
      const { consider, pp } = ctx, sPos = posOf(KITE_STAKE, 0, _s)
      if (KITE.on) {
        if (ACT.kind !== 'kite' || P.target) { stopKite(); return }
        if (!inField(P.n, 0.03)) { stopKite(); toast('The kite needs the open meadow: reeled in.', 'fluff', 2400); return }
        const at = atPlanet(KITE.hand.clone(), 0.06) // the bubble sits on her hands, where the line meets her
        const canLoop = KITE.loop < 0 && KITE.el > 0.45 && KITE.L > 2
        consider({ kind: 'ext', id: 'kite-' + (canLoop ? 'loop' : 'hold'), icon: 'fluff', verb: canLoop ? 'Loop' : 'Back away', name: canLoop ? 'the kite' : 'to lift it', at,
          alt: { verb: 'Reel in', icon: 'fluff', act: stopKite }, act: () => { if (canLoop) KITE.loop = 0 } }, 0, 1)
        return
      }
      const d = pp.distanceTo(sPos); if (d > 0.6 || KITE.L > 0.05) return
      consider({ kind: 'ext', id: 'kite-fly', icon: 'fluff', verb: 'Fly', name: 'the kite', at: atPlanet(sPos, 0.32),
        act: () => { P.target = null; const f2 = WIND_DIR.clone().projectOnPlane(P.n).normalize(); P.fwd.copy(f2); if (P.face) P.face.copy(f2) // she faces downwind, the kite rises ahead of her
          startAct('kite', { item: 'kite', dur: 1e6, lock: 0, ease: 0.45, sound: false }); KITE.on = true; KITE.Lt = KITE_START; KITE.el = 0.75; KITE.az = KITE.azV = 0; KITE.loop = -1; KITE.low = false
          KITE.face.copy(f2); KITE.prev.copy(P.n); window.__kiteMove = { face: KITE.face, speed: KITE_WALK }
          window.__camBehind?.(); window.__camShot = 'kite' } }, d, 0.6) // camera behind her, looking out past her at the kite
    }
    NEAR.add(f); return () => { NEAR.delete(f); stopKite() }
  }, [P])
  useFrame(({ clock }, dt) => {
    dt = Math.min(dt, 0.05); const k = kite.current; if (!k || !P) return
    const t = clock.elapsedTime
    // her hand: the spool in her fist (world space from her rig), back into planet space
    const pg = planetRef.current
    const child=!KITE.on&&window.meadowLife?.company.guest('kite')?.kite
    if(child){KITE.hand.copy(child).multiplyScalar(R+height(child)+.22);KITE.az=.24*Math.sin(t*2)}
    else if (window.__herKiteOn && pg) KITE.hand.copy(window.__herKiteHand).applyMatrix4(_m.copy(pg.matrixWorld).invert())
    else herLocal(P, KITE.hand).addScaledVector(_n.copy(P.n).normalize(), 0.24)
    const up = _n.copy(KITE.hand).normalize(), down = _a.copy(WIND_DIR).projectOnPlane(up).normalize(), side = _b.crossVectors(up, down)
    // how she moves against the kite: away pulls (+), toward slackens (-); across swoops it sideways
    KITE.vel.copy(P.n).sub(KITE.prev).multiplyScalar(R / Math.max(dt, 1e-4)); KITE.prev.copy(P.n)
    if (KITE.vel.length() > 3) KITE.vel.set(0, 0, 0) // a teleport, not a step
    const toKite = _d.copy(KITE.pos).sub(KITE.hand).projectOnPlane(up); if (toKite.lengthSq() < 1e-6) toKite.copy(down); toKite.normalize()
    const pull = KITE.on ? -KITE.vel.dot(toKite) / KITE_WALK / 0.88 : 0, lat = KITE.on ? KITE.vel.dot(_c.crossVectors(up, toKite)) / KITE_WALK / 0.88 : 0
    // the breeze: the same travelling gust band that rolls across the grass lifts the kite higher as it passes
    const along = KITE.hand.dot(WIND_DIR), across = KITE.hand.dot(WIND_SIDE), tw = wind.time.value
    const band = meadowGust(along,across,tw)
    if (KITE.on) {
      if (pull > 0.2) KITE.Lt = Math.min(KITE_MAX, KITE.Lt + pull * dt * 0.9) // backing away lets the line run out
      const elT = Math.max(0.02, 0.62 + 0.18 * band + 0.32 * Math.max(0, pull) - 0.75 * Math.max(0, -pull) - 0.3 * Math.abs(KITE.az))
      KITE.el += (elT - KITE.el) * Math.min(1, dt * (elT < KITE.el ? 0.55 : 1.1)) // sinks slowly, climbs on a pull
      KITE.azV += (-lat * 1.1 - KITE.azV) * Math.min(1, dt * 2.5); KITE.az = Math.max(-1.1, Math.min(1.1, KITE.az + KITE.azV * dt - KITE.az * dt * 0.18)) // sideways steps swoop it; the breeze brings it back downwind
      const low = KITE.el < 0.12; if (low && !KITE.low) toast('The kite dipped into the grass. Back away to lift it.', 'fluff', 2600); KITE.low = low
      if (KITE.loop >= 0) { KITE.loop += dt / 1.5; if (KITE.loop >= 1) KITE.loop = -1 }
      window.__kitePull = Math.max(-1, Math.min(1, pull)); window.__kiteLoop = KITE.loop >= 0 ? Math.sin(Math.PI * KITE.loop) : 0
    }
    KITE.L += (Math.max(0, KITE.on ? KITE.Lt : child ? 1.46 : 0) - KITE.L) * Math.min(1, dt * (KITE.on ? 0.7 : 1.6))
    const flying = KITE.L > 0.08
    stake.current.visible = true
    if (!flying) { // resting against its stake
      k.position.copy(rest.pos); k.quaternion.copy(rest.q); k.scale.setScalar(0.85); line.current.visible = false; bows.current.count = 0
      return
    }
    // where the kite sits: the line's length out at its elevation, swung across the wind by az, wobbling in the breeze
    const el = KITE.el + 0.04 * Math.sin(t * 0.9), sway = Math.sin(t * 0.7) * 0.12 + Math.sin(tw * 1.9) * (.05+.07*band), az = KITE.az + sway * 0.4
    const hz = _hz.copy(down).multiplyScalar(Math.cos(az)).addScaledVector(side, Math.sin(az))
    KITE.pos.copy(KITE.hand).addScaledVector(up, Math.sin(el) * KITE.L).addScaledVector(hz, Math.cos(el) * KITE.L)
    const gH = R + height(_s.copy(KITE.pos).normalize()) + GRASS_H * 0.6; if (KITE.pos.length() < gH) KITE.pos.setLength(gH) // rests on the grass, never in the ground
    if (KITE.loop >= 0) { const a = KITE.loop * Math.PI * 2, r = 0.16 * KITE.L; KITE.pos.addScaledVector(side, Math.sin(a) * r * (KITE.azV >= 0 ? 1 : -1)).addScaledVector(up, (1 - Math.cos(a)) * r) }
    if (kiteTension(KITE,tw,pull,band)) window.__tpAudio?.fx?.('kite_cloth',{source:KITE.pos,range:7,vol:.65})
    k.position.copy(KITE.pos); k.scale.setScalar(1)
    // facing back down the line toward her, banking into its swoops (and round the loop); flat on the grass when down
    const back = _c.copy(KITE.hand).sub(KITE.pos).normalize(), kup = _d.copy(up).projectOnPlane(back).normalize()
    _m.makeBasis(_s.crossVectors(kup, back), kup, back); k.quaternion.setFromRotationMatrix(_m); k.rotateZ(sway * 0.4 - KITE.azV * 0.5 + (KITE.loop >= 0 ? KITE.loop * Math.PI * 2 : 0))
    if (KITE.el < 0.12) k.rotateX(-1.2 * (1 - KITE.el / 0.12))
    // the line, sagging a little toward the ground (more when slack)
    const sag = 0.06 * (1 - 0.6 * band) * (1 + 1.5 * Math.max(0, -(window.__kitePull || 0)))
    const arr = lineGeo.attributes.position.array
    for (let i = 0; i < 16; i++) { const q = i / 15; _c.copy(KITE.hand).lerp(KITE.pos, q).addScaledVector(up, -Math.sin(Math.PI * q) * sag * KITE.L); arr[i * 3] = _c.x; arr[i * 3 + 1] = _c.y; arr[i * 3 + 2] = _c.z }
    lineGeo.attributes.position.needsUpdate = true; lineGeo.computeBoundingSphere(); line.current.visible = true
    // the tail: four bows trailing downwind and below the kite, snaking
    const bw = bows.current; let prev = KITE.pos
    _q.copy(k.quaternion)
    for (let i = 0; i < 4; i++) { const p = tail[i]; p.copy(prev).addScaledVector(up, -.075+.018*band).addScaledVector(hz, .035+.022*band).addScaledVector(side, Math.sin(tw * 4 - i * 0.9) * (.022+.021*band) - KITE.azV * 0.02); prev = p
      _o.position.copy(p); _o.quaternion.copy(_q); _o.rotateZ(Math.sin(tw * 4 - i) * (.42+.38*band)); _o.scale.setScalar(1); _o.updateMatrix(); bw.setMatrixAt(i, _o.matrix) }
    bw.count = 4; bw.instanceMatrix.needsUpdate = true
    // she turns to keep facing it
    if (KITE.on) KITE.face.copy(KITE.pos).sub(posOf(P.n, 0, _s)).projectOnPlane(P.n).normalize()
  })
  return <>
    <group ref={stake} position={rest.stake.pos} quaternion={rest.stake.q}><mesh geometry={STAKE_GEO} material={mats.body} /><mesh geometry={STAKE_GEO} material={HULL} scale={[1.25, 1.02, 1.25]} /></group>
    <group ref={kite}><mesh geometry={KITE_GEO} material={mats.sail} /><mesh geometry={KITE_INK} material={mats.ink} /></group>
    <instancedMesh ref={bows} args={[BOW_GEO, mats.body, 4]} frustumCulled={false} />
    <line ref={line} geometry={lineGeo} material={mats.line} frustumCulled={false} visible={false} />
  </>
}

// ---------- lying in the grass ----------
const REST = { on: false, i: -1 }
function getUp() { if (!REST.on) return; REST.on = false; window.__herRest = null; window.__camShot = null }
function useHollows(P) {
  useEffect(() => {
    const f = ({ consider, pp }) => {
      if (REST.on) {
        if ((P.move || 0) > 0.05 || P.target || ACT.kind) { getUp(); return }
        consider({ kind: 'ext', id: 'hollow-up', icon: 'boots', verb: 'Get up', name: '', at: atPlanet(herLocal(P, _c), 0.3), act: getUp }, 0, 1)
        return
      }
      const seal=posOf(WIND_COMPASS.n,.025,_s)
      const distance=pp.distanceTo(seal)
      if(distance<.68 && !ACT.kind && P.h<.05 && wind.time.value-awakening.start>=pulseDuration){
        consider({kind:'ext',id:'wind-awaken',icon:'hand',verb:'Awaken',name:'the Wind Compass',
          at:atPlanet(seal.clone(),.16),act:()=>{
            if(!awaken(wind.time.value))return
            P.target=null
            window.__tpAudio?.fx?.('wind_compass',{source:WIND_COMPASS.n,range:3.5})
          }},distance,.68)
      }
      HOLLOWS.forEach((h, i) => { const hp = posOf(h, 0, _s), d = pp.distanceTo(hp); if (d > 0.55 || (P.h || 0) > 0.05) return
        consider({ kind: 'ext', id: 'hollow-' + i, icon: 'leaf', verb: 'Lie down', name: h===RIDGE_REST ? 'on Sunset Ridge' : 'in the grass', at: atPlanet(hp, 0.18),
          act: () => { P.target = null; P.n.copy(h); const f2 = WIND_DIR.clone().negate().projectOnPlane(h).normalize(); P.fwd.copy(f2); if (P.face) P.face.copy(f2); P.move = 0
            REST.on = true; REST.i = i; window.__herRest = 'lie'; window.__camBehind?.(); window.__camShot = 'lie' } }, d, 0.55) })
    }
    NEAR.add(f); return () => { NEAR.delete(f); getUp() }
  }, [P])
}

// ---------- critters startled out of the grass ----------
const CR_N = 4
// sizes in world units (she is 0.43 tall). KT: the first ones (0.13 long, 0.17 across) were far too big; hidden in the
// grass is fine, they show when they hop or settle on the grass tops

// the grasshopper, modelled at body length 1 (+z forward, feet at y 0): long body, big head and eyes, folded wings,
// the big angled hind legs, thin front legs and long swept-back antennae. Ink hulls on the chunky parts only.
const ell = (x, y, z, rx, ry, rz, hex, rot) => { const g = new THREE.SphereGeometry(1, 12, 9); g.scale(rx, ry, rz); if (rot) g.rotateX(rot); g.translate(x, y, z); return vcol(g, hex) }
const rod = (a, b, r, hex) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), v = B.clone().sub(A), g = new THREE.CylinderGeometry(r * 0.8, r, v.length(), 6)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return vcol(g, hex) }
const HOP = (() => {
  const G = '#8cc454', GD = '#5f9440', GL = '#b5dc78', EYE = '#3a2e2a', cel = [], ink = [], P = (part, hull) => { cel.push(part); if (hull) ink.push(hull) }
  const blob = (x, y, z, rx, ry, rz, hex, rot) => P(ell(x, y, z, rx, ry, rz, hex, rot), ell(x, y, z, rx + 0.025, ry + 0.025, rz + 0.025, INK, rot))
  blob(0, 0.22, -0.16, 0.11, 0.11, 0.34, G, 0.08) // abdomen, tapering back
  blob(0, 0.26, 0.17, 0.13, 0.15, 0.15, G) // thorax (the saddle)
  blob(0, 0.31, 0.36, 0.12, 0.16, 0.12, GL, -0.35) // head, nodding forward
  P(ell(0, 0.31, -0.1, 0.1, 0.035, 0.4, GD, 0.06)) // folded wings along the back
  for (const sd of [1, -1]) {
    P(ell(sd * 0.085, 0.37, 0.41, 0.055, 0.065, 0.055, EYE)); P(ell(sd * 0.1, 0.395, 0.435, 0.018, 0.018, 0.018, '#ffffff'))
    P(rod([sd * 0.05, 0.44, 0.42], [sd * 0.16, 0.66, 0.2], 0.012, GD)); P(rod([sd * 0.16, 0.66, 0.2], [sd * 0.22, 0.7, -0.08], 0.009, GD)) // antennae
    const hip = [sd * 0.1, 0.2, 0.08], knee = [sd * 0.17, 0.46, -0.36], foot = [sd * 0.2, 0.0, -0.22]
    const fm = new THREE.Vector3(...knee).sub(new THREE.Vector3(...hip)), mid = new THREE.Vector3(...hip).add(new THREE.Vector3(...knee)).multiplyScalar(0.5)
    const thigh = (pad, hex) => { const g = new THREE.SphereGeometry(1, 10, 8); g.scale(0.06 + pad, 0.08 + pad, fm.length() / 2 + pad); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), fm.clone().normalize())); g.translate(mid.x, mid.y, mid.z); return vcol(g, hex) }
    P(thigh(0, G), thigh(0.025, INK)); P(rod(knee, foot, 0.022, GD)) // the big hind leg: thigh up and back, shin down
    P(rod([sd * 0.08, 0.18, 0.24], [sd * 0.2, 0, 0.34], 0.016, GD)); P(rod([sd * 0.09, 0.18, 0.12], [sd * 0.21, 0, 0.06], 0.016, GD)) // front and middle legs
  }
  return { cel: merge(cel), ink: merge(ink) } })()
// a butterfly's wing pair half (the other side is mirrored), at wingspan 1, plus its little dark body
const WING_GEO = (() => { const g = new THREE.CircleGeometry(0.235, 12); g.scale(1, 1.06, 1); g.translate(0.265, 0.05, 0); g.rotateX(-Math.PI / 2); const h = new THREE.CircleGeometry(0.127, 10); h.translate(0.15, -0.145, 0); h.rotateX(-Math.PI / 2)
  return merge([vcol(g, '#f6c8b0'), vcol(h, '#ffd36e')]) })()
const BF_BODY = merge([ell(0, 0.01, 0, 0.035, 0.035, 0.26, '#5a4038'), rod([0.02, 0.02, 0.22], [0.1, 0.06, 0.42], 0.008, '#5a4038'), rod([-0.02, 0.02, 0.22], [-0.1, 0.06, 0.42], 0.008, '#5a4038')])
const CRIT = Array.from({ length: CR_N }, () => ({ kind: null, s: 'off', t: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), n: new THREE.Vector3(), dir: new THREE.Vector3(), hops: 0, pos: new THREE.Vector3(), h: 0 }))
let critCool = 2
function launch(c, P, away) { // a hop (or flight) away from her
  const n = c.n; c.from.copy(n); const a = away ? _a.copy(n).sub(P.n).projectOnPlane(n).normalize() : _a.copy(c.dir)
  if (a.lengthSq() < 1e-6) a.copy(P.fwd); a.applyAxisAngle(n, (Math.random() - 0.5) * 1.2)
  c.dir.copy(a); const len = (c.kind === 'hopper' ? 0.3 + Math.random() * 0.2 : 0.5 + Math.random() * 0.4) / R
  c.to.copy(n).addScaledVector(a, len).normalize(); if (!inField(c.to, -0.03)) c.to.copy(n).addScaledVector(a, -len).normalize()
  c.t = 0; c.s = 'move'
}
const wingSides = [1, -1]
function Critters({ P }) {
  const hop = useRef(), hopInk = useRef(), wings = useRef(), bodies = useRef(), mats = useMemo(() => ({ body: VC(), wing: toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }) }), [])
  React.useLayoutEffect(() => () => {
    mats.body.dispose()
    mats.wing.dispose()
  }, [mats])
  useEffect(() => {
    const f = ({ consider, pp, night }) => {
      if (night) return
      CRIT.forEach((c, i) => {
        if (c.s !== 'rest') return
        const d = pp.distanceTo(c.pos); if (d > 0.55) return
        const hopper = c.kind === 'hopper', insect = hopper ? 'grasshopper' : 'butterfly'
        consider({ kind: 'ext', id: 'critter-' + i, icon: insect, verb: 'Catch', name: 'the ' + insect, at: atPlanet(c.pos, 0.08),
          act: () => { if (c.s !== 'rest') return; P.target = null; const f2 = _b.copy(c.n).sub(P.n).projectOnPlane(P.n); if (f2.lengthSq() > 1e-10) { P.fwd.copy(f2.normalize()); if (P.face) P.face.copy(P.fwd) }
            startAct('net', { dur: 1.05, item: 'net', spark: c.pos.clone(), sparkDelay: 420, sparkN: 10, sound: false }); c.s = 'caught'; c.t = 0
            setTimeout(() => { const first = noteInsect(G.s, insect)
              toast(`You caught a ${insect}! ${first ? 'It has a page in your field guide.' : `A quick look, then off it ${hopper ? 'hops' : 'flutters'}.`}`, insect, 2600); emit()
              c.n.copy(P.n).addScaledVector(P.fwd, 0.12 / R).normalize(); launch(c, P, true); c.hops = 3; c.free = true }, 1050) } }, d, 0.55)
      })
    }
    NEAR.add(f); return () => NEAR.delete(f)
  }, [P])
  useFrame(({ clock }, dt) => {
    dt = Math.min(dt, 0.05); const t = clock.elapsedTime, hm = hop.current, wm = wings.current; if (!hm || !wm || !P) return
    // startle one out of the grass ahead of her now and then while she wades through it (by day)
    critCool -= dt
    // A plucked stem can disturb one nearby resting insect. Leave other routines alone.
    if(P.fieldRustle){
      const {n,until}=P.fieldRustle
      P.fieldRustle=null
      if(performance.now()<until&&critCool<=0&&T.night<.5){
        const visitor=CRIT.find(o=>o.s==='rest'&&o.n.distanceToSquared(n)<(.46/R)**2)
        if(visitor){visitor.free=true;visitor.hops=1;launch(visitor,P,true);critCool=4}
      }
    }
    if (critCool <= 0 && (P.move || 0) > 0.25 && T.night < 0.5 && inGrass(P.n)) {
      const c = CRIT.find(o => o.s === 'off'); critCool = 2.5 + Math.random() * 3
      if (c) { c.kind = Math.random() < 0.65 ? 'hopper' : 'butterfly'; c.free = false
        c.n.copy(P.n).addScaledVector(P.fwd, (0.22 + Math.random() * 0.1) / R).addScaledVector(_a.crossVectors(P.n, P.fwd), (Math.random() - 0.5) * 0.3 / R).normalize()
        c.hops = c.kind === 'hopper' ? 2 + (Math.random() * 2 | 0) : 1; launch(c, P, true) }
    }
    let hk = 0, wk = 0, bk = 0
    for (const c of CRIT) {
      if (c.s === 'off') continue
      c.t += dt
      const isH = c.kind === 'hopper', dur = isH ? 0.42 : 2.2
      if (c.s === 'move') {
        const k = Math.min(1, c.t / dur); c.n.copy(c.from).lerp(c.to, k).normalize()
        c.h = insectHeight(isH, k, c.t, GRASS_H, c.hops)
        if (k >= 1) { c.hops--; if (c.hops > 0) launch(c, P, false); else if (c.free) { c.s = 'gone'; c.t = 0 } else { c.s = 'rest'; c.t = 0; c.h = GRASS_H * (isH ? 0.85 : 1.05) } }
      } else if (c.s === 'rest') { if (c.t > 7) { c.free = true; c.hops = isH ? 3 : 1; launch(c, P, true) } }
      else if (c.s === 'caught') {
        if (ACT.kind === 'net' && c.t >= .35 && c.t-dt < .35) window.__tpAudio?.fx?.('net_swish',{source:c.n,range:2})
        if (c.t > 1.5) c.s = 'held'
      }
      else if (c.s === 'gone') { c.h += dt * (isH ? 0 : 0.5); if (c.t > (isH ? 0.01 : 1.4)) c.s = 'off' }
      if (c.s === 'caught' || c.s === 'held' || c.s === 'off') continue
      posOf(c.n, c.h, c.pos)
      frame(c.n, c.dir); _o.position.copy(c.pos); _o.quaternion.setFromRotationMatrix(_m)
      if (isH) { if (c.s === 'move') _o.rotateX(-0.5 * Math.cos(Math.PI * Math.min(1, c.t / dur))) // nose up as it springs, down as it lands
        _o.scale.setScalar(HOP_LEN); _o.updateMatrix(); hm.setMatrixAt(hk, _o.matrix); hopInk.current.setMatrixAt(hk, _o.matrix); hk++ }
      else { const flap = c.s === 'rest' ? 0.3 + 0.5 * Math.max(0, Math.sin(t * 1.3)) : 0.2 + 1.1 * Math.abs(Math.sin(t * 14 + c.from.x * 50)); const base = _q.copy(_o.quaternion)
        _o.scale.setScalar(BF_SPAN); _o.updateMatrix(); bodies.current.setMatrixAt(bk++, _o.matrix)
        for (const sd of wingSides) { _o.quaternion.copy(base); _o.rotateZ(sd * flap); _o.scale.set(sd * BF_SPAN, BF_SPAN, BF_SPAN); _o.updateMatrix(); wm.setMatrixAt(wk++, _o.matrix) } }
    }
    hm.count = hopInk.current.count = hk; wm.count = wk; bodies.current.count = bk
    hm.instanceMatrix.needsUpdate = hopInk.current.instanceMatrix.needsUpdate = wm.instanceMatrix.needsUpdate = bodies.current.instanceMatrix.needsUpdate = true
  })
  return <>
    <instancedMesh ref={hop} args={[HOP.cel, mats.body, CR_N]} frustumCulled={false} />
    <instancedMesh ref={hopInk} args={[HOP.ink, HULL, CR_N]} frustumCulled={false} />
    <instancedMesh ref={bodies} args={[BF_BODY, mats.body, CR_N]} frustumCulled={false} />
    <instancedMesh ref={wings} args={[WING_GEO, mats.wing, CR_N * 2]} frustumCulled={false} />
  </>
}

// ---------- the mill bench ----------
function MillBench() {
  const o = useMemo(() => { const b = makeProp('market-bench',{mill:true,pal:{honey:'#b77844',light:'#cc9258',peg:'#e6b359',rail:'#945834'}}), n = MILL_BENCH.n.clone().normalize(), f = MILL_BENCH.fwd.clone().projectOnPlane(n).normalize(), s = new THREE.Vector3().crossVectors(n, f)
    b.position.copy(posOf(n)); b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(s, n, f)); return b }, [])
  return <primitive object={o} />
}

export default function MeadowLife({ P }) {
  useHollows(P)
  return <>
    <MillBench />
    <Twinkles P={P} />
    <Fireflies />
    <Kite P={P} />
    <Critters P={P} />
  </>
}
