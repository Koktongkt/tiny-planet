// The sprout tap marker: where a tap or click is sending her, indoors (room floor) and outdoors (planet surface).
// It drops in with a little overshoot, bobs and sways while she walks there, faces the camera, and lifts away when
// she arrives or the walk is cancelled. One component, two sources: `read()` gives the current goal (a new object per
// tap) as { p: position, up: surface normal } in the parent group's space, or null.
import * as THREE from 'three'
import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { O, tm, OUT } from './kit.jsx'
import { ROOM } from './state.js'

const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
// Shape each blade around a raised midrib. Both tips turn towards the light.
function blade(span, rise, width, curl) {
  const geo = new THREE.SphereGeometry(1, 20, 16)
  const length = Math.hypot(span, rise)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getY(i) + 1) / 2
    const cross = pos.getX(i), thick = pos.getZ(i)
    const arch = Math.sin(Math.PI * u)
    pos.setXYZ(i, span * u - span * curl * u ** 5 + cross * width * rise / length,
      rise * u - cross * width * span / length + curl * .02 * u ** 5,
      thick * .004 + arch * .011 - cross * cross * .005)
  }
  geo.computeVertexNormals()
  return geo
}
const V = (x,y,z) => new THREE.Vector3(x,y,z)
const stem = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
  V(0,0,0), V(-.003,.019,0), V(.001,.034,0), V(.004,.046,0)
]), 9, .0042, 8, false)
const leafA = blade(-.054,.044,.018,.03)
const leafB = blade(.05,.031,.014,.21)
const bud = blade(.009,.026,.005,.02)
const ring = new THREE.RingGeometry(.021,.027,40)
const PIN = { stem: tm('#789638'), leafA: tm('#a6bd47'), leafB: tm('#b8ce59'), bud: tm('#bacb68') }
const easeBack = (k) => { const c = 2.2; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2) }
const _cam = new THREE.Vector3(), _f = new THREE.Vector3(), _x = new THREE.Vector3(), _m = new THREE.Matrix4()

/** one size in the world: in room units on her floor, and the same in planet units outdoors (the room group is scaled by ROOM.S) */
export const PIN_ROOM = 1.2 * 0.85, PIN_PLANET = PIN_ROOM * ROOM.S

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
    if (S.goal) { const k = Math.min(1, S.t / (REDUCED ? 0.01 : 0.38)); y = 0.003 + (1 - easeBack(k)) * 0.3 + (REDUCED ? 0 : Math.sin(S.t * 4.2) * 0.001 * k); sc = 1; op = 0.28 * k }
    else { S.out = Math.min(1, S.out + dt / 0.3); const k = S.out; y = 0.003 + 0.07 * k * k; sc = 1 - k * k; op = 0.28 * (1 - k) }
    const sp = sprout.current; sp.position.y = y * size; sp.scale.setScalar(Math.max(0.001, sc) * size); sp.rotation.y = REDUCED ? 0 : Math.sin(S.t * 1.3) * 0.35 // a gentle sway
    mat.current.opacity = op / 0.28; shadow.current.position.y = 0.006 * size; shadow.current.scale.setScalar(size * (0.6 + 0.4 * Math.min(1, op / 0.28)))
  })
  return <group name="Tap sprout" ref={base} visible={false}>
    <mesh ref={shadow} geometry={ring} rotation-x={-Math.PI / 2} renderOrder={3}><meshBasicMaterial ref={mat} color="#ffedbe" polygonOffset polygonOffsetFactor={-2} transparent opacity={0} depthWrite={false} /></mesh>
    <group ref={sprout}>
      <O geo={stem} mat={PIN.stem} out={OUT.fine} />
      <group position={[.004,.044,0]}>
        <O geo={leafA} mat={PIN.leafA} out={OUT.fine} />
        <O geo={leafB} mat={PIN.leafB} out={OUT.fine} />
        <O geo={bud} mat={PIN.bud} out={OUT.fine} />
      </group>
    </group>
  </group>
}
