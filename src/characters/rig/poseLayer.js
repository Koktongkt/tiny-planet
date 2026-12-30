// Shared by everyone who does something with their hands: Sota and Ren (activities.js) and the villagers with moments
// (villagePoses.js). A pose places its items first, then `hold` reaches for a grip point on the item, so a hand never
// floats off it. Items sit in rig space (root bone, y up, facing +z); `floor` items stand on the ground beside them.
import { Group, Quaternion, Vector3 } from 'three'
import { reachHand } from '../../art/chibi/cartGrip.js'
import { smooth } from '../../animation/hobby.js'

const { cos, max, min } = Math
export const lerp = (a, b, k) => a + (b - a) * k
const v = new Vector3()
export const put = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz) }
export const REST = [-0.26, 0.12, -1.12, -0.46], HUG = [-0.8, 0.2, -1.2, -0.3]
// start = [upper x, upper z, fore x, fore z] chooses which way the elbow bends before the hand reaches
export function hold(B, S, side, item, x, y, z, start = REST) {
  const s = side === 'R' ? 1 : -1
  B['up' + side].rotation.set(start[0], 0, s * start[1]); B['fo' + side].rotation.set(start[2], 0, s * start[3])
  for (let i = 0; i < 4; i++) reachHand(B, S, side, item.localToWorld(v.set(x, y, z)))
}
export const arm = (B, side, x, z, f, fz = 0) => { const s = side === 'R' ? 1 : -1; B['up' + side].rotation.set(x, 0, s * z); B['fo' + side].rotation.set(f, 0, s * fz) }
// bend both knees by a (radians) and drop the body to keep the feet down
export function crouch(B, S, a, split = 0) {
  const th = S.hipY - S.knY, sh = S.knY - S.anY
  for (const k of ['L', 'R']) { const t = a + (k === 'L' ? split : -split); B['th' + k].rotation.x = -t; B['sh' + k + 'n'].rotation.x = 2 * t * 0.95; B['ft' + k].rotation.x = -0.9 * t }
  B.root.position.y -= (th + sh) * (1 - cos(a))
}

const BONES = ['root', 'hips', 'chest', 'head', 'upL', 'upR', 'foL', 'foR', 'thL', 'thR', 'shLn', 'shRn', 'ftL', 'ftR']
const idle = { pose: 'free', t: 0, u: 0, turn: 0, talking: false }

/** One per mounted rig: owns its items and frees them with dispose(). An item is made the first time it is needed, or at
 * once with `eager`, so the rig's surface pass can see it. `before(B, st)` moves the body under every pose. */
export function poseLayer(S, poses, build, { onRight, before, eager } = {}) {
  const group = new Group(), floor = new Group(), items = {}
  const make = (k, onFloor) => { const it = items[k] = build[k](); it.visible = false; it.userData.full = it.scale.x; (onFloor ? floor : group).add(it) }
  if (eager) for (const k in build) make(k)
  const from = BONES.map(() => new Quaternion()), rootFrom = new Vector3(), shown = new Quaternion(), h = { t: 0, u: 0, step: 0, turn: 0, live: true, talk: 0 }
  let current = eager ? null : poses.free, blend = 1, length = 0.35, last = null, moved = false
  return {
    group, floor, items,
    pose(B, st) {
      const now = st.hobby || idle, p = poses[now.pose] || poses.free, clock = st.clock ?? st.t, dt = last == null ? 0 : max(0, min(0.1, clock - last)) // st.clock: for those whose st.t is the time within a job
      last = clock
      if (moved) { B.root.position.x = B.root.position.z = B.root.rotation.y = B.root.rotation.z = 0 } // the rig only resets height and lean
      moved = !!p.pose
      if (p !== current) {
        if (current) { const held = eager || current.pose || blend < 1 // after a rest the rig itself is where they are
          BONES.forEach((k, i) => from[i].copy(held && B[k].userData.last || B[k].quaternion)); rootFrom.copy(held && B.root.userData.lastAt || B.root.position); blend = 0; length = p.slow || current.slow ? 0.75 : 0.32 }
        current = p
        for (const k of p.items || []) if (!items[k]) make(k)
        for (const k of p.floor || []) if (!items[k]) make(k, true)
      }
      st.face = p.gasp && now.t > p.gasp ? p.calm ||= { ...p.face, mood: 'happy' } : typeof p.face === 'function' ? p.face(now) : p.face || null
      blend = min(1, blend + dt / length)
      const k = smooth(blend)
      for (const key in items) { // items come out and go away with the change of pose
        const it = items[key], on = !!(p.items?.includes(key) || p.floor?.includes(key)), size = (it.userData.k ?? 0) + (on ? 1 : -1) * dt / 0.24
        it.userData.k = max(0, min(1, size)); it.visible = it.userData.k > 0.02
        it.scale.setScalar(it.userData.full * max(0.02, smooth(it.userData.k)))
      }
      before?.(B, st)
      h.t = now.t; h.u = now.u; h.live = !now.still; // the studio holds the approved picture
      h.turn = now.turn; h.seat = now.seat; h.bee = now.bee; h.step = st.move > 0.05 ? Math.sin(2 * st.phase) * st.move : 0
      h.talk = max(0, min(1, h.talk + (now.talking ? 1 : -1) * dt / 0.3))
      const wave = st.act === 'wave' && onRight?.has(now.pose) // hands full on the right: wave with the left
      if (wave) { const { upR, foR, upL, foL } = B; upL.rotation.set(upR.rotation.x, -upR.rotation.y, -upR.rotation.z); foL.rotation.set(foR.rotation.x, -foR.rotation.y, -foR.rotation.z) }
      p.pose?.(B, S, items, h)
      BONES.forEach((key, i) => {
        const b = B[key]
        if (k < 1) b.quaternion.copy(shown.copy(from[i]).slerp(b.quaternion, k))
        ;(b.userData.last ||= new Quaternion()).copy(b.quaternion)
      })
      if (k < 1) { B.root.position.lerpVectors(rootFrom, B.root.position, k); moved = true }
      ;(B.root.userData.lastAt ||= new Vector3()).copy(B.root.position)
    },
    /** nothing on show and nothing easing: the caller may skip `pose` until the next one */
    get idle() { return !current?.pose && blend >= 1 && Object.values(items).every(it => !it.visible) },
    /** lets go of what nobody is holding; it is made again when it is next needed. Returns the bytes freed. */
    trim() {
      let bytes = 0
      for (const k in items) if (!items[k].visible && !current?.items?.includes(k) && !current?.floor?.includes(k)) {
        const buffers = new Set()
        items[k].traverse(o => { if (!o.geometry) return; for (const a of [o.geometry.index, ...Object.values(o.geometry.attributes)]) if (a) buffers.add(a.array); o.geometry.dispose() })
        for (const a of buffers) bytes += a.byteLength
        items[k].removeFromParent(); delete items[k]
      }
      return bytes
    },
    dispose() {
      for (const g of [group, floor]) { g.removeFromParent(); g.traverse(o => o.geometry?.dispose()) }
    },
  }
}
