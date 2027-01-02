// Shaking fruit trees: her prompt at each trunk, the tree rocking with her push, and a few leaves drifting down. The bee farm's
// persimmons (beefarm/TreeShake.jsx) and the orchard's apples (OrchardPlay.jsx) share it; each decides in its own rules what a try gives.
// The trees are ordinary clustered instances (TreeSet.jsx), so a shake leans that one instance about its foot in every tier.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { R } from '../world.js'
import { RAMP } from '../props/kit.js'
import { LEAF } from '../art/trees/climbers.js'
import { ACT, startAct } from '../act.js'
import { GESTURE_DUR } from '../game/actItems.js'
import { NEAR } from '../game/near.js'
import { G, emit } from '../game/store.js'
import { TALK } from '../talk/state.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { SHAKE, treeLean } from '../beefarm/rhythm.js'
import { leanTree, treeInstances } from './leanTree.js'

const REACH = .37, N = 18, FALL = 2.6 // world units; leaves; seconds
const GREENS = ['#7fae4b', '#94bf5a', '#6b9b40', '#b3c65f'].map(c => new THREE.Color(c))
/** true while she is free to use her hands outdoors */
export const handsFree = (P) => !(ACT.kind || P.marketSeat || P.h > .04 || P.rowing || P.sailing || P.moveTrolley || TALK.open || G.ui.lock || window.__bike?.shown?.() || window.__scRide?.riding)

/**
 * One set of trees to shake.
 *   id: prompt ids; icon, name: the prompt; item: the act's name in actItems.js
 *   trees: [{ i, n, pos: its foot, s: size, hold: how far from its middle she stands with her palms on the bark, world units }]
 *   left(taken, i, day): tries left today. shake(taken, i, day): uses one, { left, ... } or null
 *   dropped(got, tree, P): what came of it, called as she takes hold
 * Returns { start(P, i), Leaves }: Leaves offers the prompts and draws the picture; its `trees` is a ref to the TreeSets' group.
 */
export function shaker({ id, icon, name, item, trees, left, shake, dropped }) {
  const now = { tree: null, P: null, from: new THREE.Vector3(), t0: 0, axis: new THREE.Vector3(), leans: null } // one tree at a time
  function start(P, i) {
    const got = shake(G.s.taken, i, G.s.day); if (!got) return
    const t = trees[i], f = t.n.clone().sub(P.n).projectOnPlane(P.n).normalize()
    P.target = null; P.fwd.copy(f); P.face?.copy(f); P.move = 0
    Object.assign(now, { tree: t, P, t0: performance.now(), leans: null }); now.from.copy(P.n); now.axis.copy(t.n).cross(f).normalize() // it leans away from her first
    startAct('pick', { item, dur: GESTURE_DUR.shake, sound: false })
    window.__tpAudio?.fx?.('tree_rustle', { delay: SHAKE.grip })
    dropped(got, t, P)
    emit()
  }
  function offer({ P, consider, focus }) {
    if (!handsFree(P)) return
    for (const t of trees) {
      const d = P.n.distanceTo(t.n) * R
      if (d >= REACH && focus?.item !== icon) continue
      const tries = left(G.s.taken, t.i, G.s.day)
      if (tries && focus?.item === icon) focus.offer(t.pos, .72 * t.s)
      if (tries && d < REACH) consider({ kind: 'ext', id: id + t.i, icon, verb: 'Shake', name: `${name} · ${tries} left`, at: atPlanet(t.pos, .34), act: () => start(P, t.i) }, d, REACH)
    }
  }
  const _p = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _o = new THREE.Object3D()
  function Leaves({ trees: root }) {
    const mesh = useRef()
    const { mat, bits } = useMemo(() => ({
      mat: new THREE.MeshToonMaterial({ gradientMap: RAMP, side: THREE.DoubleSide, emissive: '#3a2418', emissiveIntensity: .18 }),
      bits: Array.from({ length: N }, (_, i) => ({ a: i * 2.4, r: .18 + .3 * ((i * .618) % 1), h: .74 + .3 * ((i * .381) % 1), t: (i * .29) % .8, v: .8 + .4 * ((i * .73) % 1), s: .021 + .009 * ((i * .47) % 1) })),
    }), [])
    useEffect(() => { NEAR.add(offer); const m = mesh.current; for (let i = 0; i < N; i++) m.setColorAt(i, GREENS[i % 4]); return () => { NEAR.delete(offer); now.tree = now.leans = null; mat.dispose() } }, [mat])
    useFrame(() => {
      const m = mesh.current, t = now.tree; if (!t || !root.current) { m.visible = false; return }
      const e = (performance.now() - now.t0) / 1000, done = e > SHAKE.grip + .8 + FALL
      now.leans ??= treeInstances(root.current, t.pos)
      const near = THREE.MathUtils.smoothstep(e, 0, SHAKE.grip * .9) * (1 - THREE.MathUtils.smoothstep(e, SHAKE.dur - .34, SHAKE.dur - .04)), P = now.P
      if (P && e < SHAKE.dur) { const gap = now.from.angleTo(t.n), in_ = Math.max(0, gap - t.hold / R) * near; P.n.copy(now.from).lerp(t.n, gap > 1e-6 ? in_ / gap : 0).normalize() } // a small step in to take hold, and back out
      else if (P) { P.n.copy(now.from); now.P = null }
      leanTree(now.leans, now.axis, treeLean(e))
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
  return { start, Leaves }
}
