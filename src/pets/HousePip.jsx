import { idleAttention } from './gaze.js'
import { leaveGround, pawContact, drivePip } from './pipMotion.js'
import {roomActors} from '../physics/actorSpace.js'
import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { HOME, clearFloorLine, freeAt, resolve } from '../home/state.js'
import { newNav, navStep } from './catNav.js'
import { DOG_CFG } from './dogConfig.js'
import { newPet, POSE0, Quadruped } from './Quadruped.jsx'
import { visit, finishVisit, meet, meetDog, dogGreeting } from './houseVisit.js'
import { CAT } from './catState.js'

const still = { arrived: true }
const doorstep = [0, 1.37]
// Small, rounded tongue follows the actual muzzle. The painted face alone is
// nearly edge-on during the greeting. Only the indoor rig needs this mesh.
function Lick({st}) {
  const tip = useRef()
  useFrame(() => {
    const k = visit.pair ? st.p.tongue : 0
    tip.current.visible = k > .12
    if (!tip.current.visible) return
    tip.current.position.set(0, -.019 + .004*k, .068 + .024*k)
    tip.current.scale.set(.009, .0055, .009 + .021*k)
    tip.current.rotation.x = -.26*k
  })
  return <mesh ref={tip} visible={false}><sphereGeometry args={[1,12,8]}/><meshBasicMaterial color="#ee8380" /></mesh>
}
const mat = [-.26, 1.05]
const places = { sleep: [.165, .70], read: [-.76,.565], tea: [-.45,-.23], log: [-.46,-.53] }
const stops = [mat, places.read, places.tea, places.sleep, [.27,.32], [-.18,.12]]
const companions = [HOME.hp, CAT]
const clear = (x,z,a,b) => clearFloorLine(x,z,a,b,.085)
const free = (x,z) => freeAt(x,z,.09)
const angle = a => Math.atan2(Math.sin(a), Math.cos(a))

