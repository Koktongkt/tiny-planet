// The carved approach to Keeper's Peak. The steps are cut out of the shelf's slabs. Every cut is closed behind a
// stack of smaller slabs in the shelf's own design (the slabs themselves are hollow shells), and where the cut is
// deepest one more slab spans it as an arch she walks under. Along their sides the steps run in a continuous stone edging that slopes down into the
// grass, set with half-buried stones and tufts, and they start from a landing stone in the turf.
import * as THREE from 'three'
import {R,height,waterAt} from '../world.js'
import {datum,flights,stations,localPoint,trailNormal} from './keeperTrail.js'
import {mulberry32} from './scatter.js'
import {stoneGeometry} from './keeperStone.js'
import {ledge} from './cliffLedge.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {newGrid,rasterise,sample,NONE} from './keeperMap.js'

// The arch spans the deepest cut: the flights between these stations, where the slab stands .7-.9 over the steps.
export const ARCH={from:4.70,to:4.07,clear:.48}
const inArch=({a,b})=>a.z<=ARCH.from && b.z>=ARCH.to
const WALL=.02 // the cut faces stand this far out from the tread edges (the trim planes below)
// Bedding courses up a cut face: [fraction of its height, how far that course steps back into the rock]
const STRATA=[[0,0],[.18,.012],[.2,.03],[.46,.018],[.49,.042],[.74,.025],[.77,.05],[1,.04]]
const COURSES=['#a19d90','#a8a497','#9a968a','#a4a093']

function split(poly, distance) {
  const inside=[],outside=[]
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a.p),db=distance(b.p)
    ;(da>=0?inside:outside).push(a)
    if((da>=0)!==(db>=0)){
      const t=da/(da-db),v={p:a.p.clone().lerp(b.p,t),c:a.c.clone().lerp(b.c,t)}
      inside.push(v);outside.push(v)
    }
  }
  return [inside,outside]
}
// Trim the slab triangles with each tread's footprint, keeping their colours on what survives. Each footprint is
// cut along planes through the planet centre, as the treads themselves are laid out (localPoint), so the cut
// faces stand over the tread edges however tall the rock above them. Under the arch only a band is cut.
function trimmed(bed){
  const sphere=r=>p=>Math.sqrt(r*r-p.x*p.x-p.z*p.z)-datum
  const treads=flights.map(({a,b,h})=>{
    const scale=p=>(p.y+datum)/datum // a point's map coordinates are p.x/scale, p.z/scale
    const edge=k=>({x0:a.x+k*a.w,dx:(b.x+k*b.w-a.x-k*a.w)/(b.z-a.z)})
    const L=edge(-1),Rt=edge(1),level=sphere(R+h)
    const box={z0:b.z,z1:a.z,x0:Math.min(a.x-a.w,b.x-b.w),x1:Math.max(a.x+a.w,b.x+b.w)}
    const planes=[
      p=>(a.z+.015)*scale(p)-p.z,
      p=>p.z-(b.z-.015)*scale(p),
      p=>p.x-(L.x0-WALL)*scale(p)-L.dx*(p.z-a.z*scale(p)),
      p=>(Rt.x0+WALL)*scale(p)+Rt.dx*(p.z-a.z*scale(p))-p.x,
      p=>p.y-level(p)+.022]
    return {box,planes}
  })
  const positions=[],colors=[],p=bed.attributes.position,c=bed.attributes.color
  const mx=v=>v.p.x*datum/(v.p.y+datum),mz=v=>v.p.z*datum/(v.p.y+datum)
  for(let i=0;i<p.count;i+=3){
    let polys=[[0,1,2].map(j=>({p:new THREE.Vector3().fromBufferAttribute(p,i+j),c:new THREE.Color().fromBufferAttribute(c,i+j)}))]
    for(const {box,planes} of treads){
      if(polys.every(poly=>poly.every(v=>mz(v)>box.z1+.05)||poly.every(v=>mz(v)<box.z0-.05)||poly.every(v=>mx(v)>box.x1+.05)||poly.every(v=>mx(v)<box.x0-.05)))continue
      polys=polys.flatMap(poly=>{
        const saved=[];let remainder=poly
        for(const distance of planes){
          const [inside,outside]=split(remainder,distance)
          if(outside.length>=3)saved.push(outside)
          if(inside.length<3)break
          remainder=inside
        }
        return saved
      })
    }
    for(const poly of polys)for(let j=1;j<poly.length-1;j++)for(const v of [poly[0],poly[j],poly[j+1]]){
      positions.push(...v.p.toArray());colors.push(...v.c.toArray())
    }
  }
  const rock=new THREE.BufferGeometry()
  rock.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));rock.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));rock.computeVertexNormals()
  return rock
}

