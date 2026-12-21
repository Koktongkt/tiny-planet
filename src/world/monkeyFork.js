// Each resident has an exclusive tree. Two short branches share that trunk.
// The drawing and the foot/hand targets use the same local coordinates.
import {Vector3,Matrix4,CylinderGeometry,Mesh,MeshToonMaterial} from 'three'
import {place,R} from '../world.js'
import {RAMP} from '../props/kit.js'
import {legBlocked} from './blockers.js'
import {branchRoute} from './monkeyBranches.js'

const wood=new CylinderGeometry(1,1,1,8)
const bark=new MeshToonMaterial({color:'#a46b45',gradientMap:RAMP})
const up=new Vector3(0,1,0)
export function monkeyFork(parent,climb,observer=false){
  const {base,tree}=climb
  const x=base.clone().sub(tree.n).projectOnPlane(base).normalize()
  const z=x.clone().cross(base).normalize()
  const source=place(base).pos
  const origin=source.clone().addScaledVector(base,.72*tree.s)
  const world=(a,b,c)=>origin.clone().addScaledVector(x,a).addScaledVector(base,b).addScaledVector(z,c)
  const start=new Vector3(.16,0,0),end=new Vector3(.16,0,.32)
  // Test both landings and the outer edge of the swing against the world.
  const rim=[base,world(.24,0,0).normalize(),world(.24,0,.44).normalize(),world(0,0,.44).normalize()]
  for(let i=0;i<rim.length;i++)for(let j=0;j<i;j++){
    if(legBlocked(rim[i],rim[j],{who:'pet',grow:.108}))return null
  }
  function limb(a,b,r){
    const mesh=new Mesh(wood,bark)
    mesh.position.lerpVectors(a,b,.5)
    mesh.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
    mesh.scale.set(r,a.distanceTo(b),r)
    parent.add(mesh)
  }
  const trunk=world(-base.angleTo(tree.n)*R,-.032,0)
  limb(trunk,world(.24,-.032,0),.032)
  if(!observer){
  limb(trunk,world(-.04,-.024,.32),.029)
  limb(world(-.04,-.024,.32),world(.27,-.024,.32),.024)
  }
  const route=branchRoute(),pos=new Vector3(),direction=new Vector3(),right=new Vector3(),matrix=new Matrix4()
  let jump=null
  function cancel(){
    jump?.cancel();jump=null
    route.release(climb,start);route.release(climb,end)
  }
  function pose(model,clock,t){
    const back=t>=3.8
    const u=back?t-3.8:t-.85
    const from=back?end:start,to=back?start:end
    let mode='balance',phase=0,distance=0,yaw=0
    if(t<.85||t>4.48){
      if(jump){jump.sample(.68,pos);jump=null}
      const w=ease((t<.85?t:5.33-t)/.85)
      pos.set(.16*w,0,0);distance=w*160
      yaw=t<.85?Math.PI*(1-ease(t/.38))+.5*Math.PI*ease((t-.53)/.32)
        :-Math.PI+.5*Math.PI*ease((4.81-t)/.33)
    }else if(u>=0&&u<=.68){
      if(!jump){route.reserve(climb,from);jump=route.leap(climb,from,to)}
      phase=jump.sample(u,pos);mode='jump';yaw=back?-Math.PI/2:Math.PI/2
    }else{
      if(jump){jump.sample(.68,pos);jump=null}
      const lower=ease(Math.min(t-1.53,3.8-t)/.52)
      pos.copy(end);yaw=Math.PI/2-Math.PI*ease((t-1.53)/.42)
      if(lower>0&&climb.hang){
        pos.z+=.09*lower;pos.y-=.216*lower
        if(lower>.45)mode='hang'
      }
    }
    const root=model.root
    root.position.copy(origin).addScaledVector(x,pos.x).addScaledVector(base,pos.y).addScaledVector(z,pos.z)
    direction.copy(x).multiplyScalar(Math.cos(yaw)).addScaledVector(z,Math.sin(yaw))
    root.quaternion.setFromRotationMatrix(matrix.makeBasis(right.crossVectors(base,direction),base,direction))
    model.move(clock,{mode,phase,distance,reach:90,extension:Math.sin(Math.PI*phase)})
  }
  function watch(a,player,u,dt){
    const {model,clock}=a
    const h=.72*tree.s*ease(u/.27)
    const out=ease((u-.27)/.11)-ease((u-.76)/.11)
    const away=ease((u-.86)/.14)
    const root=model.root
    root.position.copy(source).addScaledVector(base,h+.71*tree.s*away).addScaledVector(x,.16*out)
    direction.copy(player).projectOnPlane(base).normalize()
    if(u<.27||u>.87){
      direction.copy(x).negate()
      model.move(clock,{mode:'climb',distance:1000*(h+.71*tree.s*away),reach:138})
    }else{
      a.f.lerp(direction,Math.min(1,dt*6)).normalize()
      direction.copy(a.f).projectOnPlane(base).normalize()
      model.activity(clock,'listen',(u-.27)/.6,4)
    }
    root.quaternion.setFromRotationMatrix(matrix.makeBasis(right.crossVectors(base,direction),base,direction))
  }
  return {pose,cancel,watch}
}
function ease(t){
  const u=Math.max(0,Math.min(1,t))
  return u*u*(3-2*u)
}
