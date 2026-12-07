// The sprout tap marker: where a tap or click is sending her, indoors (room floor) and outdoors (planet surface).
// It drops in with a little overshoot, bobs and sways while she walks there, faces the camera, and lifts away when
// she arrives or the walk is cancelled. One component, two sources: `read()` gives the current goal (a new object per
// tap) as { p: position, up: surface normal } in the parent group's space, or null.
import * as THREE from 'three'
import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { O, GEO, tm, OUT } from './kit.jsx'
import { ROOM } from './state.js'

const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const PIN = { stem: tm('#6fa04a'), leafA: tm('#8cc35a'), leafB: tm('#a8d66d') }
const easeBack = (k) => { const c = 2.2; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2) }
const _cam = new THREE.Vector3(), _f = new THREE.Vector3(), _x = new THREE.Vector3(), _m = new THREE.Matrix4()

/** one size in the world: in room units on her floor, and the same in planet units outdoors (the room group is scaled by ROOM.S) */
export const PIN_ROOM = 1.2, PIN_PLANET = PIN_ROOM * ROOM.S

/** outdoors: the ground tap she is walking to (App sets it with P.target; it shows while P.target is still that tap) */
export const TAP = { out: null }

export function SproutPin({ read, size }) {
  const base = useRef(), sprout = useRef(), shadow = useRef(), mat = useRef(), st = useRef({ goal: null, t: 0, out: 1 })
  const camera = useThree(s => s.camera)
  useFrame((_, dt) => {
    const S = st.current, g = read(), b = base.current; if (!b) return
    if (g && g !== S.goal) { S.goal = g; S.t = 0; S.out = 0; S.p = g.p.clone(); S.up = g.up.clone() } // a new tap: drop in again
    if (!g && S.goal) { S.goal = null; S.out = 0.0001 } // arrived / cancelled: lift away
    if (!S.goal && (S.out === 1 || S.out === 0)) { b.visible = false; S.out = 1; return }
    S.t += dt; b.visible = true
    // stand on the surface, turned so the leaves face the camera
    b.position.copy(S.p); b.parent.updateWorldMatrix(true, false); _cam.copy(camera.position); b.parent.worldToLocal(_cam)
    _f.copy(_cam).sub(S.p).addScaledVector(S.up, -_f.copy(_cam).sub(S.p).dot(S.up)); if (_f.lengthSq() < 1e-10) _f.set(1, 0, 0).cross(S.up)
    _f.normalize(); _x.crossVectors(S.up, _f); b.quaternion.setFromRotationMatrix(_m.makeBasis(_x, S.up, _f))
    let y, sc, op
    if (S.goal) { const k = Math.min(1, S.t / (REDUCED ? 0.01 : 0.38)); y = 0.03 + (1 - easeBack(k)) * 0.3 + (REDUCED ? 0 : Math.sin(S.t * 4.2) * 0.009 * k); sc = 1; op = 0.28 * k }
    else { S.out = Math.min(1, S.out + dt / 0.3); const k = S.out; y = 0.03 + 0.07 * k * k; sc = 1 - k * k; op = 0.28 * (1 - k) }
    const sp = sprout.current; sp.position.y = y * size; sp.scale.setScalar(Math.max(0.001, sc) * size); sp.rotation.y = REDUCED ? 0 : Math.sin(S.t * 1.3) * 0.35 // a gentle sway
    mat.current.opacity = op; shadow.current.position.y = 0.006 * size; shadow.current.scale.setScalar(0.035 * size * (0.6 + 0.4 * Math.min(1, op / 0.28)))
  })
  return <group ref={base} visible={false}>
    <mesh ref={shadow} geometry={GEO.circ} rotation-x={-Math.PI / 2} renderOrder={3}><meshBasicMaterial ref={mat} color="#3b2621" transparent opacity={0} depthWrite={false} /></mesh>
    <group ref={sprout}>
      <O geo={GEO.cyl} mat={PIN.stem} out={OUT.fine} position={[0, 0.03, 0]} scale={[0.0055, 0.06, 0.0055]} />
      <O geo={GEO.sph} mat={PIN.leafA} out={OUT.fine} position={[-0.026, 0.07, 0]} rotation={[0, 0, 0.55]} scale={[0.032, 0.014, 0.008]} />
      <O geo={GEO.sph} mat={PIN.leafB} out={OUT.fine} position={[0.022, 0.066, 0]} rotation={[0, 0, -0.5]} scale={[0.027, 0.012, 0.008]} />
    </group>
  </group>
}