// the dressed treads, worn noses and moss patches
function treadGeometry(){
  return stoneGeometry(tri=>{
    function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
    flights.forEach(({a,b,h},i)=>{
      const rows=[],rng=mulberry32(87+i*7919),hasMoss=rng()<.34
      const middle=(rng()-.5)*.45, depth=.35+.32*rng(), tilt=(rng()-.5)*.36
      const phase=rng()*Math.PI*2, reach=.71+.19*rng()
      const moss=['#96a773','#8f9f70','#a1ad79'][i%3]
      const rock=['#aaa69a','#a39f92','#afa799'][i%3]
      // Round the worn nose down into the tread below.
      for(let j=0;j<=12;j++){
        const u=j/6-1, margin=Math.abs(u)
        const chip=.009*Math.sin(i*3+j*.9)+.012*Math.sin(j*1.7+i)
        const rowsAt=[[-.005,-Math.min(.10,h-(flights[i-1]?.h??h-.025))-.012],
          [.028+chip,-.022],[.091+chip,-.007],[.48,-.004],[.98,.001],[1.045,.002]]
        rows.push(rowsAt.map(([t,d])=>{
          const x=THREE.MathUtils.lerp(a.x,b.x,t)+u*THREE.MathUtils.lerp(a.w,b.w,t)
          const z=THREE.MathUtils.lerp(a.z,b.z,t)
          return localPoint(x,z,h+d+.007*margin-.006*(1-margin*margin),R)
        }))
      }
      // Clip the colour boundary on the tread itself so the patches lie flush
      // with the cut stone. Leave bare stone around every patch.
      function coverage(u,v){
        const x=(u-middle)/reach
        const seam=depth+tilt*x+.055*Math.sin(x*5+phase)
        const width=.14*(1-x*x)+.055*Math.sin(x*7+phase)+.022*Math.cos(x*16-phase)
        return width-Math.abs(v-seam)
      }
      function paintTriangle(points,levels){
        const bare=[],green=[]
        for(let n=0;n<3;n++){
          const m=(n+1)%3,d=levels[n],e=levels[m]
          ;(d>0?green:bare).push(points[n])
          if((d>0)!==(e>0)){
            const boundary=points[n].map((v,k)=>THREE.MathUtils.lerp(v,points[m][k],d/(d-e)))
            bare.push(boundary);green.push(boundary)
          }
        }
        for(const [polygon,color] of [[bare,rock],[green,moss]]){
          for(let n=2;n<polygon.length;n++)tri(polygon[0],polygon[n-1],polygon[n],color)
        }
      }
      const depths=[-.005,.028,.091,.48,.98,1.045]
      for(let j=0;j<12;j++)for(let k=1;k<rows[j].length;k++){
        if(!hasMoss || (k!==3 && k!==4)){
          quad(rows[j][k-1],rows[j][k],rows[j+1][k],rows[j+1][k-1],k===1?'#8c887a':rock)
          continue
        }
        const rowAt=(col,t)=>rows[col][k-1].map((value,n)=>THREE.MathUtils.lerp(value,rows[col][k][n],t))
        for(let slice=0;slice<3;slice++){
          const t=slice/3,next=(slice+1)/3
          const v=THREE.MathUtils.lerp(depths[k-1],depths[k],t),w=THREE.MathUtils.lerp(depths[k-1],depths[k],next)
          const u=j/6-1,r=(j+1)/6-1
          const a=rowAt(j,t),b=rowAt(j,next),c=rowAt(j+1,next),d=rowAt(j+1,t)
          const la=coverage(u,v),lb=coverage(u,w),lc=coverage(r,w),ld=coverage(r,v)
          paintTriangle([a,b,c],[la,lb,lc]);paintTriangle([a,c,d],[la,lc,ld])
        }
      }
    })
    // The landing stone: a flat, slightly domed slab set into the turf at the foot of the first flight.
    const s0=stations[0],cx=s0.x,cz=s0.z+.36,rng=mulberry32(4421),ring=[],rim=[]
    const ground=(x,z)=>height(trailNormal(x,z))
    for(let k=0;k<11;k++){
      const t=2*Math.PI*k/11,r=1+.16*(rng()-.5)
      const x=cx+Math.cos(t)*.46*r,z=cz+Math.sin(t)*.36*r
      ring.push(localPoint(x,z,ground(x,z)+.028,R))
      const ox=cx+Math.cos(t)*.52*r,oz=cz+Math.sin(t)*.41*r
      rim.push(localPoint(ox,oz,ground(ox,oz)-.012,R))
    }
    const centre=localPoint(cx,cz,ground(cx,cz)+.036,R)
    for(let k=0;k<11;k++){
      const l=(k+1)%11
      tri(centre,ring[l],ring[k],k%3?'#aaa69a':'#a39f92')
      quad(ring[k],ring[l],rim[l],rim[k],'#8f8b7d')
    }
  })
}

