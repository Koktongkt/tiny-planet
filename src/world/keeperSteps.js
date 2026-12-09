// The carved approach to Keeper's Peak. The steps are cut out of the shelf's slabs. Every cut is closed behind a
// stack of smaller slabs in the shelf's own design (the slabs themselves are hollow shells), and where the cut is
// deepest one more slab spans it as an arch she walks under, on thick piers of slabs. Along their grass sides the steps run
// in a curb of low mossy slabs with half-buried stones and the kit's plants, and they start from a landing stone in the turf.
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
const BACKING=.16 // the dark backing of a cut face, inside the slab stacks that dress it
// Bedding courses up a cut face: [fraction of its height, how far that course steps back into the rock]
const STRATA=[[0,0],[.18,.012],[.2,.03],[.46,.018],[.49,.042],[.74,.025],[.77,.05],[1,.04]]
// Ink lines along the stone's crisp edges (tread noses, the edging's rims), as the slabs' outlines read: a thin crossed
// ribbon along a polyline in the court frame, drawn in the outline colour. Collected per build by approachSteps.
let INK=[]
const INK_R=.005,SIDE_INK=.0024 // the edging's inner rim: finer than the noses, so the long runs read as stone edges, not pen strokes
function inkLine(points,r=INK_R){
  const P=points.map(p=>new THREE.Vector3(...p))
  for(let n=1;n<P.length;n++){
    const a=P[n-1],b=P[n],up=a.clone().add(b).multiplyScalar(.5).setY((a.y+b.y)/2+datum).normalize()
    const side=up.clone().cross(b.clone().sub(a)).normalize()
    const lift=up.clone().multiplyScalar(r*.6)
    for(const off of [up.clone().multiplyScalar(r),side.clone().multiplyScalar(r)]){
      const a0=a.clone().add(lift).sub(off),a1=a.clone().add(lift).add(off),b0=b.clone().add(lift).sub(off),b1=b.clone().add(lift).add(off)
      INK.push(...a0.toArray(),...b0.toArray(),...b1.toArray(),...a0.toArray(),...b1.toArray(),...a1.toArray())
    }
  }
}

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
// The shelf slabs beside the steps are drawn back from them whole rather than sawn: each slab is squeezed across the
// steps, about its own middle, so its rounded rim (the top RIM of it) comes just to the cut face and the body below
// stands back WALL_DEPTH, behind the wall that dresses it (dressing). It stays one complete stone over the wall.
// A slab that straddles the steps (the court they climb onto) is left to the trim.
export const RIM=.2
const WALL_DEPTH=.46
// where wall courses (or the arch piers) actually stand on each side, as [z0,z1,top] spans: the shelf's body draws
// back over them only, and only below the wall's top; above it and elsewhere it comes right out to the cut face
let COVER=null // null: drawn back all along
const covered=(side,z,h)=>!COVER?1:Math.max(0,...COVER[side].map(([z0,z1,top])=>
  Math.min(1,(z-z0)/.1,(z1-z)/.1)*(1-THREE.MathUtils.smoothstep(h,top-.06,top))))
