// Clumps she can pick, still growing: one set of instances per kind, and a picked one is gone until it grows back. The place keeps the
// rules (gladeWork.js, heatherWork.js) and offers the prompts; this draws what is still there and glints on the nearest one, and `gather` is
// how she picks one.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CATALOG, makeProp, mkOutline } from '../props/kit.js'
import { propInstances } from '../props/instances.js'
import { ACT } from '../act.js'
import { NEAR } from '../game/near.js'
import { notePickup } from '../game/prompt/hints.js'
import { G, add } from '../game/store.js'
import { handsFree } from './shakeTrees.jsx'

const NONE = new THREE.Matrix4().makeScale(0, 0, 0)
/** her usual pick-up (collections/satchel.js): she lifts it in her hand and tucks it into her satchel, and it is hers as it goes in.
 *  take: marks it as picked; false if somebody beat her to it */
export function gather(item, n, take, i = 0) {
  G.gatherAt?.(item, n, () => { if (!take()) return; add(item, 1, 'pickup'); notePickup(G.s.hints, item, G.s.day); G.onGather?.(item); G.onActivity?.('gather') })
  hand.item = item; hand.i = i
}
const hand = { item: '', i: 0 }
/** has her hand just closed on this one? whole: the piece on the ground is the find itself, so the one she lifts takes over as she reaches */
export const inHand = (item, i = 0, whole = false) => hand.item === item && hand.i === i && ACT.stow?.sp.item === item && (whole || !!ACT.stow.gripped)
/** what the shared find cue (collections/findCue.js) needs to know of each clump; a place gives one to its prompt as `find`.
 *  out: for one that grows out of a wall or a stump, how far in front of it its glint sits; the others have theirs above the grass.
 *  wide: wider than she is, so it needs no golden shape drawn over her while she stands in front of it */
export const findsAt = (item, at, { out = 0, wide = false } = {}) => at.map((m, i) => ({ id: `${item}-${i}`, item, i, out, wide, zone: out ? 'open' : 'meadow', spin: i * 2.4, pos: new THREE.Vector3().setFromMatrixPosition(m), show: null, model: null, lit: false }))
/** One stretch of ground each: give a find that grows all round the planet one set per place, inside that place's Cull, or all of them always draw.
 *  at: where each one stands (matrices). finds: findsAt(…). there(i): is it still growing? It leaves the ground as her hand closes on it.
 *  The cue lights one object, so the clump it is on steps out of the instances as a model of its own (show) for as long as it is asked for */
export function Growing({ item, prop, at, finds, there, whole }) {
  const shown = useRef('')
  const set = useMemo(() => propInstances(prop, {}, at, { cull: true }), [prop, at])
  useEffect(() => () => set.children.forEach(m => m.isInstancedMesh && m.dispose()), [set])
  useEffect(() => {
    const seek = ({ P, pp, glint, focus }) => {
      if (!handsFree(P)) return
      for (let i = 0; i < finds.length; i++) {
        const f = finds[i], d = pp.distanceTo(f.pos)
        if ((d < 1.75 || focus?.item === item) && there(i)) {
          if (focus?.item === item) focus.offer(f.pos)
          if (d < 1.75) glint(f, d)
        }
      }
    }
    finds.forEach((f, i) => { f.show = () => { f.lit = true; f.model ||= single(prop, at[i], set, f.out); f.model.visible = true; return f.model } })
    NEAR.add(seek)
    return () => { NEAR.delete(seek); for (const f of finds) { f.model?.removeFromParent(); f.show = f.model = null; f.lit = false } }
  }, [prop, at, finds, there, set])
  useFrame(() => {
    let now = ''
    finds.forEach((f, i) => {
      const here = there(i) && !inHand(item, f.i, whole)
      if (f.model) f.model.visible = here && f.lit
      now += here && !f.lit ? 1 : 0; f.lit = false
    })
    if (now === shown.current) return
    shown.current = now
    for (const m of set.children) if (m.isInstancedMesh) { at.forEach((a, i) => m.setMatrixAt(i, now[i] === '1' ? a : NONE)); m.instanceMatrix.needsUpdate = true }
  })
  return <primitive object={set} />
}
// some have no ink of their own (flowers) or none that shows (on a stump), so theirs is drawn only while lit: no width at all until the cue gives it some
const RIM = mkOutline(0); RIM.userData.rim = .009
// one clump by itself, lit just like the instances around it
function single(prop, matrix, set, out) {
  const model = new THREE.Group(), body = makeProp(prop), like = set.children.find(m => m.isInstancedMesh)
  matrix.decompose(model.position, model.quaternion, body.scale)
  if ('rim' in CATALOG[prop].opts) for (const m of makeProp(prop, { rim: true }).children) if (m.userData.outline) { m.material = RIM; body.add(m); break }
  body.position.z = -out; model.add(body); model.translateZ(out); set.add(model)
  model.traverse(m => { if (m.isMesh) { m.castShadow = like.castShadow; m.receiveShadow = like.receiveShadow } })
  return model
}
