// Chopping a birch: her prompt at each trunk, bark chips at every stroke, the tree's shiver and a few leaves, and the log, bark and sap
// that drop beside it and hop into her satchel. What a tree gives and when it is ready again is decided in ./birchWork.js; her swing
// is art/chibi/hatchet.js. The tree stays standing: a pale notch shows where she cut until it has rested.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { R, height, place } from '../world.js'
import { RAMP } from '../props/kit.js'
import { LEAF } from '../art/trees/climbers.js'
import { fieldAsset } from '../collections/fieldSet.js'
import { ACT, startAct } from '../act.js'
import { activity, pickupSound } from '../collections/activity.js'
import { HOME } from '../home/state.js'
import { NEAR } from '../game/near.js'
import { ITEMS } from '../game/items.js'
import { G, add, toast } from '../game/store.js'
import { TALK } from '../talk/state.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { leanTree, treeInstances } from './leanTree.js'
import { BIRCHES, GROVE, birchBark } from './birchGrove.js'
import { CHOP, GIFTS, REST, birchLean, chopBirch, resting } from './birchWork.js'

const REACH = .4, STAND = .215, CUT = .205 // world units: where the prompt shows, her distance from the bark, the notch's height
const CHIPS = 10, LEAVES = 12, FALL = 2.4, END = 5.2 // chips a stroke; leaves; seconds to fall; seconds until all is put away
const LAST = CHOP.hits[CHOP.hits.length - 1], SIZE = 1.08 // the finds' own size on the ground
const trees = BIRCHES.map(t => { const at = place(t.n, -.02, t.spin); return { ...t, pos: at.pos, q: at.q, ground: t.n.clone().multiplyScalar(R + height(t.n)) } })
const now = { tree: null, P: null, from: new THREE.Vector3(), to: new THREE.Vector3(), t0: 0, day: 0, axis: new THREE.Vector3(), leans: null, given: false, gifts: null }
const cuts = new Map() // tree -> the side she cut from; after a reload the notch faces the middle of the grove
const smooth = THREE.MathUtils.smoothstep

export function startChop(P, i) {
  if (now.tree || resting(G.s.taken, i, G.s.day)) return
  const t = trees[i], f = t.n.clone().sub(P.n).projectOnPlane(P.n).normalize()
  P.target = null; P.fwd.copy(f); P.face?.copy(f); P.move = 0
  Object.assign(now, { tree: t, P, t0: performance.now(), day: G.s.day, leans: null, given: false, bagged: false, gifts: null })
  now.from.copy(P.n); now.to.copy(t.n).addScaledVector(f, -(birchBark(t) + STAND) / R).normalize()
  now.axis.copy(t.n).cross(f).normalize()
  cuts.set(i, f.clone().negate())
  startAct('pick', { item: 'birch', dur: CHOP.dur, sound: false })
}
function offer({ P, consider }) {
  if (now.tree || ACT.kind || P.marketSeat || P.h > .04 || P.rowing || P.sailing || P.moveTrolley || TALK.open || G.ui.lock || window.__bike?.shown?.() || window.__scRide?.riding) return
  if (P.n.distanceToSquared(GROVE) > .12) return
  for (const t of trees) { const d = P.n.distanceTo(t.n) * R
    if (d < REACH && !resting(G.s.taken, t.i, G.s.day)) consider({ kind: 'ext', id: 'birch-' + t.i, icon: 'birch_log', verb: 'Chop', name: 'the birch', at: atPlanet(t.ground, .3), act: () => startChop(P, t.i) }, d, REACH) }
}
/** the last stroke: the tree is used up and everything it gives is hers at once; the pieces are only the picture of it */
function give() {
  const got = chopBirch(G.s.taken, now.tree.i, now.day); if (!got) return
  now.gifts = got.map(([id, n]) => ({ id, text: G.s.seen[id] ? `+${n} ${ITEMS[id].name}` : `New: ${ITEMS[id].name}!` }))
  for (const [id, n] of got) { add(id, n, true); G.onGather?.(id) }
  G.onActivity?.('gather')
}