function corridor(z){
  const f=flights.find(({a,b})=>z<=a.z&&z>=b.z)
  if(!f)return null
  const t=(z-f.a.z)/(f.b.z-f.a.z),x=THREE.MathUtils.lerp(f.a.x,f.b.x,t),w=THREE.MathUtils.lerp(f.a.w,f.b.w,t)
  return {l:x-w-WALL,r:x+w+WALL}
}
// the widest the cut runs about z, so where flights meet at an angle the slab is drawn back clear of both
function corridorNear(z){
  let c=null
  for(let dz=-.2;dz<=.2001;dz+=.05){const k=corridor(z+dz);if(k)c=c?{l:Math.min(c.l,k.l),r:Math.max(c.r,k.r)}:k}
  return c
}
// A slab the steps run right through is rebuilt whole on either side of them: each piece is a complete slab of
// its own (rounded rim all round), turned along the steps and set just clear of the cut, at the old slab's level,
// so the walls stand under its rim. Pieces are marked whole, and nothing draws them back or trims them.
const OVER=.18
export function wholeSlabs(parts,meta,build){
  const out=[]
  const toMap=(x,y,z)=>{const s=datum/(y+datum);return [x*s,z*s]}
  // the cut carried on past either end of the steps, to sort a slab they end inside into its two sides
  const ends=[flights[0].a.z,flights.at(-1).b.z]
  const along=z=>corridor(Math.min(ends[0],Math.max(ends[1],z)))
  const mid=z=>{const c=along(z);return (c.l+c.r)/2}
  parts.forEach((g,i)=>{
    const m=meta[i],p=g.attributes.position,pts=[]
    let inside=0
    for(let k=0;k<p.count;k++){
      const [x,z]=toMap(p.getX(k),p.getY(k),p.getZ(k)),c=corridor(z)
      if(c&&x>c.l&&x<c.r)inside++
      pts.push([x,z,along(z)])
    }
    // every slab the steps cut into but the court itself, which they climb onto
    if(!m||m.i===0||!inside){out.push(g);return}
    const pieces=[]
    for(const side of [-1,1]){
      const own=pts.filter(([x,,c])=>side*(x-(side>0?c.r:c.l))>0)
      if(own.length<p.count*.06)continue
      const Z0=Math.min(...own.map(q=>q[1])),Z1=Math.max(...own.map(q=>q[1]))
      // a long side is laid as a few overlapping slabs, each following its own reach of the steps
      const n=Math.max(1,Math.round((Z1-Z0)/1.1)),step=(Z1-Z0)/n
      for(let k=0;k<n;k++){
        const z0=Z0+k*step-(k?OVER:0),z1=Z0+(k+1)*step+(k<n-1?OVER:0)
        const part=own.filter(q=>q[1]>=z0&&q[1]<=z1)
        if(part.length<12)continue
        const piece=fit(part,side,z0,z1,m,i*4+k)
        if(piece)pieces.push(piece)
      }
    }
    if(pieces.length)out.push(...pieces);else out.push(g)
  })
  return out
  function fit(own,side,z0,z1,m,i){
    let dx=mid(z1)-mid(z0),dz=z1-z0;const n=Math.hypot(dx,dz);dx/=n;dz/=n
    const ax=dz,az=-dx // across the steps; with (dx,dz) along them, a turn and not a mirror
    const U=([x,z])=>x*ax+z*az,T=([x,z])=>x*dx+z*dz
    const outward=side*ax>0 // the far side of the piece lies at larger U
    let edgeU=outward?-Infinity:Infinity
    for(let z=z0;z<=z1+1e-6;z+=.05){const c=along(z);const e=U([side>0?c.r:c.l,z]);edgeU=outward?Math.max(edgeU,e):Math.min(edgeU,e)}
    const us=own.map(U),ts=own.map(T),far=outward?Math.max(...us):Math.min(...us)
    const D=(Math.max(...ts)-Math.min(...ts))/2/.96,narrow=Math.abs(far-edgeU)/2/1.04
    if(narrow<.18||D<.2)return null
    // never a thin sliver of a slab: at least about half as wide as it is long, reaching back from the cut
    const W=Math.max(narrow,.42,D*.5)
    const uc=edgeU+Math.sign(far-edgeU)*W*1.04,tc=(Math.max(...ts)+Math.min(...ts))/2
    const sc=(m.y+m.h+datum)/datum
    let cx=(tc*dx+uc*ax)*sc,cz=(tc*dz+uc*az)*sc,piece
    for(let it=0;it<5;it++){
      piece=build([cx,m.y+m.slope*(m.z-cz),cz,W,D,m.h],m.i,7919+i*31+side*7,m.slope,[[ax,az],[dx,dz]])
      // how far it still reaches into the cut, then step it out by that much
      const q=piece.attributes.position;let reach=-Infinity
      for(let k=0;k<q.count;k++){const [x,z]=toMap(q.getX(k),q.getY(k),q.getZ(k)),c=corridor(z);if(c)reach=Math.max(reach,side*((side>0?c.r:c.l)-x)+.012)}
      if(Math.abs(reach)<=.004)break
      cx+=side*reach*sc
    }
    piece.userData.whole=side
    return piece
  }
}
export function clearSteps(parts,wide=true){
  const near_=wide?corridorNear:corridor
  for(const g of parts){
    if(g.userData.whole)continue
    const p=g.attributes.position,map=[]
    let cx=0,cz=0
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),s=datum/(y+datum),x=p.getX(i)*s,z=p.getZ(i)*s
      map.push([x,y,z]);cx+=x;cz+=z
    }
    cx/=p.count;cz/=p.count
    // the slab's own top along its length (bank slabs are pitched down the slope), so its rim band is measured from the
    // top above each vertex rather than from its highest corner
    const tops=new Map(),bin=z=>Math.round(z/.1)
    map.forEach(([,y,z])=>tops.set(bin(z),Math.max(tops.get(bin(z))??-Infinity,y)))
    const localTop=z=>{let t=-Infinity;for(let k=-2;k<=2;k++)t=Math.max(t,tops.get(bin(z)+k)??-Infinity);return t}
    const band=(y,z)=>{const t=localTop(z);return THREE.MathUtils.smoothstep(y,t-RIM-.09,t-RIM+.02)}
    // which side of the steps the slab stands on
    const mid=near_(cz)
    let side=0
    if(mid){if(cx>mid.r)side=1;else if(cx<mid.l)side=-1}
    else{const c=map.map(([,,z])=>near_(z)).find(Boolean);if(c)side=cx>c.r?1:cx<c.l?-1:0}
    if(!side)continue
    // its nearest reach toward them in each slice along its length, over the rim band and over the body below
    const reachRim=new Map(),reachBody=new Map()
    map.forEach(([x,y,z])=>{
      if(!near_(z))return
      const u=side*(x-cx),k=bin(z),m=band(y,z)>.5?reachRim:reachBody
      m.set(k,Math.min(m.get(k)??0,u))
    })
    const near=(m,z)=>{let r=0;for(let k=-1;k<=1;k++)r=Math.min(r,m.get(bin(z)+k)??0);return r}
    let moved=false
    map.forEach(([x,y,z],i)=>{
      const c=near_(z),u=side*(x-cx)
      if(!c||u>=0)return
      const edge=side*((side>0?c.r:c.l)-cx) // where the cut face stands, as a (negative) offset from the slab's middle
      // the rim lands on the cut face, the body below stands back behind the wall; never drawn out toward the steps
      const rr=near(reachRim,z),rb=Math.min(rr,near(reachBody,z))
      const kRim=rr<0?Math.min(1,Math.max(0,(edge+.012)/rr)):1
      const kBody=THREE.MathUtils.lerp(kRim,rb<0?Math.min(1,Math.max(0,(edge+WALL_DEPTH)/rb)):1,covered(side,z,Math.hypot(p.getX(i),y+datum,p.getZ(i))-R))
      const k=THREE.MathUtils.lerp(kBody,kRim,band(y,z))
      if(k>=1)return
      p.setX(i,(cx+side*u*k)/(datum/(y+datum)));moved=true
    })
    if(moved){p.needsUpdate=true;g.computeVertexNormals()}
  }
  return parts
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
      const rows=[],rng=mulberry32(87+i*7919),hasMoss=rng()<.55
      const corner=rng()<.5?-1:1, both=rng()<.25, phase=rng()*Math.PI*2, amount=1+.25*rng()
      const moss=['#8fa468','#899e64','#97a96d'][i%3]
      const rock=['#aaa69a','#a39f92','#afa799'][i%3]
      const fringe='#'+new THREE.Color(rock).lerp(new THREE.Color(moss),.45).getHexString() // the thin, sun-dried edge of a patch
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
      // Moss grows where feet don't wear it: in a back corner against the next riser and creeping along that side, with
      // a softer fringe round it. Clipped on the tread itself so it lies flush with the cut stone.
      function coverage(u,v){
        const back=(v-.6)/.38,side=c=>(c*u-.5)/.5
        const reachOf=c=>Math.max(back*.55+side(c)*.6,side(c)*.75-.18,back*.42-.22)
        const grow=Math.max(reachOf(corner),both?reachOf(-corner)-.12:-1)
        const noise=.08*Math.sin(u*9+phase)+.06*Math.sin(v*13+u*4+phase)+.035*Math.cos(u*21-v*9+phase)
        return (grow+noise)*amount-.4
      }
      // split a polygon (with its levels) at a level threshold
      function clip(points,levels,th){
        const above=[],below=[]
        for(let n=0;n<points.length;n++){
          const m=(n+1)%points.length,d=levels[n]-th,e=levels[m]-th
          ;(d>0?above:below).push([points[n],levels[n]])
          if((d>0)!==(e>0)){
            const t=d/(d-e),pt=points[n].map((v,k)=>THREE.MathUtils.lerp(v,points[m][k],t))
            above.push([pt,th]);below.push([pt,th])
          }
        }
        return [above,below]
      }
      function paintTriangle(points,levels){
        const [green,bare]=clip(points,levels,0)
        const [core,edge]=green.length>=3?clip(green.map(p=>p[0]),green.map(p=>p[1]),.07):[[],[]]
        for(const [polygon,color] of [[bare,rock],[edge,fringe],[core,moss]]){
          for(let n=2;n<polygon.length;n++)tri(polygon[0][0],polygon[n-1][0],polygon[n][0],color)
        }
      }
      const depths=[-.005,.028,.091,.48,.98,1.045]
      inkLine(rows.map(r=>r[1])) // the worn nose's front edge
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