// A low, rounded stone sunk into the ground at map (x, z): an icosahedron jittered by its seed.
function boulder(tri,x,z,size,seed,col){
  const rng=mulberry32(seed),base=new THREE.IcosahedronGeometry(1,0),p=base.attributes.position
  const ground=height(trailNormal(x,z))
  const at=localPoint(x,z,ground,R),up=new THREE.Vector3(...localPoint(x,z,ground+1,R)).sub(new THREE.Vector3(...at)).normalize()
  const side=new THREE.Vector3(1,0,0).projectOnPlane(up).normalize(),fwd=side.clone().cross(up)
  const stretch=[1+.35*rng(),.62+.18*rng(),.85+.3*rng()],turn=rng()*Math.PI
  const jitter=new Map()
  const vertex=i=>{
    const v=new THREE.Vector3().fromBufferAttribute(p,i),key=v.toArray().map(n=>n.toFixed(3)).join()
    if(!jitter.has(key))jitter.set(key,.85+.3*rng())
    v.multiplyScalar(jitter.get(key)).multiply(new THREE.Vector3(...stretch)).applyAxisAngle(new THREE.Vector3(0,1,0),turn)
    v.y-=.38 // sink it
    return new THREE.Vector3(...at).addScaledVector(side,v.x*size).addScaledVector(up,v.y*size).addScaledVector(fwd,v.z*size).toArray()
  }
  for(let i=0;i<p.count;i+=3){
    const a=vertex(i),b=vertex(i+1),c=vertex(i+2)
    const lift=(a[0]+b[0]+c[0])/3*up.x+(a[1]+b[1]+c[1])/3*up.y+(a[2]+b[2]+c[2])/3*up.z
    tri(a,b,c,lift>new THREE.Vector3(...at).dot(up)+size*.25?'#95a56f':col)
  }
}

