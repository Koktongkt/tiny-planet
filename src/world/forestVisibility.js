import {Frustum, Matrix4, Sphere, Vector3} from 'three'
import {behindGlobe} from './planetOcclusion.js'

// Static planting batches share the same buffers across detail levels and ink.
// Keep an immutable copy for camera turns. Only upload when membership changes.
export function plantFilter(){
  const saved=new WeakMap(),casters=new WeakMap(),matrix=new Matrix4(),clip=new Frustum(),view=new Matrix4()
  const axis=new Vector3(),eye=new Vector3()
  let distance=0
  function begin(camera,parent){
    camera.updateMatrixWorld()
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(parent)
    clip.setFromProjectionMatrix(view)
    axis.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(matrix.copy(parent).invert())
    eye.copy(axis)
    distance=axis.length()
    axis.normalize()
  }
  function filter(batch,core,restore=false){
    const {mesh,lo,lo2,hull}=batch
    const poses=mesh.instanceMatrix,colors=mesh.instanceColor
    let data=saved.get(batch)
    if(!data){
      if(restore)return
      const bounds=[]
      for(const obj of [mesh,lo,lo2]){
        if(!obj)continue
        const geo=obj.geometry
        if(!geo.boundingSphere)geo.computeBoundingSphere()
        bounds.push(geo.boundingSphere)
      }
      const volumes=[]
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix)
        const s=bounds[0].clone()
        for(let j=1;j<bounds.length;j++)s.union(bounds[j])
        s.applyMatrix4(matrix)
        s.radius+=mesh.castShadow ? 1 : .07 // leave room for tree shadows just outside the frame
        volumes.push(s)
      }
      data={volumes,poses:poses.array.slice(),colors:colors?.array.slice(),ids:volumes.map((_,i)=>i)}
      saved.set(batch,data)
    }
    let count=0,changed=false,nearest=Infinity
    for(let i=0;i<data.volumes.length;i++){
      const s=data.volumes[i]
      if(!restore&&(!clip.intersectsSphere(s)||behindGlobe(s.center,s.radius,axis,distance,core)))continue
      if(!restore)nearest=Math.min(nearest,eye.distanceTo(s.center)-s.radius)
      if(data.ids[count]!==i){
        data.ids[count]=i
        for(let j=0;j<16;j++)poses.array[count*16+j]=data.poses[i*16+j]
        if(colors)for(let j=0;j<3;j++)colors.array[count*3+j]=data.colors[i*3+j]
        changed=true
      }
      count++
    }
    batch.nearest=restore||!batch.foliage ? undefined : nearest // only plants pick their detail by the closest one
    mesh.count=count
    if(lo)lo.count=count
    if(lo2)lo2.count=count
    if(hull)hull.count=count
    if(changed){poses.needsUpdate=true;if(colors)colors.needsUpdate=true}
    if(restore)saved.delete(batch)
  }
  // Trees that cast shadows keep every instance, so a tree outside the frame still shades the ground inside it.
  // When none of a batch is in the frame, only its colour pass draws nothing. The shadow pass does not call these hooks.
  function blank(batch,core,restore=false){
    let state=casters.get(batch)
    if(!state){
      if(restore)return
      const meshes=[batch.mesh,batch.lo,batch.lo2,batch.hull].filter(Boolean)
      const count=batch.mesh.count,volumes=[]
      for(let i=0;i<count;i++){
        batch.mesh.getMatrixAt(i,matrix)
        const s=new Sphere()
        s.makeEmpty()
        for(const obj of meshes){
          if(!obj.geometry.boundingSphere)obj.geometry.computeBoundingSphere()
          s.union(obj.geometry.boundingSphere)
        }
        s.applyMatrix4(matrix)
        s.radius+=.35 // the same room for wind and ink as the batch's own bounds
        volumes.push(s)
      }
      state={hidden:false,volumes}
      for(const obj of meshes){
        obj.onBeforeRender=()=>{if(state.hidden)obj.count=0}
        obj.onAfterRender=()=>{obj.count=count}
      }
      casters.set(batch,state)
    }
    state.hidden=!restore&&!state.volumes.some(s=>clip.intersectsSphere(s)&&!behindGlobe(s.center,s.radius,axis,distance,core))
  }
  return {begin,filter,blank}
}