// Everything around the treads: cut faces, the side edging and its stones in the slab design (in the court frame); and
// where the kit's plants grow along it (map x, z, surface height, plant id, size, turn, tint), for KeeperCourt to draw.
const VERGE_MIX=[['vegGrass',.66],['vegTallGrass',.2],['vegFlower',.05],['vegFern',.09]]
const pickPlant=r=>{for(const [id,w] of VERGE_MIX){if(r<w)return id;r-=w}return 'vegGrass'}
function edgeGeometry(top,toCourt){
  const ground=(x,z)=>height(trailNormal(x,z))
  const rockAt=(x,z)=>{const v=sample(top,x,z);return v===NONE?-9:v}
  const L=(x,z,h)=>localPoint(x,z,h,R)
  const plants=[],stones=[]
  const plant=(x,z,h,rng,id=pickPlant(rng()))=>plants.push({x,z,h,id,s:.72+.4*rng(),yaw:rng()*Math.PI*2,b:rng()})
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
          const midH=Math.max(g2+.02,THREE.MathUtils.lerp(lip,g,.42)+.03),footH=g-.035
          return {z,x,lip,rocky:rock>.07,wet,
            inner:L(x(.004),z,prev-.03),lipIn:L(x(.006),z,lip),lipOut:L(x(.07),z,lip-.012+wob),
            mid:L(x(.2),z,midH),foot:L(x(.42),z,footH),
            // the cut face in bedding courses that step back into the rock, a mossy lip where it meets the slab
            // the cut face, set back inside the stacked slabs that dress it (dressing): only a dark backing for their gaps
            wall:STRATA.map(([f,d],n)=>L(x(BACKING+d),z,THREE.MathUtils.lerp(lip,wallTop>lip+.03?wallTop:lip,f)))}
        }
        const cols=T.map(col)
        const stone=['#a6a292','#a29e90','#aaa596'][i%3],face=['#928e82','#8c887c','#979387'][i%3]
        inkLine(cols.map(c=>c.lipIn),SIDE_INK) // the inner rim only: the outer one follows the edging's wobble
        for(let k=1;k<cols.length;k++){
          const p=cols[k-1],q=cols[k],flip=side<0
          const Q=(a1,b1,c1,d1,colr)=>flip?quad(a1,d1,c1,b1,colr):quad(a1,b1,c1,d1,colr)
          Q(p.inner,q.inner,q.lipIn,p.lipIn,face) // the edging's inner face, down past the tread's side
          Q(p.lipIn,q.lipIn,q.lipOut,p.lipOut,stone) // its top
          if(!(p.wet||q.wet)){
            Q(p.lipOut,q.lipOut,q.mid,p.mid,'#8f8b7e') // the slope down into the turf, under the curb slabs
            Q(p.mid,q.mid,q.foot,p.foot,'#8a8679')
          }
          if(p.rocky||q.rocky)for(let n=1;n<STRATA.length;n++)Q(p.wall[n-1],q.wall[n-1],q.wall[n],p.wall[n],'#7f7b70')
        }
        // half-sunk stones in the slab design and the kit's grass along the open side, clear of the cut faces and the water
        const open=cols.every(c=>!c.rocky&&!c.wet)
        if(!open)continue
        // a curb of low mossy slabs in the shelf's design along the grass side, one per step, overlapping the next
        {
          const c=col(.5),len=Math.hypot(a.z-b.z,a.x-b.x),x=c.x(.15+.03*rng()),g=ground(x,c.z),across=.12+.03*rng()
          stones.push(slab(x,c.z,g-.05,axis(x,c.z,side),[across,len/2+.05+.02*rng(),c.lip+.035-(g-.05)],44+(i%4),13000+i*37+side*11,toCourt,(a.h-b.h)/len*.8,true))
        }
        if(i%2===(side>0?1:0)&&rng()<.75){
          const t=.2+.6*rng(),c=col(t),d=.44+.08*rng(),x=c.x(d),g=ground(x,c.z),size=.09+.05*rng()
          stones.push(slab(x,c.z,g-.05,axis(x,c.z,side),[size,size*(.7+.3*rng()),.07+.06*rng()],40+(i%4),12000+i*31+side,toCourt,0,true))
          for(let n=0;n<2;n++){const u=rng()*Math.PI*2,px=x+Math.cos(u)*(size+.03),pz=c.z+Math.sin(u)*(size+.03);plant(px,pz,ground(px,pz),rng,rng()<.5?'vegFern':'vegTallGrass')}
        }
        // a dense fringe where the edging meets the turf, thinning out into the lawn
        for(let n=0;n<4;n++){
          if(rng()<.3)continue // gaps of bare turf
          const t=(n+rng())/4,c=col(t),d=.32+.2*rng()**.8
          plant(c.x(d),c.z,ground(c.x(d),c.z),rng)
        }
        if(rng()<.4){
          const t=rng(),c=col(t),d=.45+.4*rng()
          plant(c.x(d),c.z,ground(c.x(d),c.z),rng)
        }
      }
    })
  })
  // the landing stone's ring of grass
  const s0=stations[0],rng=mulberry32(4471)
  for(let n=0;n<7;n++){
    const u=2*Math.PI*(n+rng()*.6)/7,r=1.06+.2*rng(),x=s0.x+Math.cos(u)*.48*r,z=s0.z+.36+Math.sin(u)*.38*r
    plant(x,z,ground(x,z),rng)
  }
  return {edges:mergeGeometries([edges,...stones]),plants}
}

