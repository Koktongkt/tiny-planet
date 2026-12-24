import {walkingPersonality} from './walkPersonality.js'
import {makeNotice} from './notice.js'
import {makeBump} from './bump.js'
import {calm,feelWind,makeWeather,wince} from './weather.js'
import {motionMemory,sampleMotion,walkingAction} from './controller.js'
import {Vector3} from 'three'
import {cast} from '../characters/villagers/cast.js'
import {response,secondaryMotion} from './secondary.js'
import {travelController} from './travel.js'
import {terrainSupport} from '../physics/support.js'
import {R,height} from '../world.js'

const silent={step(){},pose(){}}
const clamp=x=>Math.max(-1,Math.min(1,x))
const approaches=new Set(['wave','greet','chat','farmWave','teaWelcome','hatTip'])
const handsBusy=new Set(['lift','nose','wind','offerSeedling','takeStraw','yuiSeed','yuiStraw','pushCart','teaPour','hoe','plant'])
const pulse=x=>x<=0||x>=1?0:Math.sin(Math.PI*x)**2

// Signed local slope from a symmetric pair of samples. Reject discontinuities
// rather than trying to turn a stair edge into a very steep ramp.
function slope(v,n,axis){
  const size=.055/(R+height(n))
  const a=height(v.copy(n).addScaledVector(axis,size).normalize())
  const b=height(v.copy(n).addScaledVector(axis,-size).normalize())
  return Math.abs(a-b)>.055?0:(a-b)/.11
}
export function liveMotion(name,reduced){
  const profile=cast[name], gain=profile.strength*(reduced?.25:1)
  const accent=walkingPersonality(name,reduced) || silent
  const seller=name==='Mio'||name==='Nagi'
  const drive=secondaryMotion(name)
  const notice=makeNotice(name,reduced),bump=makeBump(reduced),weather=makeWeather(name,reduced),air=calm()
  const motion={pitch:0,roll:0,cloth:0,settle:0}
  const rig=response(name,motion)
  const scratch=new Vector3(),right=new Vector3(),prev=new Vector3(),scale=new Vector3(1,1,1)
  let forward=0,lateral=0,next=0,own=1
  const frame=motionMemory()
  let peak=0,land=0,ready=false
  const ground=terrainSupport((z,x)=>forward*z+lateral*x,scale,.04)
  const travel=travelController(name,ground,reduced)
  return {
    name,travel,secondary:rig,
    step(st,dt,n,fwd,full,flat,talking,social,sky){
      const a=st.act,m=st.move
      sampleMotion(frame,st,dt)
      if(a!=="play")peak=land=0
      st.talking=talking
      st.brake=frame.brake
      right.crossVectors(n,fwd).normalize()
      const turn=dt>0&&prev.lengthSq()?clamp(-prev.dot(right)/(dt*3)):0
      prev.copy(fwd)
      st.turn=turn*m
      const level=flat||!full
      next-=dt
      if(level||m<.01){forward=lateral=0;next=0}
      else if(next<=0){
        forward=slope(scratch,n,fwd)
        lateral=slope(scratch,n,right)
        next=.10
      }
      const carrying=st.millCarry||walkingAction(a)
      const busy=talking||st.cartGrips||st.holdBale||st.familyLink||st.sisterAct||st.fishAction||handsBusy.has(a)
      const time=st.t||0
      // In the world everyone shares the grass's gust. Cloth trails away from it.
      const live=!!st.sights&&!st.scene
      if(st.sights){feelWind(air,n,fwd,right);st.wind=air}
      // An authored scene takes the body over smoothly, and hands it back the same way.
      if(dt>0)own+=((st.scene?0:1)-own)*(1-Math.exp(-8*dt))
      const breeze=live?-air.along:(sky==='breezy'?.9:sky==='storm'?.65:.28)*
        Math.max(0,Math.sin(.73*time+1.1))**4*Math.sin(2.4*time)
      const cross=live?air.across:breeze
      const active=full&&!busy&&!carrying
      // Keep the shared gait and spring response. Only the harbour pulse
      // replaces the ambient wind, without adding a second body or hand pose.
      const gust=seller?(st.seaGust??0):0
      const sample=drive(Math.min(dt,.08),-Math.cos(2*st.phase)*m,st.brake,turn,breeze*(1-gust)+gust,land,cross*(1-gust)+gust)
      land=0
      const k=active?gain:0
      motion.pitch=sample.pitch*k
      motion.roll=sample.roll*k
      motion.cloth=sample.cloth*k
      motion.settle=sample.settle*k
      accent.step(st,dt,full&&!busy&&!social,n,right)
      bump.step(st,dt)
      st.startled=bump.age<1.7
      notice.step(st,dt,n,fwd,full)
      st.regard=notice.regard
      st.regard.oh=bump.surprise
      weather.step(st,dt,air,st.sights?.rain||0,st.stage)
      st.regard.wince=live?wince(weather.hunch,air):0
      this.active=active
      this.social=social
    },
    finishWalk(B,st,S){accent.pose(B,st);if(S)st.pivot?.pose(B,S);notice.pose(B)},
    pose(B,S,st){
      if(!ready){
        B.root.parent.getWorldScale(scale)
        ground.stance=Math.abs(S.hpL.x)
        ready=true
      }
      if(!st.cartGrips){st.pivot?.look(B,st.turnGap,reduced?.25:1);notice.shoulders(B,st)}
      const free=!st.batch?.occupied&&!st.millCarry&&(!st.act||approaches.has(st.act)||st.act==='look')
      if(st.sights&&!st.familyLink&&!st.fishAction)weather.pose(B,free&&!st.cartGrips,own)
      if(!st.cartGrips&&!st.familyLink&&!st.fishAction)
        bump.pose(B,free,own*(!st.act||st.act==='look'?1:st.act==='sit'?.5:.85))
      if(!this.active)return
      const a=st.act,age=frame.age
      if(!a){
        if(!st.batch || (!st.idleTime && !st.life?.fid))rig.body(B)
        return
      }
      if(name==='Momo'&&a==='play'){
        if(peak>.009&&B.root.position.y<.004){land=1;peak=0}
        peak=Math.max(peak,B.root.position.y)
        if(peak<.004&&motion.settle>0)rig.body(B)
        return
      }

      if(st.move>.05||st.idleTime>0||st.life?.fid||st.greeting)return
      // Existing jobs, seated hip targets, and held props keep their authored
      // positions. Let listeners respond on their own beat, after the speaker.
      const w=gain*st.actW
      if(this.social||a==='sit'||approaches.has(a)||a==='welcome'||a==='tout'){
        const delay=this.social&&a==='look'?.65:.2
        const beat=pulse((age-delay)/(profile.idle.span*.48))
        B.head.rotation.x+=w*beat*(.07+profile.idle.nod)
        B.head.rotation.z+=w*beat*profile.idle.tilt
      }else if(profile.task.includes(a)&&!st.workPose){
        const focus=pulse((age-.25)/profile.idle.span)
        B.head.rotation.x+=w*focus*.09
        B.head.rotation.y+=w*focus*profile.idle.yaw*.24
      }
    },
  }
}
