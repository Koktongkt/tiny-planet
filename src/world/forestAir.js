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
  const wings=new InstancedMesh(new CircleGeometry(1,10),new MeshBasicMaterial({side:DoubleSide}),10)
  leaves.frustumCulled=wings.frustumCulled=false
  group.add(leaves,wings)
  const beds=[onHouse(10,-.7,.65),onHouse(10,.5,.62)].map(n=>place(n))
  const glades=tall.length?[[-6.4,4.8],[3.6,6.7],[-1.9,9.6],[4.8,3.3],[-4.8,7.4]].map(v=>place(nAt(...v))):[]
  const gust=forestWind.value
  for(let i=0;i<4;i++){
    leaves.setColorAt(i,new Color(leafColors[i]))
    wings.setColorAt(i,new Color(i<2?'#ffc460':'#fff1bd'))
  }
  for(let i=4;i<10;i++)wings.setColorAt(i,new Color(i<6?'#fff197':'#ffb475'))
  const contact=new Vector3()
  const gold=new Color('#ffdc55')
  function update(t,player,night,rain,event,actor,day=0){
    const force=forestBreeze(t)*(.72+coastalWind.value*.4)
    const inNorth=tall.length&&inNorthGround(player,1.25)
    if(force)(inNorth?nAt(-7.4+12*(t%26)/7,7.2):woodAt(-4.8+8.8*(t%26)/7,-.62)).multiplyScalar(R).toArray(gust)
    const trees=inNorth?tall:grove
    if(event?.name==='wind'){
      drift.copy(event.anchor).multiplyScalar(R).toArray(gust)
      gust[3]=Math.max(force,Math.sin(PI*event.u)**2)
    }else gust[3]=force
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
    if(event?.name==='wind'){
      const center=event.monkey?.n||event.anchor,u=event.u
      for(let j=0;j<2;j++){
        const v=Math.max(0,Math.min(1,u*1.25-j*.24))
        o.position.copy(center).multiplyScalar(R+height(center)+.56-.47*v+.06*sin(v*9))
          .addScaledVector(actor.fwd,.22).addScaledVector(drift.crossVectors(center,actor.fwd),1.65*v-.82)
        o.quaternion.setFromUnitVectors(axis,center);o.rotateY(12*v);o.rotateX(.75)
        o.scale.set(.016,.033,.01).multiplyScalar(sin(PI*v))
        o.updateMatrix();leaves.setMatrixAt(count++,o.matrix)
      }
    }
    if(event?.name==='golden'){
      const u=event.u
      o.position.copy(player).multiplyScalar(R+height(player)+1.45-1.42*u).addScaledVector(actor.fwd,.56+.14*cos(u*12))
      o.quaternion.setFromUnitVectors(axis,player);o.rotateY(13*u);o.rotateX(.9*sin(u*17))
      o.scale.set(.024,.048,.014).multiplyScalar(sin(PI*u))
      o.updateMatrix();leaves.setMatrixAt(3,o.matrix)
      for(let j=count;j<3;j++){o.scale.setScalar(0);o.updateMatrix();leaves.setMatrixAt(j,o.matrix)}
      leaves.setColorAt(3,gold);leaves.instanceColor.needsUpdate=true;count=4
    }else if(actor?.marketSeat?.forest==='root'&&t%11<5){
      const u=(t%11)/5
      o.position.copy(player).multiplyScalar(R+height(player)+1.25*(1-u)).addScaledVector(actor.fwd,.31+.13*cos(u*7))
      o.quaternion.setFromUnitVectors(axis,player);o.rotateY(t);o.rotateX(.74*sin(t*3))
      o.scale.set(.016,.03,.01).multiplyScalar(sin(PI*u))
      o.updateMatrix();leaves.setMatrixAt(count++,o.matrix)
    }
    leaves.visible=count>0;leaves.count=count
    if(count)leaves.instanceMatrix.needsUpdate=true
    wings.visible=butterfliesAwake(night)&&rain<.25
    if(!wings.visible)return
    let active=0
    // Keep one butterfly by the player's hand. The second crosses between
    // feeding grounds out of sight, fading between independent visits.
    const age=t%47,trip=(Math.floor(t/47)+day)%6
    for(let i=0;i<2;i++){
      const bed=i===1&&glades[trip]||beds[i]
      if(bed.n.distanceToSquared(player)>(4/R)**2)continue
      const a=t*(i?.71:.87)+i*2.8,hover=.5+.5*sin(a)
      const size=i&&glades.length?Math.min(1,age,47-age):1
      for(const s of [-1,1]){
        o.position.set(.18*cos(a),.18+.13*hover+.025*sin(4*a),.12*sin(2*a))
        o.position.applyQuaternion(bed.q).add(bed.pos)
        const land=i===0&&event?.name==='hand'&&actor?.wingHand?.lengthSq()>1?Math.min(1,event.u*3,(1-event.u)*3):0
        if(land)o.position.lerp(actor.wingHand,land).addScaledVector(player,.019*land+.15*sin(PI*land))
        o.quaternion.copy(bed.q);o.rotateY(a);o.rotateZ(s*(.61+.58*((1-land)*sin(17*t+i)+land*sin(6*t+i))))
        o.translateX(s*BUTTERFLY_SPAN*.24);o.rotateX(-PI/2)
        o.scale.setScalar(BUTTERFLY_SPAN*.26*size)
        o.updateMatrix();wings.setMatrixAt(active++,o.matrix)
      }
    }
    if(event?.wing){
      const trail=event.name==='trail',u=event.u
      const h=event.name==='basket'?.35:event.name==='sneeze'?.15:.23
      const n=event.wing,f=event.monkey?.f||actor.fwd
      const land=event.anchor?.isObject3D?Math.max(0,Math.min(1,(u-.15)*5,(.72-u)*7)):0
      if(land){
        const node=event.anchor
        contact.set(0,event.name==='basket'?.022:0,0)
        node.localToWorld(contact);group.worldToLocal(contact)
        contact.addScaledVector(n,event.name==='basket'?.011:.008)
      }
      for(let j=0;j<(trail?3:1);j++){
        const v=u-j*.074,fade=Math.max(0,Math.min(1,v*6,(1-u)*6))
        for(const s of [-1,1]){
          o.position.copy(n).multiplyScalar(R+height(n)+h+.061*sin(t*4+j)+.17*(1-fade))
            .addScaledVector(f,trail?.22+v*1.55:.16+.04*cos(7*v))
            .addScaledVector(drift.crossVectors(n,f),.115*sin(8*v+j))
          if(land)o.position.lerp(contact,land)
          if(trail)o.position.addScaledVector(drift,(j-1)*.48*v*v)
          o.quaternion.setFromUnitVectors(axis,n);o.rotateY(t+j);o.rotateZ(s*(.65+.55*sin(t*17+j)))
          o.translateX(s*BUTTERFLY_SPAN*.24);o.rotateX(-PI/2)
          o.scale.setScalar(BUTTERFLY_SPAN*.26*fade)
          o.updateMatrix();wings.setMatrixAt(active++,o.matrix)
        }
      }
    }
    wings.count=active;wings.visible=active>0
    if(active)wings.instanceMatrix.needsUpdate=true
  }
  function dispose(){
    gust[3]=0
    for(const mesh of [leaves,wings]){mesh.dispose();mesh.geometry.dispose();mesh.material.dispose()}
  }
  return {group,update,dispose}
}
