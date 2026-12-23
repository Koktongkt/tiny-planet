import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Quaternion,Raycaster,Group,MeshBasicMaterial,Vector3} from 'three'
import {applyTrainSkin} from '../../src/art/train/carriage.js'
import {createServer} from 'vite'

// Use Vite's actual development flag and the same URL as the art review.
test('terrain preview keeps the enlarged train clear around the loop',async()=>{
 const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}})
 const globals={window:globalThis.window,location:globalThis.location}
 try {
  globalThis.window={}
  globalThis.location={search:'?view=zone&enter&nosave&railDraft&engineering&terrain'}
  const {railTour,axlePose,longD,halfGauge,crossingOffset,bridgeEdge,padOffset,bodyScale,vergeHeight,railDir,railTangent,railHeight,railPoint,lonAtArc,RAIL_LEN,railOff,railSpan,TRESTLE,railBehind,onTrestle}=await server.ssrLoadModule('/src/world/railway.js')
  const {height,R}=await server.ssrLoadModule('/src/world.js')
  const {halts}=await server.ssrLoadModule('/src/world/railReview.js')
  assert.equal(bodyScale,1.20)
  const {railVerge}=await server.ssrLoadModule('/src/world/railVerge.js')
  const plants=railVerge()
  assert.deepEqual(plants,railVerge())
  assert.deepEqual([...new Set(plants.map(p=>p.id))].sort(),['vegBush','vegFern','vegFlowerBush','vegGrass','vegTallGrass'])
  for(const {n,lift,id} of plants){
   assert.ok(Number.isFinite(lift))
   assert.ok(Math.abs(railOff(n))*R>(id.endsWith('Bush')?.4:.26))
   for(const h of halts)assert.ok(railDir(h.lon).distanceTo(n)*R>.78)
  }
  const {stationPlatforms,stationLevel,deckRise}=await server.ssrLoadModule("/src/world/stationFloor.js")
  const obstacles=[]
  function edge(lon,side,width,length,what){
   const n=railPoint(lon,side),f=new Vector3().copy(railTangent(lon)).projectOnPlane(n).normalize()
   obstacles.push({lon,n,pt:n.clone().multiplyScalar(R+railHeight(lon)+deckRise),f,x:n.clone().cross(f),width,length,what})
  }
  for(const h of halts)for(let j=0;j<16;j++)edge(railBehind(h.lon,(j-7.5)*.08),h.side*padOffset,.17,.039,h.name)
  const {poseOnGround}=await server.ssrLoadModule('/src/world/gatePose.js')
  const pet=new Group()
  for(const [i,{boards}] of stationPlatforms().entries()){
   const h=halts[i]
   for(const b of boards){
    assert.ok(Math.abs(stationLevel(b.n)-b.y)<1e-6)
    poseOnGround(pet,b.n,b.f,0)
    assert.ok(Math.abs(pet.position.length()-R-b.y)<1e-6)
    if(b.run)edge(b.l,b.x,b.w/2,b.d/2,'stairs')
   }
   for(const run of [-1,1,2]){
    const steps=boards.filter(b=>b.run===run)
    assert.ok(steps.length>=4)
    const start=run===2?railPoint(railBehind(h.lon,-h.access),h.side*(padOffset+.12)):boards[run<0?15:0].n
    const path=[start,...steps.map(b=>b.n)]
    for(const offset of [-.08,0,.08]){
     let previous=Infinity
     for(let j=1;j<path.length;j++)for(let k=0;k<=24;k++){
      const b=steps[j-1]
      const n=path[j-1].clone().lerp(path[j],k/24).addScaledVector(run===2?b.f:b.across,offset/R).normalize()
      const y=stationLevel(n)
      assert.notEqual(y,null,h.name+' gap on run '+run)
      assert.ok(y>=previous-.04||previous===Infinity,h.name+' drop')
      assert.ok(y<=previous+.002,h.name+' rise')
      previous=y
     }
    }
   }
  }
  await import('./_dom-stub.mjs')
  const {openStations}=await server.ssrLoadModule('/src/world/railStations.js')
  const {batches}=await server.ssrLoadModule('/src/art/chibi/batches.js')
  const tallest=Math.max(...batches.flat().map(row=>row[2]))
  const stations=openStations()
  assert.equal(stations.children.filter(o=>o.userData.outline).length,halts.length)
  for(const mesh of stations.children)if(mesh.isMesh){
    mesh.geometry.computeBoundingSphere()
    assert.ok(mesh.geometry.boundingSphere.radius<1.5,'station mesh spans multiple stops')
  }
  stations.updateMatrixWorld(true)
  // Shoot radial rays up from the walkable strip, including under the fascia.
  for(const h of halts){
   let clear=Infinity
   for(let j=-12;j<=12;j++)for(const inset of [.035,.07,.10,.13,.145]){
    const l=railBehind(h.lon,-h.side*((h.access===0?-.31:.162)+j*.024))
    const n=railPoint(l,h.side*(padOffset-inset))
    const level=stationLevel(n)
    if(level===null)continue
    const start=n.clone().multiplyScalar(R+level+.015)
    const hit=new Raycaster(start,n,0,.9).intersectObject(stations,true)[0]
    if(hit)clear=Math.min(clear,hit.distance+.015)
   }
   assert.ok(Number.isFinite(clear)&&clear>tallest+.01,h.name+' clearance '+clear)
  }
  stations.dispose()
  for(let s of [-1,1])for(let i=0;i<100;i++)edge(TRESTLE.lon0+(TRESTLE.lon1-TRESTLE.lon0)*(i+.5)/100,s*bridgeEdge,.026,.016,'bridge')
  // The canopy is rigid. Trim follows each board on the curve.
  for(const h of halts){
   const centre=railBehind(h.lon,-h.side*(h.access===0?-.31:.162))
   for(const [inset,width,length,what] of [[.069,.237,.355,'roof'],[.09,.05,.29,'fittings']]){
    edge(centre,h.side*padOffset,width,length,what)
    const o=obstacles.at(-1)
    o.pt.addScaledVector(o.x,inset*h.side)
   }
   for(let j=0;j<16;j++)edge(railBehind(h.lon,(j-7.5)*.08),h.side*(padOffset-.173),.005,.04,'trim')
  }
  const spans=Math.max(2,Math.round(railSpan(TRESTLE.lon0,TRESTLE.lon1)/.34))
  for(const s of [-1,1])for(let i=0;i<=spans;i++){
   const half=(i===0||i===spans) ? .0375 : .0305
   edge(TRESTLE.lon0+(TRESTLE.lon1-TRESTLE.lon0)*i/spans,s*bridgeEdge,half,half,'cap')
  }
  for(const c of [1.35558,1.83759,...halts.filter(h=>h.side<0).map(h=>railBehind(h.lon,-h.access))])
   for(let s of [-1,1])edge(railBehind(c,s*.236),s*crossingOffset,.027,.11,'crossbuck')
  let maxGrade=0,cut=0,fill=0,clear=1
  const m={}
  const {length,width,size}=longD
  function frame(l,engine){
   const pos=new Vector3(),q=new Quaternion()
   axlePose(l,engine,pos,q)
   const axes=[new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1)].map(a=>a.applyQuaternion(q))
   return {pos,axes}
  }
  let roofGap=Infinity, terrainGap=Infinity,axleError=0,middleError=0
  // Compare centre-of-bridge speed with open track on this exact alignment.
  let bridgeSpeed=0,cruiseSpeed=0
  for(let i=0;i<5000;i++){
    const t=railTour.period*i/5000
    const s=railTour.position(t),speed=(railTour.travel(t+.01)-railTour.travel(t-.01))/.02
    if(onTrestle(lonAtArc(s)))bridgeSpeed=Math.max(bridgeSpeed,speed)
    cruiseSpeed=Math.max(cruiseSpeed,speed)
  }
  assert.ok(bridgeSpeed>.4 && bridgeSpeed<cruiseSpeed*.8)
  assert.ok(Math.abs(railTour.travel(railTour.period)-RAIL_LEN)<1e-6)
  // Second coach door is the designated stop reference.
  for(const [i,h] of halts.entries()){
   const engine=lonAtArc(railTour.position(railTour.legs[i].start+.5))
   const lounge=frame(railBehind(engine,2*.44*length),false)
   const door=lounge.pos.clone().addScaledVector(lounge.axes[2],.137*length)
   const centre=railDir(h.lon).multiplyScalar(R+railHeight(h.lon))
   assert.ok(Math.abs(door.sub(centre).dot(railTangent(h.lon)))<.025,h.name)
  }
  const extents=[.105*bodyScale*width,.064*size,.195*length]
  for(let i=0;i<12000;i++){
   const l=lonAtArc(RAIL_LEN*i/12000)
   maxGrade=Math.max(maxGrade,Math.abs(railHeight(lonAtArc(RAIL_LEN*(i+1)/12000))-railHeight(l))*12000/RAIL_LEN)
   if(!onTrestle(l))for(const dx of [-.12,0,.12]){
     const g=height(railPoint(l,dx)),h=vergeHeight(l,dx)
     cut=Math.max(cut,g-h);fill=Math.max(fill,h-g);clear=Math.min(clear,railHeight(l)+.018-h)
   }
   const coach=frame(l,false),next=frame(railBehind(l,.44*length),false)
   // Bound both roof types, including the cab overhang at the engine rear.
   const engine=frame(l,true)
   for(const leading of [engine,coach]){
    const roof=c=>c.pos.clone().addScaledVector(c.axes[1],.292*size)
    const d=roof(leading).sub(roof(next))
    let separation=-Infinity
    for(const t of [...leading.axes,...next.axes,...leading.axes.flatMap(a=>next.axes.map(b=>a.clone().cross(b).normalize()))]){
     if(t.lengthSq()<.01)continue
     let gap=Math.abs(d.dot(t))
     for(let j=0;j<3;j++){
      const leadExtent=leading===engine && j===2 ? .20*length : extents[j]
      gap-=leadExtent*Math.abs(t.dot(leading.axes[j]))+extents[j]*Math.abs(t.dot(next.axes[j]))
     }
     separation=Math.max(separation,gap)
    }
    roofGap=Math.min(roofGap,separation)
   }
   for(const vehicle of [coach,engine]){
    const {pos,axes:[x,y,f]}=vehicle
    const pt=pos.clone().addScaledVector(y,.16*size)
    for(const o of obstacles){
     if(pt.distanceToSquared(o.pt)>1.5)continue
     const rel=o.pt.clone().sub(pt)
     let gap=-Infinity
     for(const v of [o.f,o.x,f,x]){
      gap=Math.max(gap,Math.abs(rel.dot(v))-Math.abs(v.dot(x))*.108*bodyScale*width-Math.abs(v.dot(f))*.207*length-Math.abs(v.dot(y))*.17*size-Math.abs(v.dot(o.f))*o.length-Math.abs(v.dot(o.x))*o.width)
     }
     m[o.what]=Math.min(m[o.what]??1,gap)
    }
    for(const s of [-1,1]){
     for(const axle of vehicle===coach?[-.118,.118]:[-.109,0,.109]){
      const contact=pos.clone().addScaledVector(x,s*halfGauge).addScaledVector(f,axle*length).addScaledVector(y,-.005*size).normalize()
      const error=Math.abs(railOff(contact)*R-s*halfGauge)
      if(axle===0)middleError=Math.max(middleError,error)
      else axleError=Math.max(axleError,error)
     }
     for(const dz of [-.18,0,.18]){
      const n=pos.clone().addScaledVector(x,s*.108*bodyScale*width).addScaledVector(f,dz*length).addScaledVector(y,.039*size)
      const h=n.length()-R
      n.normalize()
      const a=Math.atan2(n.x,n.z)
      if(!onTrestle(a))terrainGap=Math.min(terrainGap,h-vergeHeight(a,railOff(n)*R,n))
     }
    }
   }
  }
  assert.ok(roofGap>.005,`coach roof clearance ${roofGap}`)
  assert.ok(terrainGap>.06,`terrain clearance ${terrainGap}`)
  assert.ok(axleError<.021 && middleError<.021,`rail offsets ${axleError}, ${middleError}`)
  assert.ok(maxGrade<=.055001)
  assert.ok(clear>.02 && cut>.03 && fill>.04)
  for(const h of halts) assert.ok(m[h.name]>.04,h.name)
  assert.ok(m.roof>.04 && m.fittings>.04 && m.trim>.035)
  assert.ok(m.stairs>.04)
  assert.ok(m.cap>.08)
  assert.ok(m.bridge>.08 && m.crossbuck>.14)
 } finally {
  for(const [key,value] of Object.entries(globals)){
   if(value===undefined)delete globalThis[key]
   else globalThis[key]=value
  }
  await server.close()
 }
})

for(const touch of [true,false])test('8% carriage bodies retain wheel positions and length, touch='+touch,()=>{
 const paint=new MeshBasicMaterial()
 function model(upperScale){
  const cars=Array.from({length:4},()=>new Group())
  const skin=applyTrainSkin(cars,{body:paint,glow:paint},{upperScale,touch})
  const geometry=cars.slice(1).map(c=>c.children.map(m=>m.geometry))
  skin.restore()
  return geometry.flat()
 }
 const original=model(1),large=model(1.08)
 original.forEach((g,i)=>{
  const p=g.attributes.position,q=large[i].attributes.position
  for(let j=0;j<p.count;j++){
   assert.equal(q.getZ(j),p.getZ(j))
   if(p.getY(j)<=.066){
    assert.equal(q.getX(j),p.getX(j))
    assert.equal(q.getY(j),p.getY(j))
   }
  }
  assert.ok(large[i].boundingBox.max.x<=.112*1.08)
  g.dispose()
  large[i].dispose()
 })
 paint.dispose()
})