// ---------- the notch: a pale cut with a brown lip, wrapped on a trunk of radius 1 ----------
function notchGeo() {
  const lens = (wide, tall, r, rows) => { const pos = [], col = [], idx = [], n = 10
    for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, h = tall * Math.sqrt(1 - u * u), a = u * wide
      rows.forEach(([v, dr, hex]) => { const c = new THREE.Color(hex); pos.push(Math.sin(a) * (r + dr), v * h, Math.cos(a) * (r + dr)); col.push(c.r, c.g, c.b) }) }
    const w = rows.length; for (let i = 0; i < n; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g }
  return mergeGeometries([lens(.98, .5, 1.05, [[-1, 0, '#7d5a45'], [1, 0, '#7d5a45']]),
    lens(.84, .38, 1.08, [[-1, 0, '#f8e2b4'], [-.12, 0, '#f3d49c'], [-.1, 0, '#c08f5c'], [.1, 0, '#c08f5c'], [.12, 0, '#e2b57c'], [1, 0, '#ecc78e']])])
}
// the twin birch's two trunks at the notch's height, in the tree's own frame: [x, z, radius]
const TRUNKS = { treeBirchTwin: [[-.0175, .0115, .043], [.026, -.013, .035]] }, ONE_TRUNK = [[0, 0, .0445]]
const _f = new THREE.Vector3(), _x = new THREE.Vector3(), _c = new THREE.Vector3(), _best = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _q = new THREE.Quaternion()
function placeNotch(mesh, t, size) {
  const side = cuts.get(t.i) || _f.copy(GROVE).sub(t.n), out = _f.copy(side).projectOnPlane(t.n).normalize(); let r = 0, far = -Infinity
  for (const [x, z, radius] of TRUNKS[t.id] || ONE_TRUNK) { _c.set(x, 0, z).multiplyScalar(1.25 * t.s).applyQuaternion(t.q); const d = _c.dot(out); if (d > far) { far = d; r = radius * 1.25 * t.s; _best.copy(_c) } }
  _x.crossVectors(t.n, out); _m.makeBasis(_x, t.n, out); _q.setFromRotationMatrix(_m)
  _m.compose(_best.add(t.pos).addScaledVector(t.n, CUT), _q, _s.set(r, r * size, r)); mesh.setMatrixAt(t.i, _m); mesh.instanceMatrix.needsUpdate = true
}

const BARK = ['#f3ebdc', '#e8c794', '#f8e2b4', '#e8c794', '#5d4a42'].map(c => new THREE.Color(c)), GREENS = ['#a9cc52', '#90b944', '#c6dd74'].map(c => new THREE.Color(c))
const frac = (i, k) => (i * k) % 1, _o = new THREE.Object3D(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0)
// where each find lands beside the trunk: along her right, toward her, turn
const HIP = new THREE.Vector3(.07, .17, .02) // her satchel, in her own frame
const SPOTS = [[.17, -.03, .5], [-.17, -.02, 2.1], [.1, .13, .9]]

