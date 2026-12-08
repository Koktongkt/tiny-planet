import * as THREE from 'three'

// Clip each exposed rock triangle against the river plane and its three bankside
// triangle edges. Indexing by world-space cells keeps the search on the upper reach.
export function rockWaterline(rock,water) {
  const segments=[],grid=new Map(),bounds=new THREE.Box3(),cell=.35
  function cells(box,visit){
    for(let x=Math.floor(box.min.x/cell);x<=Math.floor(box.max.x/cell);x++)
      for(let y=Math.floor(box.min.y/cell);y<=Math.floor(box.max.y/cell);y++)
        for(let z=Math.floor(box.min.z/cell);z<=Math.floor(box.max.z/cell);z++) visit(x+','+y+','+z)
  }
  function triangles(g,visit){
    const p=g.attributes.position,index=g.index,vs=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()]
    for(let i=0;i<(index?.count??p.count);i+=3){
      vs.forEach((v,j)=>v.fromBufferAttribute(p,index?index.getX(i+j):i+j))
      visit(vs,new THREE.Box3().setFromPoints(vs))
    }
  }
  rock.computeBoundingBox()
  triangles(water,(v,box)=>{
    if(!rock.boundingBox.intersectsBox(box))return
    const face=new THREE.Triangle(...v.map(p=>p.clone()))
    cells(box,key=>{if(!grid.has(key))grid.set(key,[]);grid.get(key).push(face)})
  })
  const plane=new THREE.Plane()
  triangles(rock,(v,box)=>{
    const candidates=new Set()
    cells(bounds.copy(box),key=>grid.get(key)?.forEach(f=>candidates.add(f)))
    for(const face of candidates){
      face.getPlane(plane)
      const hits=[]
      for(let j=0;j<3;j++){
        const a=v[j],b=v[(j+1)%3],da=plane.distanceToPoint(a),db=plane.distanceToPoint(b)
        if((da>0)!==(db>0)) hits.push(a.clone().lerp(b,da/(da-db)))
      }
      if(hits.length!==2)continue
      const [a,b]=hits,ba=face.getBarycoord(a,new THREE.Vector3()),bb=face.getBarycoord(b,new THREE.Vector3())
      if(!ba||!bb)continue
      let lo=0,hi=1
      for(const k of ['x','y','z']){
        if(ba[k]<0&&bb[k]<0){hi=-1;break}
        if(ba[k]<0)lo=Math.max(lo,ba[k]/(ba[k]-bb[k]))
        if(bb[k]<0)hi=Math.min(hi,ba[k]/(ba[k]-bb[k]))
      }
      if(lo>=hi)continue
      const start=a.clone().lerp(b,lo),end=a.clone().lerp(b,hi)
      const up=start.clone().normalize(),side=end.clone().sub(start).cross(up).normalize().multiplyScalar(.006)
      start.addScaledVector(up,.004);end.addScaledVector(up,.004)
      const corners=[start.clone().sub(side),start.clone().add(side),end.clone().add(side),end.clone().sub(side)]
      for(const j of [0,1,2,0,2,3])segments.push(...corners[j].toArray())
    }
  })
  const result=new THREE.BufferGeometry()
  result.setAttribute('position',new THREE.Float32BufferAttribute(segments,3))
  return result
}
