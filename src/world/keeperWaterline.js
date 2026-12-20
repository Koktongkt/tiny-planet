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
      for(let j=0;j<3;j++)vs[j].fromBufferAttribute(p,index?index.getX(i+j):i+j)
      visit(vs,bounds.setFromPoints(vs))
    }
  }
  rock.computeBoundingBox()
  triangles(water,(v,box)=>{
    if(!rock.boundingBox.intersectsBox(box))return
    const face=new THREE.Triangle(...v.map(p=>p.clone()))
    cells(box,key=>{if(!grid.has(key))grid.set(key,[]);grid.get(key).push(face)})
  })
  // Intersections are emitted as numbers before advancing. Reuse a single
  // clipping workspace for the thousands of triangles along this river.
  const plane=new THREE.Plane(), candidates=new Set()
  const add=face=>candidates.add(face), gather=key=>grid.get(key)?.forEach(add)
  const a=new THREE.Vector3(),b=new THREE.Vector3(),ba=new THREE.Vector3(),bb=new THREE.Vector3()
  const start=new THREE.Vector3(),end=new THREE.Vector3(),up=new THREE.Vector3(),side=new THREE.Vector3()
  const corner=new THREE.Vector3(),axes=['x','y','z']
  function emit(v,sign){
    corner.copy(v).addScaledVector(side,sign)
    segments.push(corner.x,corner.y,corner.z)
  }
  triangles(rock,(v,box)=>{
    candidates.clear()
    cells(box,gather)
    for(const face of candidates){
      face.getPlane(plane)
      let hits=0
      for(let j=0;j<3;j++){
        const p=v[j],q=v[(j+1)%3],da=plane.distanceToPoint(p),db=plane.distanceToPoint(q)
        if((da>0)!==(db>0)) (hits++===0?a:b).copy(p).lerp(q,da/(da-db))
      }
      if(hits!==2||!face.getBarycoord(a,ba)||!face.getBarycoord(b,bb))continue
      let lo=0,hi=1
      for(const k of axes){
        if(ba[k]<0&&bb[k]<0){hi=-1;break}
        if(ba[k]<0)lo=Math.max(lo,ba[k]/(ba[k]-bb[k]))
        if(bb[k]<0)hi=Math.min(hi,ba[k]/(ba[k]-bb[k]))
      }
      if(lo>=hi)continue
      start.copy(a).lerp(b,lo)
      end.copy(a).lerp(b,hi)
      up.copy(start).normalize()
      side.copy(end).sub(start).cross(up).normalize().multiplyScalar(.006)
      start.addScaledVector(up,.004);end.addScaledVector(up,.004)
      emit(start,-1);emit(start,1);emit(end,1)
      emit(start,-1);emit(end,1);emit(end,-1)
    }
  })
  const result=new THREE.BufferGeometry()
  result.setAttribute('position',new THREE.Float32BufferAttribute(segments,3))
  return result
}
