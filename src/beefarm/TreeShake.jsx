// Shaking the bee farm's persimmons: her prompt at each trunk, the tree rocking with her push, and a few leaves drifting down. What a
// try gives is decided in ./work.js; ./FarmWork.jsx drops the fruit.
// The trees are ordinary clustered instances (world/TreeSet.jsx), so a shake leans that one instance about its foot in every tier.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { R, height } from '../world.js'
import { RAMP } from '../props/kit.js'
import { LEAF } from '../art/trees/climbers.js'
import { ACT, startAct } from '../act.js'
import { GESTURE_DUR } from '../game/actItems.js'
import { NEAR } from '../game/near.js'
import { G, emit, toast } from '../game/store.js'
import { TALK } from '../talk/state.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { TREES, pt } from './layout.js'
import { SHAKE, treeLean } from './rhythm.js'
import { shake, triesLeft } from './work.js'
import { dropFruit } from './FarmWork.jsx'

const REACH = .37, N = 18, FALL = 2.6 // world units; leaves; seconds
export const FRUIT_TREES = TREES.filter(t => t.id === 'treePersimmon').map((t, i) => { const n = pt(t.x, t.y); return { ...t, i, n, pos: n.clone().multiplyScalar(R + height(n)) } })
const HOLD = (t) => (.0875 * t.s + .092) / R // where she stands with her palms on the bark (radians from its middle)
const now = { tree: null, P: null, from: new THREE.Vector3(), t0: 0, axis: new THREE.Vector3(), leans: null } // one tree at a time
const GREENS = ['#7fae4b', '#94bf5a', '#6b9b40', '#b3c65f'].map(c => new THREE.Color(c))

/** she takes hold of tree i and shakes it, using up one of today's tries */
export function shakeTree(P, i) {
  const got = shake(G.s.taken, i, G.s.day); if (!got) return
  const t = FRUIT_TREES[i], f = t.n.clone().sub(P.n).projectOnPlane(P.n).normalize()
  P.target = null; P.fwd.copy(f); P.face?.copy(f); P.move = 0
  Object.assign(now, { tree: t, P, t0: performance.now(), leans: null }); now.from.copy(P.n); now.axis.copy(t.n).cross(f).normalize() // it leans away from her first
  startAct('pick', { item: 'farm_tree', dur: GESTURE_DUR.shake, sound: false })
  window.__tpAudio?.fx?.('tree_rustle', { delay: SHAKE.grip })
  if (got.fruit) dropFruit(i, got.k)
  if (!got.left) setTimeout(() => toast('This tree needs a rest until tomorrow.', 'leaf'), 1900)
  emit()
}
function offer({ P, consider }) {
  if (ACT.kind || P.marketSeat || P.h > .04 || P.rowing || P.sailing || P.moveTrolley || TALK.open || G.ui.lock || window.__bike?.shown?.() || window.__scRide?.riding) return
  for (const t of FRUIT_TREES) { const d = P.n.distanceTo(t.n) * R; const left = d < REACH ? triesLeft(G.s.taken, t.i, G.s.day) : 0; if (left) consider({ kind: 'ext', id: 'farm-tree-' + t.i, icon: 'persimmon', verb: 'Shake', name: `the persimmon tree · ${left} left`, at: atPlanet(t.pos, .34), act: () => shakeTree(P, t.i) }, d, REACH) }
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _o = new THREE.Object3D()
// every instance buffer that holds this tree (the close tier shares its buffer with the far ones; the orbit twin has its own)
function find(root, tree) {
  const seen = new Set(), hits = []
  root.traverse(o => { if (!o.isInstancedMesh || seen.has(o.instanceMatrix)) return; seen.add(o.instanceMatrix)
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); if (_p.setFromMatrixPosition(_m).distanceToSquared(tree.pos) < .002) hits.push({ buf: o.instanceMatrix, i, rest: _m.clone() }) } })
  return hits
}
export function TreeShake({ trees }) {
  const mesh = useRef()
  const { mat, bits } = useMemo(() => ({
    mat: new THREE.MeshToonMaterial({ gradientMap: RAMP, side: THREE.DoubleSide, emissive: '#3a2418', emissiveIntensity: .18 }),
    bits: Array.from({ length: N }, (_, i) => ({ a: i * 2.4, r: .18 + .3 * ((i * .618) % 1), h: .74 + .3 * ((i * .381) % 1), t: (i * .29) % .8, v: .8 + .4 * ((i * .73) % 1), s: .021 + .009 * ((i * .47) % 1) })),
  }), [])
  useEffect(() => { NEAR.add(offer); const m = mesh.current; for (let i = 0; i < N; i++) m.setColorAt(i, GREENS[i % 4]); return () => { NEAR.delete(offer); mat.dispose() } }, [mat])
  useFrame(() => {
    const m = mesh.current, t = now.tree; if (!t || !trees.current) { m.visible = false; return }
    const e = (performance.now() - now.t0) / 1000, done = e > SHAKE.grip + .8 + FALL
    now.leans ??= find(trees.current, t)
    const near = THREE.MathUtils.smoothstep(e, 0, SHAKE.grip * .9) * (1 - THREE.MathUtils.smoothstep(e, SHAKE.dur - .34, SHAKE.dur - .04)), P = now.P
    if (P && e < SHAKE.dur) { const gap = now.from.angleTo(t.n), in_ = Math.max(0, gap - HOLD(t)) * near; P.n.copy(now.from).lerp(t.n, gap > 1e-6 ? in_ / gap : 0).normalize() } // a small step in to take hold, and back out
    else if (P) { P.n.copy(now.from); now.P = null }
    const lean = treeLean(e); _q.setFromAxisAngle(now.axis, lean)
    for (const { buf, i, rest } of now.leans) { _m.makeRotationFromQuaternion(_q).multiply(rest).setPosition(_p.setFromMatrixPosition(rest)); _m.toArray(buf.array, i * 16); buf.needsUpdate = true }
    _a.copy(now.axis); _b.crossVectors(t.n, _a)
    m.visible = !done && e > SHAKE.grip
    if (m.visible) { bits.forEach((b, i) => { const u = e - SHAKE.grip - b.t, k = Math.min(1, u / (FALL / b.v * .8)), sway = Math.sin(u * 3.4 + i) * .07 * Math.min(1, u * 2)
        const top = b.h * 1.25 * t.s, y = top * (1 - k) + .012, w = u <= 0 ? 0 : Math.min(1, u * 8) * (1 - THREE.MathUtils.smoothstep(e, SHAKE.grip + FALL, SHAKE.grip + .8 + FALL))
        _o.position.copy(t.pos).addScaledVector(t.n, y).addScaledVector(_a, Math.cos(b.a) * b.r * 1.1 * t.s + sway).addScaledVector(_b, Math.sin(b.a) * b.r * 1.1 * t.s + sway * .6)
        _o.quaternion.setFromUnitVectors(_p.set(0, 0, 1), t.n); if (k < 1) { _o.rotateX(Math.sin(u * 4.1 + i) * .9); _o.rotateY(Math.cos(u * 3.3 + i * 2) * .8) } _o.rotateZ(i * 1.7 + u * (k < 1 ? 1.4 : 0))
        _o.scale.set(b.s * w, b.s * w, b.s * .25 * w); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix) }); m.instanceMatrix.needsUpdate = true }
    if (done) { now.tree = null; now.leans = null }
  })
  return <instancedMesh ref={mesh} args={[LEAF, mat, N]} visible={false} frustumCulled={false} />
}
