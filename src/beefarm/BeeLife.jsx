// The bee farm's evening glow, fireflies and flying bees. No new lights: warm window panes, lantern glass, soft halos and ground
// decals fade in with the same dusk curve as the market lanterns (world/Square.jsx).
import {gathering} from './gathering.js'
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { R, height } from '../world.js'
import { T } from '../common.jsx'
import { makeProp } from '../props/kit.js'
import { mulberry32 } from '../world/scatter.js'
import { addSwarm } from '../world/liveFlies.js'
import { ARCH_LAMPS, LANTERN_GLASS, LANTERN_DROP } from '../props/items/beefarm.js'
import { beesAwake } from './rhythm.js'
import { HOUSE, HIVES, NESTS, ARCH, frame, pt } from './layout.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z), ss = THREE.MathUtils.smoothstep
// bees and fireflies roam inside this sphere, so they are skipped when the whole farm is out of view
const ROAM = new THREE.Sphere(pt(1.1, -.4).multiplyScalar(R + 1), 3.9)
const bound = (m) => { if (m) m.boundingSphere = ROAM.clone() }
const eveningGlow = () => ss(T.night + .8 * T.dusk, .35, .93)
const HEX = new THREE.CircleGeometry(1, 6), ROUND = new THREE.CircleGeometry(1, 14), QUAD = new THREE.PlaneGeometry(1, 1), BOX = new THREE.BoxGeometry(1, 1, 1)