// Everything around the treads: cut faces, the arch, the side edging and its stones; and the grass tufts.
function edgeGeometry(top){
  const ground=(x,z)=>height(trailNormal(x,z))
  const rockAt=(x,z)=>{const v=sample(top,x,z);return v===NONE?-9:v}
  const L=(x,z,h)=>localPoint(x,z,h,R)
  const plants=[]
  const edges=stoneGeometry(tri=>{
    function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
    flights.forEach((f,i)=>{
      const {a,b,h}=f,prev=flights[i-1]?.h??h-.04
      const T=[0,.25,.5,.75,1]
      for(const side of [-1,1]){
        const rng=mulberry32(311+i*97+(side+1)*13)
        // one column of the edge profile at fraction t along the flight
        const col=t=>{
          const z=THREE.MathUtils.lerp(a.z,b.z,t),cx=THREE.MathUtils.lerp(a.x,b.x,t),w=THREE.MathUtils.lerp(a.w,b.w,t)
          const x=d=>cx+side*(w+d)
          const lip=THREE.MathUtils.lerp(a.h,b.h,t)+.06 // the edging follows the flight's slope, just proud of every nose
          const rock=rockAt(x(.09),z)-h
          const wallTop=Math.max(lip,h+rock-.012)
          const wet=waterAt(trailNormal(x(.42),z),-.02)
          const g=ground(x(.42),z),g2=ground(x(.2),z)
          const wob=.012*Math.sin(z*23+side)+.008*Math.sin(z*47)
          return {z,x,lip,rocky:rock>.07,wet,
            inner:L(x(.004),z,prev-.03),lipIn:L(x(.006),z,lip),lipOut:L(x(.07),z,lip-.012+wob),
            mid:L(x(.2),z,Math.max(g2+.02,THREE.MathUtils.lerp(lip,g,.42)+.03)),foot:L(x(.42),z,g-.02),
            // the cut face in bedding courses that step back into the rock, a mossy lip where it meets the slab
            wall:STRATA.map(([f,d],n)=>L(x(WALL+d*(1+.6*Math.sin(z*9+n*2.1+i))),z,THREE.MathUtils.lerp(lip,wallTop>lip+.03?wallTop:lip,f))),
            wallLip:L(x(WALL+.07),z,(wallTop>lip+.03?wallTop:lip)+.004)}
        }
        const cols=T.map(col)
        const stone=['#a6a292','#a29e90','#aaa596'][i%3],face=['#928e82','#8c887c','#979387'][i%3]
        for(let k=1;k<cols.length;k++){
          const p=cols[k-1],q=cols[k],flip=side<0
          const Q=(a1,b1,c1,d1,colr)=>flip?quad(a1,d1,c1,b1,colr):quad(a1,b1,c1,d1,colr)
          Q(p.inner,q.inner,q.lipIn,p.lipIn,face) // the edging's inner face, down past the tread's side
          Q(p.lipIn,q.lipIn,q.lipOut,p.lipOut,stone) // its top
          if(!(p.wet||q.wet)){
            Q(p.lipOut,q.lipOut,q.mid,p.mid,'#9d9a8a') // the slope down into the grass, mossy at its foot
            Q(p.mid,q.mid,q.foot,p.foot,'#8fa866')
          }
          if(p.rocky||q.rocky){
            for(let n=1;n<STRATA.length;n++)Q(p.wall[n-1],q.wall[n-1],q.wall[n],p.wall[n],COURSES[(n+i)%COURSES.length])
            Q(p.wall.at(-1),q.wall.at(-1),q.wallLip,p.wallLip,'#93a46e')
          }
        }
        // stones and tufts along the open grass side, clear of the cut faces and the water
        const open=cols.every(c=>!c.rocky&&!c.wet)
        if(open&&i%2===(side>0?1:0)&&rng()<.8){
          const t=.2+.6*rng(),c=col(t)
          boulder(tri,c.x(.27+.06*rng()),c.z,.075+.05*rng(),900+i*31+side,'#9e9a8c')
        }
        if(open)for(let n=0;n<3;n++){
          const t=rng(),c=col(t)
          plants.push([c.x(.40+.1*rng()),c.z,rng()])
        }
      }
    })
  })
  // tufts: a few bent blades each, where the edging meets the turf
  const tufts=stoneGeometry(tri=>{
    for(const [x,z,r] of plants){
      const g=height(trailNormal(x,z)),base=new THREE.Vector3(...L(x,z,g-.01))
      const up=new THREE.Vector3(...L(x,z,g+1)).sub(new THREE.Vector3(...L(x,z,g))).normalize()
      const side=new THREE.Vector3(1,0,0).projectOnPlane(up).normalize(),fwd=side.clone().cross(up)
      const blades=4+Math.floor(r*3)
      for(let n=0;n<blades;n++){
        const t=2*Math.PI*(n/blades+r),lean=.35+.3*((n*7+Math.floor(r*10))%5)/5,hgt=.07+.05*((n*3+Math.floor(r*13))%4)/4
        const dir=side.clone().multiplyScalar(Math.cos(t)).addScaledVector(fwd,Math.sin(t))
        const across=up.clone().cross(dir).multiplyScalar(.012)
        const tip=base.clone().addScaledVector(up,hgt).addScaledVector(dir,hgt*lean)
        tri(base.clone().sub(across).toArray(),base.clone().add(across).toArray(),tip.toArray(),n%2?'#86b453':'#9cc761')
      }
    }
  })
  return {edges,tufts}
}

