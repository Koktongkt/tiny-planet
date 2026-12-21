import {CircleGeometry,Color,DoubleSide,Group,InstancedMesh,MeshBasicMaterial,Object3D,Vector3} from 'three'
import {at as nAt,inNorthGround} from './northWood.js'
import {R,height,place} from '../world.js'
import {BUTTERFLY_SPAN,butterfliesAwake} from '../butterflies.js'
import {onHouse} from './village.js'
import {woodAt} from './forestLayout.js'
import {forestWind,coastalWind} from './wind.js'

const {PI,sin,cos}=Math
// A short moving patch of wind shared by the vegetation and its ink hulls.
export function forestBreeze(t){
  const phase=(t%26)/7
  return phase<1?sin(PI*phase)**2:0
}
const leafColors=['#9baf50','#aa903f','#cda553','#819748']
// north: the north wood's camphors. Near them the leaves fall from those trees and the breeze crosses that wood.
export function forestAir(grove,north=[]){
  const tall=north.filter(t=>t.role!=='sapling')
  const group=new Group(),o=new Object3D(),drift=new Vector3(),axis=new Vector3(0,1,0)
  const leaves=new InstancedMesh(new CircleGeometry(1,7),new MeshBasicMaterial({side:DoubleSide}),4)
  const wings=new InstancedMesh(new CircleGeometry(1,10),new MeshBasicMaterial({side:DoubleSide}),4)
  leaves.frustumCulled=wings.frustumCulled=false
  group.add(leaves,wings)
  const beds=[onHouse(10,-.7,.65),onHouse(10,.5,.62)].map(n=>place(n))
  const gust=forestWind.value
  for(let i=0;i<4;i++){
    leaves.setColorAt(i,new Color(leafColors[i]))
    wings.setColorAt(i,new Color(i<2?'#ffc460':'#fff1bd'))
  }
  function update(t,player,night,rain,event,actor){
    const force=forestBreeze(t)*(.72+coastalWind.value*.4)
    const inNorth=tall.length&&inNorthGround(player,1.25)
    if(force)(inNorth?nAt(-7.4+12*(t%26)/7,7.2):woodAt(-4.8+8.8*(t%26)/7,-.62)).multiplyScalar(R).toArray(gust)
    const trees=inNorth?tall:grove
    gust[3]=force
    let count=0
    for(let i=0;i<4&&trees.length;i++){
      const cycle=t+i*5,age=cycle%20
      if(age>4.5)continue
      const tree=trees[(Math.floor(cycle/20)*7+i*11)%trees.length]
      if(tree.n.distanceTo(player)*R>4.8)continue
      const u=age/4.5,bearing=tree.spin+i
      const n=drift.copy(tree.n).addScaledVector(o.position.set(cos(bearing),.12,sin(bearing)),(.46+u*.32)/R)
      n.x+=.012*sin(age*3)+force*.038
      n.normalize()
      o.position.copy(n).multiplyScalar(R+height(n)+tree.s*1.28*(1-u))
      o.quaternion.setFromUnitVectors(axis,n)
      o.rotateY(age*2+i);o.rotateX(.72+sin(4*age)*.6);o.rotateZ(.56*cos(age*2))
      o.scale.set(.018,.036,.012).multiplyScalar(Math.min(1,u*10,(1-u)*14))
      o.updateMatrix();leaves.setMatrixAt(count++,o.matrix)
    }
    if(actor?.marketSeat?.forest==='root'&&t%11<5){
      const u=(t%11)/5
      o.position.copy(player).multiplyScalar(R+height(player)+1.25*(1-u)).addScaledVector(actor.fwd,.31+.13*cos(u*7))
      o.quaternion.setFromUnitVectors(axis,player);o.rotateY(t);o.rotateX(.74*sin(t*3))
      o.scale.set(.016,.03,.01).multiplyScalar(sin(PI*u))
      o.updateMatrix();leaves.setMatrixAt(count++,o.matrix)
    }
    leaves.visible=count>0;leaves.count=count
    if(count)leaves.instanceMatrix.needsUpdate=true
    wings.visible=butterfliesAwake(night)&&rain<.25&&beds[0].n.distanceTo(player)*R<4
    if(!wings.visible)return
    for(let i=0;i<2;i++){
      const bed=beds[i],a=t*.87+i*2.8,hover=.5+.5*sin(a)
      for(const s of [-1,1]){
        o.position.set(.18*cos(a),.18+.13*hover+.025*sin(4*a),.12*sin(2*a))
        o.position.applyQuaternion(bed.q).add(bed.pos)
        const land=i===0&&event?.name==='hand'&&actor?.wingHand?.lengthSq()>1?Math.min(1,event.u*3,(1-event.u)*3):0
        if(land)o.position.lerp(actor.wingHand,land).addScaledVector(player,.019*land+.15*sin(PI*land))
        o.quaternion.copy(bed.q);o.rotateY(a);o.rotateZ(s*(.61+.58*((1-land)*sin(17*t+i)+land*sin(6*t+i))))
        o.translateX(s*BUTTERFLY_SPAN*.24);o.rotateX(-PI/2)
        o.scale.setScalar(BUTTERFLY_SPAN*.26)
        o.updateMatrix();wings.setMatrixAt(i*2+(s+1)/2,o.matrix)
      }
    }
    wings.instanceMatrix.needsUpdate=true
  }
  function dispose(){
    gust[3]=0
    for(const mesh of [leaves,wings]){mesh.dispose();mesh.geometry.dispose();mesh.material.dispose()}
  }
  return {group,update,dispose}
}