// a halo that fades with no visible rim against the night sky
const softHalo = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${(.9 * (1 - i / 10) ** 2.6).toFixed(3)})`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }

function Glow() {
  const g = useMemo(() => {
    const HALO_TEX = softHalo(), root = new THREE.Group(), pane = new THREE.MeshBasicMaterial({ color: '#ffc566', transparent: true, opacity: 0, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
    const halo = new THREE.SpriteMaterial({ map: HALO_TEX, color: '#ffb558', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
    const pool = new THREE.MeshBasicMaterial({ map: HALO_TEX, color: '#ffa54a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 })
    const home = frame(HOUSE.x, HOUSE.y, HOUSE.fx, HOUSE.fy, 1.25, .012), arch = frame(ARCH.x, ARCH.y, ARCH.x - ARCH.tx, ARCH.y - ARCH.ty)
    const add = (geo, base, pos, scale, yaw = 0) => { const m = new THREE.Mesh(geo, pane); m.matrixAutoUpdate = false; m.matrix.copy(base).multiply(new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), scale)); m.renderOrder = 2; root.add(m) }
    const spot = (base, pos, r) => { const s = new THREE.Sprite(halo); s.position.copy(pos).applyMatrix4(base); s.scale.setScalar(r); s.renderOrder = 5; root.add(s) }
    // cottage: hex window, door light, side window; a lantern under the eave of the honey shelf
    const hexG = HEX.clone().rotateZ(Math.PI / 6)
    add(hexG, home, V(.175, .31, .3535), V(.064, .064, 1)); add(ROUND, home, V(-.15, .305, .3565), V(.024, .024, 1)); add(QUAD, home, V(-.4085, .32, 0), V(.196, .156, 1), -Math.PI / 2)
    spot(home, V(.175, .31, .4), .42); spot(home, V(-.15, .305, .4), .24); spot(home, V(-.46, .32, 0), .42)
    for (const [x, y, z] of ARCH_LAMPS) { add(BOX, arch, V(x, y - LANTERN_DROP, z), V(...LANTERN_GLASS).multiplyScalar(1.03)); spot(arch, V(x, y - LANTERN_DROP, z), .44) }
    const shelf = V(.39 + .27, .4, .2); add(BOX, home, V(shelf.x, shelf.y - LANTERN_DROP, shelf.z), V(...LANTERN_GLASS).multiplyScalar(1.03)); spot(home, V(shelf.x, shelf.y - LANTERN_DROP, shelf.z), .5)
    const lamp = makeProp('bee-lantern'); lamp.matrixAutoUpdate = false; lamp.matrix.copy(home).multiply(new THREE.Matrix4().makeTranslation(shelf.x, shelf.y, shelf.z))
    // soft pools of light on the grass, following the hill
    for (const [x, y, r] of [[.5, .5, .62], [.08, .52, .5], [-.62, 1.2, .5], [1.32, .85, .72], [ARCH.x, ARCH.y, .85]]) {
      const geo = new THREE.PlaneGeometry(2, 2, 6, 6), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const n = pt(x + p.getX(i) * r, y + p.getY(i) * r); n.multiplyScalar(R + height(n) + .012); p.setXYZ(i, n.x, n.y, n.z) }
      const m = new THREE.Mesh(geo, pool); m.renderOrder = 1; m.material.side = THREE.DoubleSide; root.add(m) }
    return { root, lamp, pane, halo, pool, tex: HALO_TEX }
  }, [])
  useEffect(() => () => { g.root.traverse(m => { if (m.isMesh && ![ROUND, QUAD, BOX].includes(m.geometry)) m.geometry.dispose() }); for (const k of ['pane', 'halo', 'pool', 'tex']) g[k].dispose() }, [g])
  useFrame(({ clock }) => { const k = eveningGlow(), f = 1 + .035 * Math.sin(clock.elapsedTime * 2.1) + .02 * Math.sin(clock.elapsedTime * 5.3); g.root.visible = k > .01; g.pane.opacity = .94 * k; g.halo.opacity = .6 * k * f; g.pool.opacity = .5 * k * f })
  return <><primitive object={g.root} /><primitive object={g.lamp} /></>
}

const N = 30, CAP = 78, FF = new THREE.SphereGeometry(1, 8, 6), _o = new THREE.Object3D(), _p = V(0, 0, 0)
function Fireflies() { // the meadow's fireflies, a small group of their own over the flowers
  const core = useRef(), halo = useRef()
  const { flies, mats, air } = useMemo(() => { const r = mulberry32(77120), flies = [], air = { on: 0, t: 0 }
    for (let i = 0; i < CAP; i++) { const x = i<N?-1.1+r()*4.2:.94+(r()-.5)*1.36, y = i<N?-2.2+r()*3.1:-.67+(r()-.5)*.98, n = pt(x, y), e = pt(x + .1, y).sub(n).normalize(), u = pt(x, y + .1).sub(n).normalize(); flies.push({ base: n.clone().multiplyScalar(R + height(n)), n, e, u, ph: r() * 100, sp: .6 + r() * .8, h: .2 + r() * .42 }) }
    return { flies, air, mats: { core: new THREE.MeshBasicMaterial({ color: '#f2ff8a', toneMapped: false }), halo: new THREE.MeshBasicMaterial({ color: '#e8ff9a', transparent: true, opacity: .22, depthWrite: false, toneMapped: false }) } } }, [])
  useEffect(() => { bound(core.current); bound(halo.current); return () => { mats.core.dispose(); mats.halo.dispose() } }, [mats])
  const at = (i, out) => { const f = flies[i]; if (air.on < .01 || f.caught || i >= (gathering.amount ? CAP : N)) return -1
    const u = air.t * .22 * f.sp + f.ph
    out.copy(f.base).addScaledVector(f.e, Math.sin(u) * .3).addScaledVector(f.u, Math.cos(u * .8) * .26).addScaledVector(f.n, f.h + .08 * Math.sin(u * 1.7))
    return Math.max(0, Math.sin(air.t * 1.25 * f.sp + f.ph * 7)) ** 2 * air.on * (i < N ? 1 : gathering.amount) }
  useEffect(() => { const leave = addSwarm({ size: CAP, at, hide(i, hidden) { flies[i].caught = hidden } }); return () => { leave(); air.on = 0 } }, [flies])
  useFrame(({ clock }) => { const c = core.current, h = halo.current, on = air.on = ss(Math.max(T.night, T.dusk * .6), .3, .65) * (1 - (T.rain || 0)); if (!c) return; c.visible = h.visible = on > .01; if (!c.visible) return
    air.t = clock.elapsedTime; let k = 0
    for (let i = 0, end = gathering.amount ? CAP : N; i < end; i++) { const b = at(i, _o.position); if (b < .02) continue; _o.quaternion.identity()
      _o.scale.setScalar(.012 * b); _o.updateMatrix(); c.setMatrixAt(k, _o.matrix); _o.scale.setScalar(.046 * b); _o.updateMatrix(); h.setMatrixAt(k++, _o.matrix) }
    c.count = h.count = k; c.instanceMatrix.needsUpdate = h.instanceMatrix.needsUpdate = true })
  return <><instancedMesh ref={core} args={[FF, mats.core, CAP]} /><instancedMesh ref={halo} args={[FF, mats.halo, CAP]} renderOrder={4} /></>
}

const _m = new THREE.Matrix4(), _x = V(0, 0, 0), _f = V(0, 0, 0), _q = V(0, 0, 0)
function Bees() { // three to a hive or nest: out over the flowers and back to the door; all in by dusk, and in the rain
  const body = useRef(), ink = useRef()
  const { bees, geo } = useMemo(() => { const parts = makeProp('honey-bee').children.filter(m => m.isMesh), bees = [], r = mulberry32(3131)
    const from = (x, y, h, dx, dy, n) => { const c = pt(x, y), e = pt(x + dx, y + dy).sub(c).normalize(), s = c.clone().cross(e); for (let i = 0; i < n; i++) bees.push({ base: c.clone().multiplyScalar(R + height(c)), n: c, e, s, h, ph: r() * 40, sp: .5 + r() * .35, far: .28 + r() * .4, w: .16 + r() * .24, up: .1 + r() * .2, k: 1.05 + r() * .25 }) }
    for (const h of HIVES) from(h.x + .17, h.y - .06, .2, 1, -.3, 4)
    for (const t of NESTS) from(t.x + t.dx * .2, t.y + t.dy * .2, .5, t.dx, t.dy, 3)
    return { bees, geo: { body: parts[0], ink: parts.find(m => m.userData.outline) } } }, [])
  const at = (b, t, out) => { const a = t * b.sp + b.ph, go = .5 - .5 * Math.cos(a); return out.copy(b.base).addScaledVector(b.e, b.far * go).addScaledVector(b.s, b.w * Math.sin(a * 2) * go + .012 * Math.sin(t * 9 + b.ph)).addScaledVector(b.n, b.h + b.up * Math.sin(a) * go + .012 * Math.sin(t * 13 + b.ph)) }
  useEffect(() => { bound(body.current); bound(ink.current) }, [])
  useFrame(({ clock }) => { const m = body.current, l = ink.current; if (!m) return; const awake = beesAwake(T); m.visible = l.visible = awake > .03; if (!m.visible) return
    const t = clock.elapsedTime
    bees.forEach((b, i) => { at(b, t, _p); at(b, t + .06, _q); _f.copy(_q).sub(_p).addScaledVector(b.n, -_f.dot(b.n)).normalize(); _x.crossVectors(b.n, _f).normalize(); _f.crossVectors(_x, b.n); const s = 1.25 * b.k * awake
      _m.makeBasis(_x, b.n, _f).scale(_q.set(s, s, s)).setPosition(_p); m.setMatrixAt(i, _m); l.setMatrixAt(i, _m) })
    m.instanceMatrix.needsUpdate = l.instanceMatrix.needsUpdate = true })
  return <><instancedMesh ref={body} args={[geo.body.geometry, geo.body.material, bees.length]} /><instancedMesh ref={ink} args={[geo.ink.geometry, geo.ink.material, bees.length]} /></>
}
export function BeeLife() { return <><Glow /><Fireflies /><Bees /></> }