// A slab in the shelf's design, standing on the planet at map (x, z) with its base at radial height base.
// across: its local x (out from the steps); pitch: how far it leans down the flight; the result is in the court frame.
function slab(x,z,base,across,size,i,seed,toCourt,pitch=0,grounded=true){
  const up=trailNormal(x,z),origin=up.clone().multiplyScalar(R+base)
  const out=across.clone().projectOnPlane(up).normalize(),along=out.clone().cross(up)
  const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(out,up,along))
  const g=ledge([0,0,0,...size],i,mulberry32(seed),origin,q,pitch,grounded)
  return g.applyMatrix4(toCourt.clone().multiply(new THREE.Matrix4().compose(origin,q,new THREE.Vector3(1,1,1))))
}
// The cut sides: stacked slabs just clear of the tread edges, as tall as the shelf they were cut from, so the
// steps climb between rock rather than past a sawn face.
function dressing(top,toCourt){
  const parts=[],rockAt=(x,z)=>{const v=sample(top,x,z);return v===NONE?-9:v}
  const axis=(x,z,side)=>trailNormal(x+side*.05,z).sub(trailNormal(x,z))
  let n=0
  flights.forEach(({a,b,h},i)=>{
    if(i%2)return // one stack every other step: each slab is broader than a tread
    for(const side of [-1,1]){
      const t=.5,z=THREE.MathUtils.lerp(a.z,b.z,t),cx=THREE.MathUtils.lerp(a.x,b.x,t),w=THREE.MathUtils.lerp(a.w,b.w,t)
      const rng=mulberry32(5003+i*61+side*7)
      const width=.2+.07*rng(),depth=.27+.1*rng(),reach=w+width*1.15+.05
      // as tall as the lowest of the shelf over its whole footprint: it tucks under the shelf's rim, never above it
      let shelf=Infinity
      for(const dx of [-1,-.5,0,.5,1,1.4])for(const dz of [-.6,0,.6])shelf=Math.min(shelf,rockAt(cx+side*(reach+dx*width),z+dz*depth))
      const rise=shelf-h-.045
      if(rise<.16)continue
      const courses=Math.max(1,Math.round(rise/.42)),base=h-.06,tall=rise+.06
      for(let c=0;c<courses;c++){
        const lo=base+tall*c/courses,hi=base+tall*(c+1)/courses+(c<courses-1?.035:0),back=.035*c
        const x=cx+side*(reach+back+.01*c)
        parts.push(slab(x,z+.03*(rng()-.5),lo,axis(x,z,side),[width-.02*c,depth,hi-lo],20+n++,7700+i*13+side*5+c,toCourt))
      }
    }
  })
  // the arch: one slab across the deepest cut, resting on the stacks either side and pitched with the flight
  const span=flights.filter(inArch),up=span[0].a,dn=span.at(-1).b
  const zm=(up.z+dn.z)/2,xm=(up.x+dn.x)/2,hm=(up.h+dn.h)/2,wm=(up.w+dn.w)/2
  const roof=rockAt(xm+wm+.3,zm)
  const thick=Math.max(.28,roof-(hm+ARCH.clear)+.05),pitch=(dn.h-up.h)/(up.z-dn.z)
  parts.push(slab(xm,zm,hm+ARCH.clear,axis(xm,zm,1),[wm+.42,Math.abs(up.z-dn.z)/2+.16,thick],27,9091,toCourt,pitch,false))
  return parts
}

// bed: the shelf's merged slabs in the court frame; toWorld places that frame on the planet.
export function approachSteps(bed,toWorld) {
  const top=newGrid() // the uncut slabs' surface, for the height of every cut face
  rasterise(top,bed,toWorld)
  const toCourt=toWorld.clone().invert()
  const rock=mergeGeometries([trimmed(bed),...dressing(top,toCourt)])
  const treads=treadGeometry()
  const {edges,tufts}=edgeGeometry(top)
  return {rock,treads,edges,tufts}
}