export function BirchChop({ trees: root }) {
  const chips = useRef(), leaves = useRef(), notches = useRef(), pile = useRef(), state = useRef({ day: null, taken: null, models: null })
  const { mat, wood, notch, chip } = useMemo(() => ({
    mat: new THREE.MeshToonMaterial({ gradientMap: RAMP, side: THREE.DoubleSide }),
    wood: new THREE.MeshToonMaterial({ gradientMap: RAMP, side: THREE.DoubleSide, vertexColors: true }),
    notch: notchGeo(), chip: new THREE.BoxGeometry(1, .28, .55),
  }), [])
  const clear = () => { const s = state.current; s.models?.forEach(m => { m.removeFromParent(); m.traverse(o => o.isMesh && o.geometry.dispose()) }); s.models = null }
  useEffect(() => {
    NEAR.add(offer)
    for (let i = 0; i < CHIPS * 3; i++) chips.current.setColorAt(i, BARK[i % 5])
    for (let i = 0; i < LEAVES; i++) leaves.current.setColorAt(i, GREENS[i % 3])
    return () => { NEAR.delete(offer); clear(); now.tree = null; mat.dispose(); wood.dispose(); notch.dispose(); chip.dispose() }
  }, [])
  useFrame(() => {
    const s = state.current, t = now.tree, e = t ? (performance.now() - now.t0) / 1000 : 0
    if (s.day !== G.s.day || s.taken !== G.s.taken) { // a new morning or another save: which trees still show their notch
      s.day = G.s.day; s.taken = G.s.taken; let any = false
      for (const b of trees) { const on = resting(G.s.taken, b.i, G.s.day) > 0; any ||= on; if (!on && b !== t) cuts.delete(b.i); placeNotch(notches.current, b, on ? 1.2 : 0) }
      notches.current.visible = any
    }
    if (!t || !root.current) { chips.current.visible = leaves.current.visible = false; return }
    now.leans ??= treeInstances(root.current, t.pos)
    // ---------- she steps in to the trunk, and out again when the hatchet is down ----------
    const P = now.P
    if (P && (HOME.inside || HOME.alt || now.day !== G.s.day)) { now.P = null; if (!now.given) { now.tree = null; s.cut = 0; leanTree(now.leans, now.axis, 0); return } }
    if (now.P) { const k = smooth(e, .02, .42); P.n.copy(now.from).lerp(now.to, k).normalize(); if (e >= CHOP.dur) now.P = null }
    leanTree(now.leans, now.axis, birchLean(e))
    // ---------- the notch opens with each stroke ----------
    const cut = CHOP.hits.filter(h => e >= h).length
    if (cut && s.cut !== cut) {
      s.cut = cut; placeNotch(notches.current, t, [.6, .95, 1.2][cut - 1]); notches.current.visible = true
      if (e - CHOP.hits[cut-1] < .15) {
        const final = cut === CHOP.hits.length
        window.__tpAudio?.fx?.(final ? 'bark_split' : 'chop', {source:t.n,range:2.5,rate:1.08-.04*cut})
        if (final) window.__tpAudio?.fx?.('tree_rustle',{source:t.n,range:2.5,vol:.35})
      }
    }
    if (e >= LAST && !now.given) { now.given = true; give() }
    const out = _a.copy(cuts.get(t.i)), side = _b.crossVectors(t.n, out) // toward her, and her right as she faces the tree is -side
    // ---------- chips ----------
    chips.current.visible = cut > 0 && e < LAST + 1.6
    if (chips.current.visible) {
      for (let i = 0; i < CHIPS * 3; i++) {
        const h = CHOP.hits[Math.floor(i / CHIPS)], u = e - h, up = .3 + .5 * frac(i + 1, .618), across = (frac(i + 1, .381) * 2 - 1) * .5, off = .16 + .3 * frac(i + 1, .29)
        const land = (up + Math.sqrt(up * up + 2 * 3.4 * (CUT))) / 3.4, f = Math.min(Math.max(u, 0), land), y = Math.max(.008, CUT + up * f - 1.7 * f * f)
        _o.position.copy(t.ground).addScaledVector(t.n, y).addScaledVector(out, birchBark(t) + off * f).addScaledVector(side, across * f)
        _o.quaternion.setFromUnitVectors(Y, t.n); _o.rotateY(i * 2.4 + f * 5); if (u < land) _o.rotateX(f * (9 + i % 4 * 3))
        const w = u <= 0 ? 0 : (.013 + .013 * frac(i + 1, .47)) * (1 - smooth(u, .85, 1.5)); _o.scale.set(w, w, w); _o.updateMatrix(); chips.current.setMatrixAt(i, _o.matrix)
      }
      chips.current.instanceMatrix.needsUpdate = true
    }
    // ---------- a few leaves drift down ----------
    leaves.current.visible = cut > 0 && e < END
    if (leaves.current.visible) {
      for (let i = 0; i < LEAVES; i++) {
        const from = CHOP.hits[i % 3] + .05 + frac(i + 1, .29) * .4, u = Math.max(0, e - from), k = Math.min(1, u / (FALL * (.75 + .3 * frac(i + 1, .73)))), a = i * 2.4, r = (.12 + .2 * frac(i + 1, .618)) * 1.25 * t.s, sway = Math.sin(u * 3 + i) * .06 * Math.min(1, u * 2)
        _o.position.copy(t.ground).addScaledVector(t.n, (.72 + .3 * frac(i + 1, .381)) * 1.25 * t.s * (1 - k) + .012).addScaledVector(out, Math.cos(a) * r + sway).addScaledVector(side, Math.sin(a) * r + sway * .6)
        _o.quaternion.setFromUnitVectors(Z, t.n); if (k < 1) { _o.rotateX(Math.sin(u * 4 + i) * .9); _o.rotateY(Math.cos(u * 3.2 + i * 2) * .8) } _o.rotateZ(i * 1.7 + (k < 1 ? u * 1.3 : 0))
        const w = (.017 + .008 * frac(i + 1, .47)) * Math.min(1, u * 8) * (1 - smooth(e, END - .7, END - .1)); _o.scale.set(w, w, w * .25); _o.updateMatrix(); leaves.current.setMatrixAt(i, _o.matrix)
      }
      leaves.current.instanceMatrix.needsUpdate = true
    }
    // ---------- the finds drop beside the trunk, wait until she has lowered the hatchet, and hop into her satchel ----------
    if (e > .1 && !s.models) s.models = GIFTS.map(([id]) => { const m = fieldAsset(id); m.userData.size = m.scale.x * SIZE; m.visible = false; pile.current.add(m); return m })
    if (now.gifts) s.models.forEach((m, i) => {
      const [along, toward, turn] = SPOTS[i], drop = Math.min(1, (e - LAST - i * .05) / .5), up = Math.min(1, Math.max(0, (e - CHOP.dur + .1 - i * .16) / .42)); if (drop <= 0) return
      if (up > 0 && !now.gifts[i].heard) { now.gifts[i].heard = true; activity(pickupSound(null, now.gifts[i].id), .7) } // the sound she would make picking it up
      if (i === now.gifts.length-1 && up === 1 && !now.bagged) {
        now.bagged = true
        if (e < CHOP.dur + .1 + i*.16 + .42 && !HOME.inside && !HOME.alt) window.__tpAudio?.play?.('bag')
      }
      m.visible = up < 1; const b = drop * (2 - drop)
      m.position.copy(t.ground).addScaledVector(out, birchBark(t) + toward * b).addScaledVector(side, -along * b).addScaledVector(t.n, (CUT * (1 - drop) + .3 * drop * (1 - drop)) + .004)
      m.quaternion.setFromUnitVectors(Y, t.n); m.rotateY(turn * 2 + (1 - drop) * 4)
      if (up > 0) { HOME.playerObj?.localToWorld(_p.copy(HIP)); pile.current.worldToLocal(_p); const k = up * up * (3 - 2 * up); m.position.lerp(_p, k).addScaledVector(t.n, .16 * Math.sin(Math.PI * up)) }
      m.scale.setScalar(m.userData.size * Math.min(1, drop * 3 + .2) * (1 - .7 * up * up))
      const g = now.gifts[i]; if (up >= 1 && !g.told) { g.told = true; toast(g.text, g.id); if (i === GIFTS.length - 1) toast(`This birch needs ${REST} days of rest.`, 'leaf') }
    })
    if (e >= END) { now.tree = null; now.leans = null; now.gifts = null; s.cut = 0; clear() }
  })
  return <>
    <instancedMesh ref={notches} args={[notch, wood, trees.length]} visible={false} frustumCulled={false} />
    <instancedMesh ref={chips} args={[chip, mat, CHIPS * 3]} visible={false} frustumCulled={false} />
    <instancedMesh ref={leaves} args={[LEAF, mat, LEAVES]} visible={false} frustumCulled={false} />
    <group ref={pile} />
  </>
}
