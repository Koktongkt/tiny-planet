import { Box3, Vector3, Matrix4, Quaternion } from 'three'
import {activity,pickupSound,stopActivity} from './activity.js'
import { samplePickup, pickupAttempt } from './contact.js'
import { gatherPlan, shapeGather, GATHER_PACE } from './gatherMotion.js'
import { reachHand } from '../art/chibi/cartGrip.js'
import { faceClearance } from './clearance.js'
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
  const head=new Vector3(), nearest=new Vector3(), correction=new Vector3(), palm=new Vector3()
  const separate=faceClearance(), frontAxis=new Vector3()
  const plant = stance(), focus = pickupFocus(), solve = makeGrip()
  const source = new Vector3(), carry = new Vector3(), held = new Vector3(), bag = new Vector3()
  const aim = new Vector3(), centre = new Vector3(), offset = new Vector3(), frame = {}
  const box = new Box3(), part = new Box3(), inv = new Matrix4(), local = new Matrix4()
  return function begin(sp, prop, player, pose, commit, options={}) {
    const plan = gatherPlan(sp.item,pose || legacy[sp.item] || (fits[sp.item] ? sp.item : 'mushroom'),options)
    const m={}, target=new Vector3(), q=new Quaternion(), rot=prop.quaternion.clone()
    const base=options.base, rest=base?.quaternion.clone()
    const tool=plan.tool && options.tools?.get(plan.tool)
    const localCentre=new Vector3()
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
    localCentre.copy(centre).applyQuaternion(q.copy(rot).invert())
    // A live catch flies in to her hands while she reaches.
    const flight = options.from && new Vector3().copy(options.from).sub(centre)
    const span = box.getSize(offset).multiplyScalar(size)
    const tall=span.y>.16, bundle=plan.kind==='gather'||plan.kind==='cut'
    const edge = Math.max(depth, Math.min(.094, Math.max(span.x,span.z)*.38))
    const top = plan.kind==='berry' ? 0 : tall&&!options.baseline ? .008 : Math.min(.055,span.y*.36)
    const axis=new Vector3()
    const ground = smooth((.173-player.worldToLocal(prop.parent.localToWorld(aim.copy(origin).add(centre))).y)/.126)
    // When both boots are already over the find, grip its forward edge.
    // Reaching behind her ankles would put the contact outside her arm span.
    const distance=Math.hypot(aim.x,aim.z)
    const forward=options.baseline?1:smooth((distance-.025)/.115)
    const clearance=(tall&&!options.baseline?Math.max(edge,.06):edge)*forward
    const gripOffset=clearance+(plan.kind==='berry'?.024*forward:0)-(1-forward)*Math.min(edge,.036)
    if(!options.baseline){
      const extra=Math.max(0,aim.z-.20)
      plan.shift=forward*Math.min(.32,extra*3+(plan.item==='wood'?0:plan.kind==='hive'?.26:plan.item==='shell'?.21:.15))
    }
    const up = new Vector3()
    const half = plan.item === 'shell' ? .022 : .044
    let gripped = false, stored = false
    const attempt = pickupAttempt(plan, () => {
      gripped = true
      activity(pickupSound(plan.kind,sp.item),plan.repeat?.56:.83,undefined,'pickup')
      action.gripped=true
    }, () => {
      stored = true
      prop.visible = false
      commit()
      globalThis.window?.__tpAudio?.play?.('bag')
    })
    const support=new Vector3()
    function targetPoint(from,x,y){
      return support.copy(from).addScaledVector(offset,x).addScaledVector(up,y)
    }
    // Work in the actual oriented model bounds, including the changing stow scale.
    // The face centre rotates around the neck. Include the cheeks and nose.
    function keepClear(B,S){
      if(options.baseline||prop.scale.x<.001)return
      B.head.localToWorld(head.subVectors(S.headC,B.head.userData.rest))
      const radius=S.headR.x*B.head.getWorldScale(nearest).x*1.24
      frontAxis.set(0,0,1).transformDirection(player.matrixWorld)
      if(!separate(prop,box,head,radius,frontAxis,up,tall&&frame.store<.4,correction))return
      if(!gripped||frame.store>.9)return
      // Keep the arm on the displaced grip, without stretching the skeleton.
      for(const side of plan.hand==='both'?'LR':plan.hand){
        B['fo'+side].localToWorld(palm.subVectors(S['hd'+side],S['el'+side]))
        reachHand(B,S,side,palm.add(correction))
      }
    }
    const action = {
      // elapsed and duration are in authored motion time. act.js advances it at this pace.
      sp, plan, frame, elapsed:0, duration:lead + plan.duration + recovery, pace:GATHER_PACE,
      sampleAction(st) {
        const t = Math.max(0,Math.min(1,(action.elapsed-lead)/plan.duration))
        st.actItem = plan.item
        st.actDur = plan.duration
        st.actT = t*plan.duration
        st.actW = smooth(t/plan.contact)*(1-smooth((t-.57)/.43))
      },
      cancel() {
        stopActivity('pickup')
        attempt.cancel()
        tool?.removeFromParent()
        if(base)base.quaternion.copy(rest)
        prop.quaternion.copy(rot)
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
        shapeGather(plan,frame,m)
        if(base){base.quaternion.copy(rest);base.rotateZ(m.bend)}
        plant(B,S,plan,t,plan.kind==='berry'?Math.max(.36,ground):ground)
        B.chest.rotation.x+=.075*m.load
        st.life.R.bag.localToWorld(bag.set(plan.hand==='L'?-.047:.003,.038,.008))
        prop.parent.localToWorld(aim.copy(origin).add(centre))
        up.set(0,1,0).transformDirection(player.matrixWorld)
        source.copy(aim).addScaledVector(offset.set(0,0,1).transformDirection(player.matrixWorld),-gripOffset).addScaledVector(up,top)
        source.addScaledVector(up,-m.press)
        const height=options.baseline?lift:Math.min(lift+m.y,(tall?.154:.174)+(plan.first?.009:0))
        const front=options.baseline?.084:Math.max(.084+m.z,tall?.145:.13)
        player.localToWorld(carry.set((plan.hand==='both'?0:plan.hand==='L'?-.077:.077)+m.x,height,front))
        const lifting = t >= plan.contact
        const approach = frame.reach
        if (lifting) { carry.lerp(source,frame.reach); frame.reach=1 }
        solve(B,S,plan,frame,lifting?carry:source,bag,half*(1-.65*frame.store),held,lifting?null:carry)
        if(tool){
          const c=plan.contact, swing=smooth((t-c+.18)/.18)
          const w=smooth(t/.13)*(1-smooth((t-c)/.19))
          const chip=plan.kind==='chip', cut=plan.kind==='cut'
          player.worldToLocal(target.copy(aim))
          target.x+=cut?.105-.13*swing:chip?.155-.086*swing:.052
          target.y+=(chip?.064*(1-swing):.034*(1-swing))+.026
          target.z=Math.max(.089,target.z-(chip?.056:.081))
          target.y=Math.min(target.y,chip?.218:.185)
          player.localToWorld(target)
          B.foR.localToWorld(offset.subVectors(S.hdR,S.elR))
          target.lerp(offset,1-w)
          reachHand(B,S,'R',target)
          if(tool.parent!==B.foR)B.foR.add(tool)
          tool.position.subVectors(S.hdR,S.elR)
          tool.scale.setScalar(w)
          tool.visible=w>.005
          tool.quaternion.copy(B.foR.getWorldQuaternion(q).invert()).multiply(player.getWorldQuaternion(q))
          tool.rotateY(cut?-.64+.9*swing:chip?.25-.68*swing:-.37)
          tool.rotateX(chip?-.32+.67*swing:.22)
        }
        if(m.support){
          const side=plan.kind==='excavate'?'R':'L'
          B['fo'+side].localToWorld(target.subVectors(S['hd'+side],S['el'+side]))
          offset.set(1,0,0).transformDirection(player.matrixWorld)
          target.lerp((plan.kind==='brush'||side==='R'?targetPoint(held,m.stroke-.018,.018):targetPoint(aim,-.055,-.022)),m.support)
          reachHand(B,S,side,target)
        }
        offset.set(0,0,1).transformDirection(player.matrixWorld).multiplyScalar(clearance)
        // Reach the edge of the source before detaching. The visible centre
        // stays outside her coat until the find passes into the satchel.
        const contact = held.distanceTo(source) <= .115
        const atBag = held.distanceTo(bag) < .065
        if(options.preview){
          gripped=t>=plan.contact
          stored=t>=plan.deposit
          prop.visible=!stored
          prop.position.copy(origin)
          prop.scale.setScalar(size)
        }else attempt.step(frame,contact,atBag)
        prop.quaternion.copy(rot)
        prop.rotateY(m.yaw)
        if(bundle){
          // Tilt long stems away from her eyes even when their field yaw changes.
          axis.set(1,0,0).transformDirection(player.matrixWorld)
          axis.applyQuaternion(prop.parent.getWorldQuaternion(q).invert())
          const turn=.52*m.work+.79*m.lift*(1-frame.store)
          prop.quaternion.premultiply(q.setFromAxisAngle(axis,turn))
        }else prop.rotateX(m.pitch)
        prop.rotateZ(bundle?.12*(m.roll+m.bend):m.roll+m.bend)
        target.copy(localCentre).applyQuaternion(prop.quaternion)
        if(!gripped){
          prop.position.copy(origin).add(centre).sub(target)
          if(flight){
            const arrive=smooth(t/plan.contact*1.2)
            prop.position.lerp(flight,1-arrive)
            prop.scale.setScalar(size*(.4+.6*arrive))
          }
        }
        const scale = 1-smooth((frame.store-.17)/.83)
        // Grasp narrow stalks at their stem, inside the wider leaf silhouette.
        const gripDepth = plan.item === 'rice' ? (options.baseline?.46:.42) : 1
        held.addScaledVector(offset,scale*gripDepth).addScaledVector(up,-top*approach*(1-frame.store))
        if(tall&&lifting&&frame.store<.4&&!options.baseline){
          const floor=aim.dot(up)+.012*m.lift
          held.addScaledVector(up,Math.max(0,floor-held.dot(up))*(1-smooth(frame.store/.4)))
        }
        focus(B.head,st.life,plan,frame,seconds,aim,held,bag)
        if(stored)return
        if(!gripped){keepClear(B,S);return}
        const liftWeight = smooth((t-plan.contact)/.085)
        prop.parent.worldToLocal(prop.position.copy(held))
        prop.position.addScaledVector(target,-scale).lerp(origin,1-liftWeight)
        prop.scale.setScalar(size*scale)
        keepClear(B,S)
      }
    }
    return action
  }
}