// The yard is culled indoors. Share Pip's rig and gait without overwriting
// the outdoor controller's planet coordinates, fetch state or route.
export default function HousePip() {
  const group = useRef()
  const st = useMemo(newPet, [])
  const dog = useMemo(() => ({ x: mat[0], z: mat[1], yaw: Math.PI, nav: newNav(), target: mat, rest: 0, linger: 0 }), [])
  useFrame((_, delta) => {
    st.frozen = !HOME.inside || !visit.active
    if (st.frozen) {
      leaveGround(st,dog)
      roomActors.remove(dog)
      group.current.visible = false
      dog.arrived = false
      return
    }
    if (!dog.arrived) {
      Object.assign(dog, { x: 0, z: doorstep[1], yaw: Math.PI, nav: newNav(), arrived: true, follow: 0, decide: 3, target: mat, linger: 0, rest: 0 })
      Object.assign(st.p, POSE0)
    }
    // Walk across the threshold as the door opens, and back through it on departure.
    visit.door = visit.elapsed < 1.25 || (visit.leaving && dog.z > 1 && Math.abs(dog.x) < .35)
    group.current.visible = visit.elapsed > .32
    if (!group.current.visible) return
    const dt = Math.min(delta, .05)
    const hp = HOME.hp, g = st.goal
    const kind = window.__homeAct?.A.doing
    const spot = places[kind]
    const pair = meet(visit, CAT, dt, !kind && !HOME.busy && !hp.target &&
      Math.hypot(hp.x + .19, hp.z - .55) > .31 && free(-.30,.55) && free(-.075,.55))
    if (visit.leaving) dog.target = doorstep
    else if (pair) dog.target = meetDog
    else if (spot) {
      dog.target = spot
      dog.linger = kind === 'log' ? 18 : 6
    } else if ((dog.linger -= dt) <= 0) {
      dog.decide -= dt
      if (dog.decide <= 0) {
        const roll = Math.random()
        dog.follow = roll < .14 ? 3 + Math.random()*4 : 0
        dog.decide = dog.follow || (roll < .57 ? 8 : 4) + Math.random()*4
        if (!dog.follow) {
          const choices = stops.filter(([x,z]) => free(x,z) && Math.hypot(x-dog.x,z-dog.z) > .24)
          dog.target = choices[Math.floor(Math.random()*choices.length)] || mat
        }
      }
      if (dog.follow > 0) {
        dog.follow -= dt
        const x = hp.x - .33*Math.sin(hp.yaw), z = hp.z - .33*Math.cos(hp.yaw)
        if (free(x,z) && Math.hypot(x-dog.target[0],z-dog.target[1]) > .12) dog.target = [x,z]
      }
    }
    const [x,z] = dog.target
    const beforeTurn=dog.yaw
    const step = pair?.dogReady ? still : navStep(dog.nav,dog,x,z,{dt, free, clear, pace:.48, r:pair ? .018 : .045})
    if (visit.leaving && step.arrived) {
      finishVisit(visit)
      group.current.visible = false
      return
    }
    const d = Math.hypot(hp.x-dog.x,hp.z-dog.z)
    Object.assign(g, POSE0)
    const walking = step.move > 0
    st.speed = walking ? step.move * step.speed : 0
    if (walking || pair) dog.gz=null
    if (walking) {
      dog.rest = 0
      dog.x += Math.sin(dog.yaw) * st.speed * dt
      dog.z += Math.cos(dog.yaw) * st.speed * dt
      st.phase += dt * st.speed * 1.5 / DOG_CFG.stride
      g.tailWag = .58
    } else if (pair && step.arrived) {
      pair.dogReady = true
      if (pair.catReady) {
        // Correct the two independent navigation tolerances before the lick.
        const k = Math.min(1, dt * 9)
        dog.x += (CAT.x - .194 - dog.x) * k
        dog.z += (CAT.z - dog.z) * k
      }
      dog.yaw += angle(Math.PI / 2 - dog.yaw) * Math.min(1, dt * 6)
      dogGreeting(g, pair.t)
    } else {
      dog.rest += dt
      const calm = !kind || kind === 'sleep' || kind === 'read'
      const down = calm && dog.follow <= 0 && dog.rest > 1.2 && (!!kind || d >= .33)
      g.sit = down ? 0 : 1
      g.lie = down ? 1 : 0
      g.eyes = down && dog.rest > 2.2 ? .05 : 1
      g.headPitch = down ? .25 : -.12
      const curious = (kind === 'feed' || kind === 'cook') && dog.rest<1.6
      g.headTilt = curious ? .32 : 0
      g.tailWag = curious ? .9 : down ? .04 : .29
      g.tailSpeed = curious ? 9 : 3
      if (curious) {
        const look = HOME.pose?.anchor || hp
        dog.yaw += angle(Math.atan2(look.x-dog.x, look.z-dog.z)-dog.yaw) * Math.min(1,dt*5)
      } else if (!down) {
        const bearing=angle(Math.atan2(hp.x-dog.x,hp.z-dog.z)-dog.yaw)
        idleAttention(dog,g,'sit',dog.rest,dt,bearing)
      } else dog.gz=null
    }
    drivePip(st,angle(dog.yaw-beforeTurn),dt)
    if (pawContact(st) && d < 1.1 && !HOME.fade) {
      window.__tpAudio?.fx?.('paws',{vol:.48*(1-d/1.1),pan:.7*Math.tanh(dog.x-hp.x)})
    }
    for (const other of companions) {
      if (other.y > .04) continue
      const dx = dog.x-other.x, dz = dog.z-other.z, gap = Math.hypot(dx,dz)
      if (gap > 0 && gap < .19) {
        dog.x += dx * (.19-gap)/gap
        dog.z += dz * (.19-gap)/gap
      }
    }
    resolve(dog,.085)
    roomActors.floor(dog,.109,p=>free(p.x,p.z))
    group.current.position.set(dog.x,0,dog.z)
    group.current.rotation.y = dog.yaw
  })
  return <group name="Pip indoors" ref={group} visible={false} scale={.82}><Quadruped pipRest cfg={DOG_CFG} st={st} headAccessory={<Lick st={st} />}/></group>
}
