import {R,height} from "../world.js"
import {Matrix4,Vector3} from 'three'
import {createHandoff,handoffPoint} from './handoff.js'

// Construct the fitted frame from the actors' actual planet-space feet.
// A separate frame per pair keeps the targets independent of render order.
export function familyFrame(){
  const x=new Vector3(),y=new Vector3(),z=new Vector3(),mid=new Vector3()
  const basis=new Matrix4()
  return function update(child,parent){
    y.copy(child).add(parent).normalize()
    x.subVectors(parent,child).projectOnPlane(y)
    if(Math.abs(x.length()-.298)>.035||Math.abs(parent.length()-child.length())>.045)return null
    x.normalize()
    z.crossVectors(x,y)
    mid.copy(child).lerp(parent,.5)
    return basis.makeBasis(x,y,z).setPosition(mid)
  }
}

export function installFamily(st,name,reduced){
  if(!st.contextual||!['Tetsuo','Sachi','Yui'].includes(name))return
  const kid=name==='Yui'
  const frame=familyFrame(),seedPose=createHandoff('seed'),tiePose=createHandoff('straw')
  const world=new Matrix4(),inv=new Matrix4()
  const anchor={localToWorld:v=>v.add(offset).applyMatrix4(world)}
  const offset=new Vector3(-.005,.235,.024)
  const soil=new Vector3(-.086,0,.088)
  const bed={getWorldPosition:v=>v.copy(soil).addScaledVector(up,.075).applyMatrix4(world)}
  const up=new Vector3(0,1,0)
  const palm=new Vector3(),point=new Vector3()
  let grip,tie
  st.actionPose=(B,S)=>{
    const link=st.familyLink
    if(!link)return
    const {child,parent,stop}=link
    const seed=stop.familyAct==='yuiSeed'
    if(st.act!==(kid?stop.familyAct:seed?'offerSeedling':'takeStraw'))return
    if(!parent.obj||!child.obj||!child.obj.parent||parent.w.talking||child.w.talking)return
    const local=frame(child.obj.position,parent.obj.position)
    if(!local)return
    if(seed){
      if(link.soilY===undefined){
        point.set(-.086,0,.113).applyMatrix4(local)
        const radius=point.length()
        link.soilY=R+height(point.normalize())+.004-radius
      }
      soil.y=link.soilY
    }
    child.obj.parent.updateWorldMatrix(true,false)
    world.multiplyMatrices(child.obj.parent.matrixWorld,local)
    inv.copy(world).invert()
    st.accent=1
    st.lessMotion=reduced
    st.familyTime=link.time
    const pose=seed?seedPose:tiePose
    pose(B,S,st,kid,anchor,bed)
    const arm=B[kid?'foR':'foL']
    grip??=arm.getObjectByName('lesson-seedling')
    tie??=arm.getObjectByName('scarecrow-tie')
    const prop=child.st.familyProp
    if(!prop||!grip||!tie)return
    grip.visible=tie.visible=false
    grip.getWorldPosition(palm).applyMatrix4(inv)
    if(kid)link.childGrip=palm
    else link.parentGrip=palm
    if(!link.childGrip||!link.parentGrip)return
    handoffPoint(point,seed?'seed':'straw',link.time,link.parentGrip,link.childGrip,soil)
    point.z+=.025
    prop.parent.worldToLocal(point.applyMatrix4(world))
    prop.position.copy(point)
    prop.scale.setScalar((seed?1.56:1.34)*Math.min(1,link.time*4,(5.2-link.time)*4))
    prop.getObjectByName('lesson-seedling').visible=seed
    prop.getObjectByName('scarecrow-tie').visible=!seed
    prop.visible=true
  }
  return ()=>{delete st.actionPose}
}
