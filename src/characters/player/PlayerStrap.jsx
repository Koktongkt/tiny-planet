import {extend} from '@react-three/fiber'
import {MeshBasicMaterial,TorusGeometry} from 'three'
import React,{useMemo} from 'react'
import {Vector3, Matrix4, BufferGeometry, BufferAttribute, Color, CatmullRomCurve3, DoubleSide, DynamicDrawUsage} from 'three'
import {boundedSpring} from '../../physics/springs.js'
import {BAG_S} from '../../art/chibi/satchel.js'
import {reach} from '../../animation/playerPlay.js'
// Register the JSX constructors in the game as well as the standalone studio.
extend({MeshBasicMaterial,TorusGeometry})


const N=48, cols=6
const smooth=x=>{const u=Math.min(1,Math.max(0,x));return u*u*(3-2*u)}
function ribbon(){
  const geometry=new BufferGeometry(),xyz=new BufferAttribute(new Float32Array(3*cols*(N+1)),3)
  const colors=[],indices=[]
  const palette=['#4b3024','#ad6235','#e79b5d','#a96339','#98532d','#432a24'].map(s=>new Color(s))
  for(let i=0;i<=N;i++)for(let j=0;j<cols;j++){
    colors.push(...palette[j].toArray())
    const k=cols*i+j
    if(i<N&&j<cols-1)indices.push(k,k+1,k+cols,k+1,k+cols+1,k+cols)
  }
  geometry.setAttribute('position',xyz.setUsage(DynamicDrawUsage))
  geometry.setAttribute('color',new BufferAttribute(new Float32Array(colors),3))
  geometry.setIndex(indices)
  return geometry
}
export function PlayerStrap({set,legacy}){
  const geometry=useMemo(ribbon,[])
  return <>
    <mesh ref={set('ribbon')} geometry={geometry} frustumCulled={false}>
      <meshBasicMaterial vertexColors side={DoubleSide}/>
    </mesh>
    {legacy&&<group ref={set('oldLoop')} position={[.012,.003725,.003]} rotation={[0,0,.715]}>
      <mesh rotation={[0,Math.PI/2,0]} scale={[.599,1,2.4]}><torusGeometry args={[.105,.0045,6,40]}/><meshBasicMaterial color="#8a4e2c"/></mesh>
    </group>}
  </>
}
// Both endpoints follow the brass loops. The shoulder stays in chest space.
export function sling(bag){
  const home=bag.position.clone(),m=new Matrix4(),p=new Vector3(),v=new Vector3(),hand=new Vector3()
  const swing=boundedSpring(13,.61,.025),lift=boundedSpring(21,.75,.031),bob=boundedSpring(24,.72,.015)
  const pts=Array.from({length:9},()=>new Vector3())
  const curve=new CatmullRomCurve3(pts,false,'catmullrom',.48)
  const widths=[-.006,-.0047,-.0037,.002,.0047,.006]
  return (R,B,st,c,dt,amount)=>{
    const old=st.originalBag||!st.playful||st.act||st.furniture?.k>.001||st.life.sit>.05
    if(R.oldLoop)R.oldLoop.visible=!!old
    R.ribbon.visible=!(old&&R.oldLoop)
    bag.position.copy(home)
    bag.rotation.y=0
    if(old&&R.oldLoop)return
    const t=c?c.time/c.duration:0
    const k=smooth(t/.21)*smooth((1-t)/.2)*(c?.fade??1)
    const adjust=c?.id==='strap'?k:0,hold=c?.id==='hold'?k:0
    const tug=adjust*smooth((t-.22)/.16)*smooth((.76-t)/.23)
    const mvt=old?0:Math.min(1,st.stepK||0)*amount
    const run=st.runK||0
    const pendulum=swing(mvt*Math.sin(st.phase-.55)*(.012+.009*run)+
      (c?.id==='skid'?.016*Math.sin(t*Math.PI*2):0),dt)*(1-.91*hold-.7*adjust)
    const rise=lift(.027*tug+.008*hold,dt)
    const bounce=bob(mvt*(.006+.005*run)*Math.sin(st.phase*2-.6),dt)*(1-.89*hold-.75*adjust)
    if(!old){
      // Rest at the fitted hip anchor. Swing along the front of the waist
      // and lift toward the strap, clear of the outside arm swing.
      bag.position.x-=.19*pendulum+.004*tug
      bag.position.y+=rise+bounce
      bag.position.z+=.25*pendulum+.009*adjust+.003*hold
      bag.rotation.x=bag.rotation.x*.34*(1-.84*hold)-pendulum*4
      bag.rotation.y=pendulum*2-.055*adjust
      bag.rotation.z=bag.rotation.z*.44*(1-.9*hold)+.09*tug
    }
    // Bring the right shoulder forward so the elbow can stay softly bent.
    if(!old&&(adjust||hold)&&!st.sideBag){
      const grip=adjust||hold
      B.chest.rotation.y+=( -.21-B.chest.rotation.y)*grip
      B.head.rotation.y+=.12*grip
    }
    // Both objects are children of the hips (bag through an identity LOD group).
    B.chest.updateMatrix();bag.updateMatrix()
    m.copy(B.chest.matrix).invert().multiply(bag.matrix)
    const body=bag.children[0]
    body.updateMatrix();m.multiply(body.matrix)
    // Run the front leather directly from the top of the ring to the
    // shoulder. All three axes follow the animated bag, including a tug.
    pts[0].set(-.443*BAG_S,.525*BAG_S,0).applyMatrix4(m)
    pts[3].set(-.043,.073,.038)
    pts[1].lerpVectors(pts[0],pts[3],.32)
    pts[2].lerpVectors(pts[0],pts[3],.65)
    // Follow the chest in depth without adding a sideways elbow.
    pts[1].z+=.006+.006*adjust
    pts[2].z+=.009+.002*tug
    pts[4].set(-.049,.084,0)
    pts[5].set(-.045,.07,-.038)
    pts[6].set(.002,.026,-.057)
    pts[7].set(.064,-.018,-.037)
    pts[8].set(.035,.034,0).applyMatrix4(m)
    // Width follows the normal to the front run in the chest plane.
    const angle=Math.atan2(pts[0].x-pts[3].x,pts[3].y-pts[0].y)
    const attr=R.ribbon.geometry.attributes.position
    for(let i=0;i<=N;i++){
      const u=i/N
      curve.getPoint(u,p)
      const shoulder=smooth((u-.27)/.19)
      const tilt=angle+(Math.atan(.8*Math.cos(u*Math.PI))-angle)*shoulder
      const taper=.68+.32*smooth(u/.07)
      v.set(Math.cos(tilt)*taper,Math.sin(tilt)*taper,0)
      for(let j=0;j<cols;j++){
        const w=widths[j]
        attr.setXYZ(i*cols+j,p.x+w*v.x,p.y+w*v.y,p.z)
      }
    }
    attr.needsUpdate=true
    if(!old&&(adjust||hold)){
      // Take the handle from the rendered bag, lift it, then slide up the strap.
      if(st.sideBag)hand.set(.004,.051,.006)
      else {
        const grip=adjust||hold
        // Clear the brass ring and rolled map before curling onto the grip.
        const arc=4*grip*(1-grip)
        hand.set(.007+.015*arc,.058+.026*arc,.001)
      }
      hand.applyMatrix4(m)
      if(adjust){
        const slide=smooth((t-.47)/.21)
        hand.lerp(pts[1],(st.previousStrap?1:.59)*slide)
        if(!st.previousStrap)hand.z+=.008*slide
      }
      if(adjust&&!st.sideBag&&t>.78){
        const release=4*adjust*(1-adjust)
        hand.y+=.042*release
        hand.x+=.044*release
        B.upR.rotation.z+=.24*release
      }
      reach(B,'R',hand.x,hand.y,hand.z,adjust||hold)
    }
  }
}
