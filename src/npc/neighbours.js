import {Vector3} from 'three'
import {headingGap,makePivot,turnToward} from '../animation/pivot.js'

// What everyone outdoors knows about each other. The Traveller refreshes it
// once a frame. The 26 routine walkers and the locals below all read it.
export const SIGHTS={her:null,pip:null,rain:0}
export const HER={n:null,velocity:new Vector3()}
export const COMPANY=[]
// People with their own walker: Masaru at the store, Mitsuki and Koharu.
export const LOCALS=new Set()
export function gather(walkers){
  COMPANY.length=0
  for(const o of walkers)if(o.ready&&o.n&&o.st.cart!=='push'&&!o.st.quayHidden&&!o.st.forestHidden&&!o.st.millHidden)COMPANY.push(o)
  for(const o of LOCALS)if(o.ready&&!o.indoors)COMPANY.push(o)
  if(HER.n)COMPANY.push(HER)
}
// The body store knows locals by their position vector.
export function personAt(owner){
  if(!owner||owner.st)return owner
  for(const o of LOCALS)if(o.n===owner)return o
  return null
}
// Rain quickens a walk by up to a quarter, half that for the slow walkers.
export const hurry=pace=>1+Math.min(1,SIGHTS.rain*1.4)*(pace<1.7?.12:.25)

// Connect a person with their own walker to the shared body layers. Call
// update once a frame after they have moved and before the rig steps.
// scene: an authored moment owns the head and torso. indoors: under a roof.
export function makeLocal(member){
  const {st}=member,last=new Vector3(),before=new Vector3(),turn={facing:new Vector3()},pivot=makePivot()
  let known=false
  member.facing=turn.facing
  member.velocity=new Vector3()
  st.pivot=pivot
  st.local=member // for the layers that know a person only by their body (characters/rig/moment.js)
  return {
    join(){LOCALS.add(member)},
    leave(){LOCALS.delete(member);known=false},
    // own: the caller has already eased this facing, so only the feet follow it.
    update(dt,face,{scene=false,indoors=false,seated=false,talking=false,own=false,stage}={}){
      const {n}=member
      st.sights=SIGHTS;st.tall=member.h;st.stage=indoors?'inside':stage
      st.scene=scene;st.eyesOn=talking;member.indoors=indoors
      const far=known?n.distanceTo(last)*10.4:9,jumped=far>.15
      member.velocity.subVectors(n,last).multiplyScalar(!jumped&&dt>0?10.4/dt:0)
      last.copy(n)
      let turned=0
      if(!known||jumped||own){
        before.copy(turn.facing)
        turn.facing.copy(face)
        if(known&&!jumped)turned=headingGap(before,face,n)
        turn.spin=dt>0?turned/dt:0
        turn.gap=Math.max(-.6,Math.min(.6,turn.spin*.12))
      }else turned=turnToward(turn,face,n,dt,st.pilot?.pace)
      known=true
      st.turnGap=scene?0:turn.gap
      pivot.step(dt,turned,turn.gap,turn.spin,far<1e-4&&!scene&&!seated)
      return turn.facing
    },
  }
}
