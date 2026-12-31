import {Frustum, InstancedBufferAttribute, InstancedMesh, Matrix4, Sphere, Vector3} from 'three'
import {behindGlobe} from './planetOcclusion.js'
import {updateInstances} from './vegetationUpdates.js'

const SHADE=1 // world units outside the frame that a tree's shadow can still reach into it

// Static planting batches share the same buffers across detail levels and ink.
// Keep an immutable copy for camera turns. Only upload when membership changes.
export function plantFilter(){
  const saved=new WeakMap(),casters=new WeakMap(),matrix=new Matrix4(),clip=new Frustum(),view=new Matrix4()
  const axis=new Vector3(),eye=new Vector3(),near=new Sphere(),shade=[],distant=[]
  const lastParent=new Matrix4(),lastEye=new Matrix4(),lastView=new Matrix4()
  let distance=0,revision=0
  // One medium draw per ground planting, even across cluster boundaries. The
  // component owns this mesh. Its geometry and material belong to the plant kit.
  const active=[]
  function reset(){
    for(const pool of active){
      if(pool.mesh){pool.mesh.count=0;pool.mesh.visible=false}
    }
    active.length=0
  }
  function medium(batch,data,i){
    const pool=batch.medium,source=batch.lo
    if(!source.parent)return false
    // A cluster with a different colour layout stays in its original draw.
    if(pool.mesh&&(pool.mesh.parent!==source.parent||pool.mesh.geometry!==source.geometry||
      pool.mesh.material!==source.material||!!pool.mesh.instanceColor!==!!data.colors))return false
    if(!pool.mesh){
      const m=new InstancedMesh(source.geometry,source.material,pool.capacity)
      m.count=0
      m.frustumCulled=false // each plant already passed the camera and globe tests
      if(data.colors)m.instanceColor=new InstancedBufferAttribute(new Float32Array(pool.capacity*3),3)
      source.parent.add(m)
      pool.mesh=m
      pool.ids=[]
      pool.release=()=>{
        m.removeFromParent()
        m.dispose()
        pool.mesh=pool.release=pool.ids=null
      }
    }
    const mesh=pool.mesh, j=mesh.count++
    if(!j){mesh.visible=true;pool.dirty=false;active.push(pool)}
    if(pool.ids[j]===data.volumes[i])return true
    pool.ids[j]=data.volumes[i]
    for(let k=0;k<16;k++)mesh.instanceMatrix.array[j*16+k]=data.poses[i*16+k]
    if(data.colors)for(let k=0;k<3;k++)mesh.instanceColor.array[j*3+k]=data.colors[i*3+k]
    updateInstances(mesh.instanceMatrix,j,j,pool.dirty)
    if(mesh.instanceColor)updateInstances(mesh.instanceColor,j,j,pool.dirty)
    pool.dirty=true
    return true
  }
  function begin(camera,parent){
    camera.updateMatrixWorld()
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(parent)
    // Many planting groups have identical parent transforms. Match every input
    // exactly: a zoom changes the clip planes even if the eye hasn't moved.
    if(revision&&lastView.equals(view)&&lastParent.equals(parent)&&lastEye.equals(camera.matrixWorld))return
    lastView.copy(view);lastParent.copy(parent);lastEye.copy(camera.matrixWorld)
    revision++
    clip.setFromProjectionMatrix(view)
    axis.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(matrix.copy(parent).invert())
    eye.copy(axis)
    distance=axis.length()
    axis.normalize()
  }
  function boundsFor(mesh,others,padding){
    const local=new Sphere().makeEmpty()
    for(const obj of others){
      if(!obj)continue
      const geo=obj.geometry
      if(!geo.boundingSphere)geo.computeBoundingSphere()
      local.union(geo.boundingSphere)
    }
    // Bound the padded spheres actually tested below, including all tiers.
    // Small sets cost less to test directly. The extra margin only enlarges
    // the broad test; the individual tests keep their original boundaries.
    const volumes=[],bound=mesh.count>=8?new Sphere().makeEmpty():null
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix)
      const s=local.clone().applyMatrix4(matrix)
      s.radius+=padding
      volumes.push(s)
      bound?.union(s)
    }
    if(bound)bound.radius+=1e-5
    return {volumes,bound}
  }
  // only the colour pass stops after the trees in the frame: the shadow pass does not call these hooks
  function colourPass(batch,state){
    for(const obj of [batch.mesh,batch.lo,batch.lo2,batch.hull]){
      if(!obj)continue
      let all
      obj.onBeforeRender=()=>{all=obj.count;obj.count=obj===batch.hull ? state.ink??state.shown : state.shown}
      obj.onAfterRender=()=>{obj.count=all}
    }
  }
  function filter(batch,core,restore=false,detail=0){
    const {mesh,lo,lo2,hull}=batch
    const poses=mesh.instanceMatrix,colors=mesh.instanceColor
    let data=saved.get(batch)
    if(!data){
      if(restore)return
      const {volumes,bound}=boundsFor(mesh,[mesh,lo,lo2],mesh.castShadow?SHADE:.07)
      data={volumes,bound,poses:poses.array.slice(),colors:colors?.array.slice(),ids:volumes.map((_,i)=>i),keep:[],shown:volumes.length}
      saved.set(batch,data)
      if(mesh.castShadow)colourPass(batch,data)
    }
    // Detail splitting repopulates shared medium draws on every reset. Never
    // reuse that result, even at a stationary camera or across a tier switch.
    if(!restore&&!detail&&data.revision===revision&&data.core===core)return
    data.revision=detail?-1:revision
    data.core=core
    let count=0,first=-1,last=-1,nearest=Infinity
    const {keep}=data
    const split=detail>0&&!restore&&batch.foliage&&lo&&!lo2?.layers.isEnabled(0)
    // Keep conspicuous bushes and climbers with their outlines out to tree distance.
    // Only protect those already in a close batch. Never promote a medium batch.
    const closeGround=split&&!mesh.castShadow&&!lo.layers.isEnabled(0)
    const limit=mesh.castShadow?detail:detail*.78
    keep.length=shade.length=distant.length=0
    const end=!restore&&data.bound&&!clip.intersectsSphere(data.bound)?0:data.volumes.length
    for(let i=0;i<end;i++){
      const s=data.volumes[i]
      if(!restore&&(!clip.intersectsSphere(s)||behindGlobe(s.center,s.radius,axis,distance,core)))continue
      const edge=restore||!batch.foliage?0:eye.distanceTo(s.center)-s.radius
      nearest=Math.min(nearest,edge)
      if(!restore&&mesh.castShadow){ // out of the frame itself, near enough to shade it: after the ones that show
        near.copy(s);near.radius-=SHADE-.35
        if(!clip.intersectsSphere(near)){shade.push(i);continue}
      }
      if(split&&edge>(closeGround&&s.radius>.25 ? detail : limit)){
        if(mesh.castShadow){distant.push(i);continue}
        if(batch.medium&&medium(batch,data,i))continue
      }
      keep.push(i)
    }
    // Shadows keep every caster. Only the close trees need a colour-pass ink hull.
    data.ink=keep.length
    for(const i of distant)keep.push(i)
    data.shown=keep.length
    for(const i of shade)keep.push(i)
    for(const i of keep){
      if(data.ids[count]!==i){
        data.ids[count]=i
        for(let j=0;j<16;j++)poses.array[count*16+j]=data.poses[i*16+j]
        if(colors)for(let j=0;j<3;j++)colors.array[count*3+j]=data.colors[i*3+j]
        if(first<0)first=count
        last=count
      }
      count++
    }
    batch.nearest=restore||!batch.foliage ? undefined : nearest // only plants pick their detail by the closest one
    mesh.count=count
    if(lo)lo.count=count
    if(lo2)lo2.count=count
    if(hull)hull.count=count
    if(first>=0){
      updateInstances(poses,first,last)
      if(colors)updateInstances(colors,first,last)
    }
    if(restore)saved.delete(batch)
  }
  // Trees that cast shadows keep every instance, so a tree outside the frame still shades the ground inside it.
  // Those in the frame are moved to the front of the batch and only its colour pass stops after them. The shadow pass
  // does not call these hooks. The live poses move, not a saved copy: one tree may be leaning (leanTree.js).
  const swap=(array,size,a,b)=>{for(let j=0;j<size;j++){const v=array[a*size+j];array[a*size+j]=array[b*size+j];array[b*size+j]=v}}
  function blank(batch,core,restore=false){
    let state=casters.get(batch)
    if(!state){
      if(restore)return
      const {mesh,lo,lo2,hull}=batch
      const {volumes,bound}=boundsFor(mesh,[mesh,lo,lo2,hull],.35)
      state={shown:mesh.count,volumes,bound}
      colourPass(batch,state)
      casters.set(batch,state)
    }
    const {volumes}=state,{instanceMatrix:poses,instanceColor:colors}=batch.mesh
    if(restore){state.shown=volumes.length;state.revision=-1;return}
    if(state.revision===revision&&state.core===core)return
    state.revision=revision
    state.core=core
    if(state.bound&&!clip.intersectsSphere(state.bound)){state.shown=0;return}
    let shown=0,first=-1,last=-1
    for(let i=0;i<volumes.length;i++){
      const s=volumes[i]
      if(!clip.intersectsSphere(s)||behindGlobe(s.center,s.radius,axis,distance,core))continue
      if(shown!==i){
        volumes[i]=volumes[shown];volumes[shown]=s
        swap(poses.array,16,i,shown)
        if(colors)swap(colors.array,3,i,shown)
        if(first<0)first=shown
        last=i
      }
      shown++
    }
    state.shown=shown
    if(first>=0){
      updateInstances(poses,first,last)
      if(colors)updateInstances(colors,first,last)
    }
  }
  return {begin,filter,blank,reset}
}
