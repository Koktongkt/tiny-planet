import {Vector3,Quaternion,Color,DynamicDrawUsage} from 'three'

const forward=new Vector3(),other=new Vector3(),inverse=new Quaternion()
const glass=new Color('#354855'),sky=new Color('#799596')
// Only the moving sections of the merged geometry are uploaded each frame.
function mechanism(mesh,index){
  const {attributes:{position,normal,color},userData:{parts}}=mesh.geometry
  const base=parts[0].first*3,points=position.array.slice(base),normals=normal.array.slice(base)
  const windows=[]
  for(let j=0;j<color.count;j++){
    if(Math.abs(color.getX(j)-glass.r)<1e-6 || Math.abs(color.getX(j)-sky.r)<1e-6)
      windows.push([j,color.getX(j),color.getY(j),color.getZ(j)])
  }
  let last=-1
  position.setUsage(DynamicDrawUsage)
  normal.setUsage(DynamicDrawUsage)
  return function animate(cars,distance,night){
    const car=cars[index],radius=index?.034:.043
    const angle=distance/(radius*car.scale.y),aspect=car.scale.y/car.scale.z
    if(last!==night){
      for(const [i,r,g,b] of windows)color.setXYZ(i,r+night*6.4,g+night*2.69,b+night*.49)
      color.needsUpdate=true
      last=night
    }
    for(const {kind,s,z,first,end} of parts){
      // Quarter the two crank sets. Local +Z is the direction of travel.
      const a=angle+(s<0?Math.PI/2:0),c=Math.cos(a),sn=Math.sin(a)
      if(kind==='link'){
        const neighbour=cars[index-s]
        if(!neighbour)continue
        const hinge=.176*s
        forward.set(0,.048,hinge).multiply(car.scale).applyQuaternion(car.quaternion).add(car.position)
        other.set(0,.048,-hinge).multiply(neighbour.scale).applyQuaternion(neighbour.quaternion).add(neighbour.position)
        forward.lerp(other,.5).sub(car.position).applyQuaternion(inverse.copy(car.quaternion).invert()).divide(car.scale)
        for(let j=first;j<end;j++){
          const i=j*3-base,tip=points[i+2]*s>.199
          position.setXYZ(j,points[i]+(tip?forward.x:0),points[i+1]+(tip?forward.y-.048:0),tip?forward.z:hinge)
        }
      }else for(let j=first;j<end;j++){
        const i=j*3-base
        if(kind==='rod'){
          position.setY(j,points[i+1]+.012*(1-c))
          position.setZ(j,points[i+2]-.012*sn*aspect)
        }else{
          const y=points[i+1]-(radius-.005),dz=(points[i+2]-z)/aspect
          position.setY(j,radius-.005+c*y-sn*dz)
          position.setZ(j,z+(sn*y+c*dz)*aspect)
          normal.setY(j,c*normals[i+1]-sn*normals[i+2]*aspect)
          normal.setZ(j,sn*normals[i+1]/aspect+c*normals[i+2])
        }
      }
    }
    for(const attr of [position,normal]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(base,points.length)
      attr.needsUpdate=true
    }
  }
}

export function drive(cars,distance,speed,acceleration,night){
  const light=Math.round(Math.min(1,night)*64)/64
  for(const [index,car] of cars.entries()){
    if(!car)continue
    for(const m of car.children){
      if(!m.userData.artC)continue
      if(m.geometry.userData.parts){
        m.userData.drive??=mechanism(m,index)
        m.userData.drive(cars,distance,light)
      }else m.material.color.setRGB(1+light*3,.85+light*2,.46+light)
    }
    // Let the sprung body move while the wheels keep their contact height.
    const phase=(distance-index*.44*car.scale.z)*9.1
    const lift=.0028*speed*Math.sin(phase),pitch=.005*acceleration+.002*speed*Math.cos(phase)
    for(const m of car.children){
      if(!m.userData.artC)continue
      m.position.y=lift
      m.rotation.x=pitch
      const parts=m.geometry.userData.parts
      if(parts){
        const p=m.geometry.attributes.position
        const c=Math.cos(pitch),s=Math.sin(pitch)
        for(const part of parts)if(part.kind!=='link'){
          for(let j=part.first;j<part.end;j++){
            const y=p.getY(j)-lift,z=p.getZ(j)
            p.setY(j,y*c+z*s)
            p.setZ(j,z*c-y*s)
          }
        }
      }
    }
  }
}
