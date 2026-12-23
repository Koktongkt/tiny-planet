import { Box3, Vector3, Matrix4 } from 'three'
import { satchelPlan, samplePickup, pickupAttempt } from './contact.js'
import { makeGrip } from './grip.js'
import { pickupFocus, lead, recovery } from './gaze.js'
import { fits, stance, smooth } from './stance.js'

// Existing inventory keys without a C+ model use the closest studio grip.
const legacy = {
  driftwood:'wood', stone:'wood', reed:'rice', bamboo:'rice', herbs:'flower',
  bamboo_shoot:'flower', tea:'flower', clay:'shell', moss:'shell', shard:'crystal'
}

// One player, one solver. All prop coordinates are local to the planet, while
// palm, gaze and moving satchel targets are solved in world space.
export function satchelController() {
  const plant = stance(), focus = pickupFocus(), solve = makeGrip()
  const source = new Vector3(), carry = new Vector3(), held = new Vector3(), bag = new Vector3()
  const aim = new Vector3(), centre = new Vector3(), offset = new Vector3(), frame = {}
  const box = new Box3(), part = new Box3(), inv = new Matrix4(), local = new Matrix4()
  return function begin(sp, prop, player, pose, commit) {
    const plan = satchelPlan(pose || legacy[sp.item] || (fits[sp.item] ? sp.item : 'mushroom'))
    const [, , , , depth, lift] = fits[plan.item]
    const origin = prop.position.clone(), size = prop.scale.x
    prop.updateWorldMatrix(true,true)
    inv.copy(prop.matrixWorld).invert()
    box.makeEmpty()
    prop.traverseVisible(mesh => {
      if (!mesh.isMesh || mesh.userData.olMine) return
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      box.union(part.copy(mesh.geometry.boundingBox).applyMatrix4(local.multiplyMatrices(inv,mesh.matrixWorld)))
    })
    box.getCenter(centre).multiplyScalar(size).applyQuaternion(prop.quaternion)
    const span = box.getSize(offset).multiplyScalar(size)
    const clearance = Math.max(depth, Math.min(.094, Math.max(span.x,span.z)*.38))
    const top = Math.min(.055,span.y*.36)
    const ground = smooth((.173-player.worldToLocal(prop.parent.localToWorld(aim.copy(origin).add(centre))).y)/.126)
    const up = new Vector3()
    const half = plan.item === 'shell' ? .022 : .044
    let gripped = false, stored = false
    const attempt = pickupAttempt(plan, () => { gripped = true }, () => {
      stored = true
      prop.visible = false
      commit()
    })
    const action = {
      sp, elapsed:0, duration:lead + plan.duration + recovery,
      sampleAction(st) {
        const t = Math.max(0,Math.min(1,(action.elapsed-lead)/plan.duration))
        st.actItem = plan.item
        st.actDur = plan.duration
        st.actT = t*plan.duration
        st.actW = smooth(t/plan.contact)*(1-smooth((t-.57)/.43))
      },
      cancel() {
        attempt.cancel()
        prop.position.copy(origin)
        prop.scale.setScalar(size)
        prop.visible = !stored
      },
      pose(B,st,S) {
        if (!st.life?.R?.bag || st.act !== 'pick' || !prop.parent) return
        const seconds = action.elapsed - lead
        samplePickup(plan,seconds,frame)
        const t = frame.t
        frame.release = smooth((seconds-plan.deposit*plan.duration)/(.06*plan.duration+recovery))
        plant(B,S,plan,t,ground)
        st.life.R.bag.localToWorld(bag.set(plan.hand==='L'?-.047:.003,.038,.008))
        prop.parent.localToWorld(aim.copy(origin).add(centre))
        offset.set(0,0,1).transformDirection(player.matrixWorld).multiplyScalar(clearance)
        up.set(0,1,0).transformDirection(player.matrixWorld)
        source.copy(aim).sub(offset).addScaledVector(up,top)
        player.localToWorld(carry.set(plan.hand==='both'?0:plan.hand==='L'?-.077:.077,lift,.084))
        const lifting = t >= plan.contact
        const approach = frame.reach
        if (lifting) { carry.lerp(source,frame.reach); frame.reach=1 }
        solve(B,S,plan,frame,lifting?carry:source,bag,half*(1-.65*frame.store),held,lifting?null:carry)
        // Reach the edge of the source before detaching. The visible centre
        // stays outside her coat until the find passes into the satchel.
        const contact = held.distanceTo(source) <= .115
        const atBag = held.distanceTo(bag) < .065
        attempt.step(frame,contact,atBag)
        const scale = 1-smooth((frame.store-.17)/.83)
        // Grasp narrow stalks at their stem, inside the wider leaf silhouette.
        const gripDepth = plan.item === 'rice' ? .46 : 1
        held.addScaledVector(offset,scale*gripDepth).addScaledVector(up,-top*approach*(1-frame.store))
        focus(B.head,st.life,plan,frame,seconds,aim,held,bag)
        if (!gripped || stored) return
        const liftWeight = smooth((t-plan.contact)/.085)
        prop.parent.worldToLocal(prop.position.copy(held))
        prop.position.addScaledVector(centre,-scale).lerp(origin,1-liftWeight)
        prop.scale.setScalar(size*scale)
      }
    }
    return action
  }
}