// out from the steps on this side at map (x, z)
const axis=(x,z,side)=>trailNormal(x+side*.05,z).sub(trailNormal(x,z))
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
  // The cut sides in long runs, not a column per step: a stretch of WALL_RUN flights shares one stack of tall
  // courses, standing under the rim of the whole shelf slab drawn back over it (clearSteps).
  let n=0
  const WALL_RUN=3,COURSE=.6,BEND=.035
  // how far the middle of a stretch of flights strays from the straight line between its ends
  const bend=g=>{
    const a=flights[g[0]].a,b=flights[g.at(-1)].b,len=Math.hypot(a.z-b.z,a.x-b.x)
    return Math.max(...g.map(i=>Math.abs(((flights[i].b.x-a.x)*(b.z-a.z)-(flights[i].b.z-a.z)*(b.x-a.x))/len)))
  }
  for(const side of [-1,1]){
    // which flights stand below the shelf on this side
    const rising=flights.map(({a,b,h})=>{
      const z=(a.z+b.z)/2,cx=(a.x+b.x)/2,w=(a.w+b.w)/2,len=Math.hypot(a.z-b.z,a.x-b.x)
      // mostly over rock (the slab's rounded end may leave a few cells under its rim open)
      let lo=Infinity,open=0
      for(const d of [.12,.2,.3,.42,.56])for(const dz of [-.5,0,.5]){const v=rockAt(cx+side*(w+d),z+dz*len);if(v===-9)open++;else lo=Math.min(lo,v)}
      return {rise:open>6?-1:lo-h-.03}
    })
    const runs=[];let run=[]
    flights.forEach((_,i)=>{if(rising[i].rise>=.08)run.push(i);else if(run.length){runs.push(run);run=[]}})
    if(run.length)runs.push(run)
    for(const r of runs){
      // stretches of up to WALL_RUN flights, only while the steps run straight enough for one slab to follow them
      const groups=[]
      for(const i of r){
        const g=groups.at(-1)
        if(g&&g.length<WALL_RUN&&bend([...g,i])<BEND)g.push(i);else groups.push([i])
      }
      for(const g of groups)place(side,g)
    }
  }
  // a stretch reaching past the shelf's end sheds the end flight that does, and that flight stands alone
  function place(side,g){
    if(wall(side,g)||g.length<2)return
    if(wall(side,g.slice(1)))return place(side,[g[0]])
    if(wall(side,g.slice(0,-1)))return place(side,[g.at(-1)])
    for(const i of g)wall(side,[i])
  }
  function wall(side,g){
    const first=flights[g[0]],last=flights[g.at(-1)],a=first.a,b=last.b
    const len=Math.hypot(a.z-b.z,a.x-b.x),mx=(a.x+b.x)/2,mz=(a.z+b.z)/2
    // out from the steps, square to this stretch, and the farthest any tread edge in it reaches along that
    const ox=side*(a.z-b.z)/len,oz=side*(b.x-a.x)/len
    let edge=-Infinity
    for(const i of g)for(const s of [flights[i].a,flights[i].b])edge=Math.max(edge,(s.x+side*s.w-mx)*ox+(s.z-mz)*oz)
    const lowH=first.h,highH=last.h,ax=(b.x-a.x)/len,az=(b.z-a.z)/len
    // the shelf over the stones' own footprint: its lowest point, so the wall tucks under the rim, and its highest
    // along the cut itself, where the slab's rim comes out over the wall
    let shelfLo=Infinity,shelfHi=-Infinity,open=0
    const reach=len/2+.1 // past each end of the stretch, as far as its slabs run
    for(const d of [.1,.16,.24,.32,.42,.5])for(const t of [-1,-.66,-.33,0,.33,.66,1]){
      const v=rockAt(mx+ox*(edge+d)+ax*t*reach,mz+oz*(edge+d)+az*t*reach)
      if(v===-9){if(g.length>1&&++open>8)return false;continue} // well past the shelf's end: a stretch sheds that flight (place)
      shelfLo=Math.min(shelfLo,v);if(d<.2)shelfHi=Math.max(shelfHi,v)
    }
    if(shelfLo===Infinity||shelfLo-lowH<.11)return true
    const rng=mulberry32(5003+g[0]*61+side*7),depth=len/2+.04+.03*rng()
    const at=d=>[mx+ox*(edge+d),mz+oz*(edge+d)]
    const out=(x,z)=>trailNormal(x+ox*.05,z+oz*.05).sub(trailNormal(x,z))
    // the wall: tall courses from below the lowest tread up under the slab's rim
    const base=lowH-.06,tall=Math.min(shelfHi-RIM+.05,shelfLo-.03)-base
    if(tall>.1){
      const courses=Math.max(1,Math.round(tall/COURSE)),width=.18+.03*rng()
      for(let c=0;c<courses;c++){
        const lo=base+tall*c/courses,hi=base+tall*(c+1)/courses+(c<courses-1?.04:0)
        const [x,z]=at(width*1.05+.012+.018*c*(c%2?1:-1))
        parts.push(slab(x,z,lo,out(x,z),[width-.015*c,depth-.02*c,hi-lo],20+n++,7700+g[0]*13+side*5+c,toCourt,0,c===0))
      }
      COVER[side].push([Math.min(a.z,b.z)-.02,Math.max(a.z,b.z)+.02,base+tall])
    }
    return true
  }
  // the arch: one slab across the deepest cut, resting on the stacks either side and pitched with the flight
  const span=flights.filter(inArch),up=span[0].a,dn=span.at(-1).b
  const zm=(up.z+dn.z)/2,xm=(up.x+dn.x)/2,hm=(up.h+dn.h)/2,wm=(up.w+dn.w)/2
  // its crown meets the shelf beside it: as high as the highest rock over its shoulders, so no sawn face shows above it
  let roof=-Infinity
  for(const dx of [.35,.5,.65,.8])for(const dz of [-.3,0,.3])roof=Math.max(roof,rockAt(xm+dx,zm+dz),rockAt(xm-dx,zm+dz))
  const depth=Math.abs(up.z-dn.z)/2+.16
  const thick=Math.max(.28,roof-(hm+ARCH.clear)+.03),pitch=(dn.h-up.h)/(up.z-dn.z)
  parts.push(slab(xm,zm,hm+ARCH.clear,axis(xm,zm,1),[wm+.42,depth,thick],27,9091,toCourt,pitch,false))
  // Piers: thick stacks of mossy slabs under both ends of the arch on both sides, from the ground up to its underside
  for(const side of [-1,1])for(const end of [-1,1]){
    const z=zm+end*(depth-.2),f=flights.find(s=>z<=s.a.z&&z>=s.b.z)??span[0],w=f.a.w
    const rng=mulberry32(7301+side*19+end*7),width=.3+.04*rng(),deep=.26+.04*rng()
    COVER[side].push([z-deep+.04,z+deep-.04,hm+ARCH.clear+.06])
    const top=hm+ARCH.clear+.06,foot=f.h-.08,courses=Math.max(2,Math.round((top-foot)/.34))
    for(let c=0;c<courses;c++){
      const lo=foot+(top-foot)*c/courses,hi=foot+(top-foot)*(c+1)/courses+.04,wd=width-.02*c
      const cx=THREE.MathUtils.lerp(f.a.x,f.b.x,.5),px=cx+side*(w+wd*1.02+.01+.015*c*(c%2?1:-1))
      parts.push(slab(px,z+.03*(rng()-.5),lo,axis(px,z,side),[wd,deep-.015*c,hi-lo],32+c+(side>0?2:0),8950+side*13+end*29+c,toCourt,0,c===0))
    }
  }
  // Where the arch's front meets the shelf, a capstone straddles the joint, half on the arch and half on the rim,
  // so the arch's rounded end never leaves a notch of sawn face beside it. Only over a solid rim (not the hillside).
  const crown=hm+ARCH.clear+thick
  for(const side of [-1,1]){
    const z=zm+depth-.14,x=xm+side*(wm+.06),rim=[]
    for(const ox of [.2,.32,.45])for(const oz of [-.1,0,.1])rim.push(rockAt(x+side*ox,z+oz))
    if(Math.min(...rim)<hm+ARCH.clear)continue
    const top=Math.max(crown,...rim)+.05,base=Math.min(crown,...rim)-.16,rng=mulberry32(6107+side*31)
    parts.push(slab(x,z,base,axis(x,z,side),[.34+.04*rng(),.22+.03*rng(),top-base],29+(side>0?1:0),8800+side*17,toCourt,pitch*.6,false))
  }
  return parts
}

// bed: the shelf's merged slabs in the court frame; toWorld places that frame on the planet.
export function approachSteps(parts,toWorld) {
  INK=[];COVER=null
  const top=newGrid() // the uncut slabs' surface, for the height of every cut face, with the shelf drawn back all along
  rasterise(top,mergeGeometries(clearSteps(parts.map(g=>g.clone()),false)),toWorld)
  COVER={'-1':[],'1':[]}
  const toCourt=toWorld.clone().invert()
  const walls=dressing(top,toCourt) // first, so the shelf draws back only where its walls stand
  const bed=mergeGeometries(clearSteps(parts))
  const rock=mergeGeometries([trimmed(bed),...walls])
  const treads=treadGeometry()
  const {edges,plants}=edgeGeometry(top,toCourt)
  const ink=new THREE.BufferGeometry();ink.setAttribute('position',new THREE.Float32BufferAttribute(INK,3))
  return {bed,rock,treads,edges,plants,ink}
}
