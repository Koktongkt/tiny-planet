import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {startAct} from "./act.js"
import React from 'react'
import * as T from 'three'
import {R,height,wind} from './world.js'
import {descentGeometry} from './world/keeperDescent.js'
import {track,bend,coords,forward,lookoutSeatN} from './world/peakLayout.js'
import {ledge} from './world/cliffLedge.js'
import {mulberry32} from './world/scatter.js'
import {courtFloor} from './world/courtFloor.js'
import {lookoutRuins,ruinBlocks} from './world/lookoutRuins.js'
import {KeeperLantern,engravedDisc} from './KeeperAssets.jsx'
import {useFrame} from '@react-three/fiber'
import {MEADOW_C,FIELD_R} from './world/meadowLayout.js'
import {TOUCH} from './touch.jsx'
import {toon,Basis,T as daylight,VIEW} from './common.jsx'
import {mkOutline} from './props/kit.js'
import {pinSunlight} from './world/outdoorLight.js'
import {TreeSet} from './world/TreeSet.jsx'
import {place,around} from './world.js'
import {Instanced} from './common.jsx'
import {plantGeo,plantMaterial,plantOutline} from './art/vegetation/kit.js'
import {rot} from './time/clock.js'
import {G} from './game/store.js'
import {springFlow,springPhase,goldenHour,ishiCourtStage,lookoutVisitor,courtReading,pipRest} from './world/lookoutEvents.js'
import {CourtLife,SpringLife} from './world/PeakLife.jsx'

export {track}
export {descentRoute} from './world/keeperDescent.js'
export function reviewCam(){
 const a=window.reviewAngle||[1.8,8,11.5,3.6,-.3,0]
 return {cam:track(a[0],a[1]),ch:a[2],look:track(a[3],a[4]),lh:a[5]}
}
const up=new T.Vector3(0,1,0)
const pos=(n,h=0)=>n.clone().multiplyScalar(R+height(n)+h)
const geo=new T.BufferGeometry(),v=[],colors=[],idx=[]
for(let i=0;i<=145;i++){
 let d=-.12+i*8.31/145,w=(.18+.035*Math.sin(d*.7))*Math.min(1,(146-i)/39)
 for(const f of [-1,-.67,0,.67,1]){
 const n=track(d,bend(d)+f*(w+.018*Math.sin(8*d+f)));v.push(...pos(n,.018).toArray())
 const c=new T.Color(Math.abs(f)===1?'#9daf62':Math.abs(f)>.5?'#bdb378':'#d3bd89');c.lerp(new T.Color("#a0b962"),T.MathUtils.smoothstep(d+.13*Math.sin(17*d+f),5.15,8.14));colors.push(...c.toArray())
 }
 if(i)for(let j=0;j<4;j++){const a=(i-1)*5+j;idx.push(a,a+5,a+1,a+5,a+6,a+1)}
}
geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
const items=[]
const pathMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const pondMat=pathMat.clone()
const dayTint=new T.Color(1,1,1),nightTint=new T.Color(.105,.135,.235)
const stoneMat=pinSunlight(toon('#ffffff',{vertexColors:true,side:T.DoubleSide}))
const rim=mkOutline()
const ring=[]
for(let i=0;i<9;i++){
 const a=.04+i*.492
 ring.push([1.42+1.93*Math.cos(a),-4.29-1.47*Math.sin(a),.76,.51,[.66,1.01,1.19,1.39,1.13,1.34,1.05,.89,.58][i],-.11,-Math.atan2(1.47*Math.cos(a),-1.93*Math.sin(a))])
}
const layout=[...[
 // Broad feet and receding courses support two interlocking overhangs.
 [-.21,-2.13,1.26,1.04,.75,-.19,.31],
 [-.12,-2.31,1.07,.95,.76,.30,.09],
 [.01,-2.32,.83,.81,.59,.83,-.18],
 [2.75,-2.29,1.16,1.02,.79,-.20,-.24],
 [2.52,-2.30,.91,.90,.69,.30,-.36],
 [2.36,-2.41,.79,.71,.55,.72,-.13],
 [.45,-2.36,1.19,.84,.54,1.17,.21,true,-.06],
 [1.89,-2.34,1.10,.88,.55,1.12,-.26,true,.10],
 [1.11,-2.46,1.16,.73,.46,1.42,-.06,true,-.09],
 [3.48,-2.10,1.00,.67,.50,-.13,-.19],
 ...ring,[1.18,-4.02,.37,.28,1.07,-.08,.16,false,.055],
 ].map(([d,...rest])=>[d+1.30,...rest]),
 // Broad offset shelves above the spring.
 [.48,2.09,1.29,.94,.76,-.12,.35],
 [1.42,2.58,1.40,1.03,.93,-.17,.30],
 [1.18,2.30,1.14,.78,.52,.50,.26],
 [1.70,3.24,1.10,.94,.58,-.14,-.18],
 [2.54,3.66,1.06,.73,.47,-.13,.12],
 [3.56,3.64,.86,.62,.32,-.13,-.34],
 [3.84,2.93,1.04,.66,.54,-.14,-.41],
 [4.31,2.26,.91,.67,.39,-.12,-.62],
 [4.60,1.62,.65,.47,.26,-.12,-.55],
 [3.37,.91,.56,.38,.28,-.13,-.12],
 [3.50,.87,.62,.41,.22,.105,-.12,true]]
// Overlap each terminal slab, then follow a shallow arc down to the path verge.
// Coordinates are [distance downhill, lateral offset, exposed height].
const windowWall=[
 [5.32,-1.80,.327],[5.53,-1.56,.287],[5.66,-1.28,.245],
 [5.72,-.97,.202],[5.71,-.66,.161],[5.65,-.36,.118],[5.54,-.075,.068]
]
const lookoutWall=[
 [4.84,1.395,.173],[4.94,1.12,.14],[5.05,.85,.105],[5.17,.585,.061]
]
function taper(run){
 return run.map(([d,s,rise],i)=>{
   const prev=run[Math.max(0,i-1)],next=run[Math.min(run.length-1,i+1)]
   const t=i/(run.length-1),turn=-Math.atan2(next[1]-prev[1],next[0]-prev[0])
   return [d,s,.275-.045*t,.204-.065*t,rise+.06,-.06,turn]
 })
}
// Keep seven stones in the original seeded sequence to preserve the court and spring.
layout.push(...taper(windowWall).map((a,i)=>{a[2]*=[1,.95,.56,.87,.45,.54,.25][i];a[4]*=[1,.99,.65,.8,.58,.78,.38][i];return a}))
const returnWall=taper(lookoutWall)
const rocks=[]
const slabRng=mulberry32(657)
function addSlab([d,s,w,l,h,base,turn,free=false,lean=0]){
 const n=track(d,s),origin=pos(n),along=track(d+.02,s).projectOnPlane(n).normalize(),side=along.clone().cross(n).normalize()
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(along,n,side))
 // Stable colour/moss variants even when decoration is removed.
 const variant=rocks.length<46 ? 20+rocks.length : rocks.length<48 ? 20+rocks.length+25 : 20+rocks.length+35
 const g=ledge([0,base,0,w,l,h],variant,slabRng,origin,q,0,!free,[[Math.cos(turn),Math.sin(turn)],[-Math.sin(turn),Math.cos(turn)]])
 q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),lean))
 const mesh=new T.Mesh(g,stoneMat)
 mesh.position.copy(origin);mesh.quaternion.copy(q);mesh.updateMatrixWorld()
 rocks.push(mesh)

}
layout.forEach(addSlab)
// Stagger the second and third courses, keeping the original footprint and entrance.
for(const [i,w,h,y,tilt] of [[1,.58,.48,.62,-.12],[2,.81,.82,.85,.07],[3,.7,.95,1.05,-.08],[3,.57,.46,1.82,-.1],[4,.69,.52,.84,.08],[5,.79,.92,1,-.09],[6,.7,.64,.75,.09],[7,.55,.44,.54,-.06]]){
 const [d,s,,,,,turn]=ring[i]
 addSlab([d+1.3+Math.cos(i*.492)*.12,s-.17,w,.50,h,y,turn+.1*Math.sin(i),true,tilt])
}
export const center=track(2.48,-4.02),along=track(2.49,-4.02).projectOnPlane(center).normalize()
export const courtSeat={}
items.push(<mesh key="court" geometry={courtFloor(center,along,pos,R,courtSeat)} material={stoneMat}/>)
// Project the shrine's double-wave carving directly onto the uneven face.
const emblem=engravedDisc(),points=emblem.attributes.position
const front=center.clone().cross(along).normalize()
const ray=new T.Raycaster()
for(let i=0;i<points.count;i++){
 const origin=pos(center,.668+points.getY(i)*2.45).addScaledVector(along,points.getX(i)*2.45).addScaledVector(front,.65)
 ray.set(origin,front.clone().negate())
 const hit=ray.intersectObject(rocks[19],false)[0]
 if(!hit)throw Error('Standing stone face outside carving')
 const p=hit.point.addScaledVector(front,.008+points.getZ(i)*1.5)
 points.setXYZ(i,p.x,p.y,p.z)
}
emblem.computeVertexNormals()
items.push(<mesh key="engraving" geometry={emblem} material={stoneMat}/>)
function put(n,children,scale=1,yaw=0,lift=0){items.push(<group key={items.length} position={pos(n,lift)} quaternion={new T.Quaternion().setFromUnitVectors(up,n)}><group scale={scale} rotation-y={yaw}>{children}</group></group>)}
const rock=new T.IcosahedronGeometry(1,0)
function stone(n,sz,col,lift=0,yaw=0){put(n,<mesh geometry={rock} scale={sz}><meshBasicMaterial color={col}/></mesh>,1,yaw,lift)}
const lanterns=[[1.88,-1.15],[3.06,-1.15]]
for(const [d,s] of lanterns){
 const n=track(d,s)
 items.push(<Basis key={'window'+d} n={n} fwd={track(d,s+.1)}><group scale={1.22}><KeeperLantern/></group></Basis>)
}
// Recessed pool, tracing the turf around the inner foot of the lookout.
function shore(a,r){
 const radius=r*(1+.075*Math.sin(a*3)+.05*Math.cos(a*5))
 return track(3.16+1.30*radius*Math.cos(a),2.12+.99*radius*Math.sin(a)-.115*radius*Math.cos(a))
}
const water=new T.BufferGeometry(),vertices=[],tints=[],faces=[]
const pond=track(3.16,2.12), level=pos(pond).length()-.055
const surface=n=>level/n.dot(pond)
export function carvePond(g){
 const a=g.attributes.position,n=new T.Vector3()
 for(let i=0;i<a.count;i++){
  n.fromBufferAttribute(a,i)
  const h=n.length()
  n.normalize()
  if(n.dot(pond)<.974)continue
  const [d,s]=coords(n),x=(d-3.16)/1.30,y=(s-2.12+.115*x)/.99
  const angle=Math.atan2(y,x),r=Math.hypot(x,y)/(1+.075*Math.sin(angle*3)+.05*Math.cos(angle*5))
  if(r>1.36)continue
  const depth=T.MathUtils.smoothstep(r,1,1.36)
  n.multiplyScalar(T.MathUtils.lerp(surface(n)-.12,h,depth))
  a.setXYZ(i,n.x,n.y,n.z)
 }
 g.computeVertexNormals()
}
const bands=[[0,'#479aa8'],[.55,'#62bcb9'],[.86,'#8ad6c7'],[.96,'#b8ded0'],[.97,'#837f66'],[1.03,'#ab9873'],[1.075,'#7e9c51'],[1.21,'#99bb58'],[1.35,'#a4c55e']]
for(const [k,[r,col]] of bands.entries()){
 for(let i=0;i<=60;i++){
  const n=shore(i*Math.PI/30,r)
  const h=T.MathUtils.lerp(surface(n),pos(n,.007).length(),T.MathUtils.smoothstep(r,.97,1.19))
  vertices.push(...n.multiplyScalar(h).toArray())
  tints.push(...new T.Color(col).toArray())
  const index=61*k+i
  if(k&&i)faces.push(index-62,index-1,index,index-62,index,index-61)
 }
}
water.setIndex(faces)
water.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
water.setAttribute('color',new T.Float32BufferAttribute(tints,3))
items.push(<mesh key="pool" geometry={water} material={pondMat}/>)
for(const [a,r] of [[3.8,.62],[4.45,.48],[5.01,.70],[2.7,.44]]){
 const n=shore(a,r)
 put(n,<mesh rotation-x={-Math.PI/2} scale={[.105,.013,1]}><circleGeometry args={[1,12]}/><meshBasicMaterial color="#dcf4de" side={T.DoubleSide}/></mesh>,1,.49,surface(n)-pos(n).length()+.006)
}
function summit(n){
 const ray=new T.Raycaster(pos(n,4),n.clone().negate())
 return ray.intersectObjects(rocks,false)[0]?.point.length() ?? pos(n).length()
}
const seatN=lookoutSeatN
export const lookoutSeat={n:seatN,bench:seatN,top:summit(seatN)-pos(seatN).length(),approach:track(3.18,.35),
 fwd:track(7.4,.28).projectOnPlane(seatN).normalize(),label:'the lookout slab'}
export const lookoutBlocks=[[2.56,2.16,.77],[3.26,2.09,.93],[3.90,1.99,.65],[3.42,.89,.37],[2.48,-4.02,.27],
 ...lanterns.map(([d,s])=>[d,s,.099]),
 ].map(([d,s,r])=>({n:track(d,s),r:r/R,what:'lookout'}))
// Cover the entire rotated footprint, including narrow ends and the hidden stone.
// Leave the unsupported overhead lintel open underneath.
for(const [d,s,w,l,,base,turn,free] of [...layout,...returnWall]){
 if(free && base>.45)continue
 const n=track(d,s)
 const axis=track(d+.02,s).projectOnPlane(n).normalize()
 const fwd=axis.clone().multiplyScalar(Math.cos(turn)).addScaledVector(axis.clone().cross(n),Math.sin(turn))
 lookoutBlocks.push({n,fwd,hd:w,hw:l,what:'slab'})
}
// Trace the rock lip and let the water fall free between levels.
const stream=[]
for(let i=0;i<=40;i++){
 const t=i/40,n=track(4.11+.12*Math.sin(t*Math.PI)-.31*t,2.85-1.1*t)
 const h=Math.max(surface(n),summit(n) > pos(n).length()+.01 ? summit(n)+.012 : surface(n))
 stream.push(n.multiplyScalar(i===40?surface(n):h))
}
for(let i=39;i>=0;i--)if(stream[i].length()<stream[i+1].length())stream[i].setLength(stream[i+1].length()+.001)
const flow=new T.CatmullRomCurve3(stream)
// The source disappears into a narrow seam under the upper course.
addSlab([3.78,3.05,.55,.46,.37,.27,.2])
addSlab([4.56,2.96,.43,.39,.29,.25,-.28])

for(let i=0;i<10;i++){
 const a=i*Math.PI/5
 const n=track(3.80+.066*Math.cos(a),1.75+.032*Math.sin(a))
 stone(n,[.033,.012,.023],'#d6f6ec',surface(n)-pos(n).length()+.008,a)
}
const ribbon=new T.BufferGeometry(),strip=[],wide=[],tri=[]
for(let i=0;i<=100;i++){
 const p=flow.getPointAt(i/100), axis=forward.clone().projectOnPlane(p.clone().normalize()).normalize()
 const width=.037+.006*Math.sin(i*.22)+.019*Math.pow(i/100,8)
 for(const sign of [-1,1]){
   strip.push(...p.clone().addScaledVector(axis,width*sign).toArray())
   wide.push(...p.clone().addScaledVector(axis,width*sign*1.92).toArray())
 }
 const j=i*2
 if(i)tri.push(j-2,j-1,j,j-1,j+1,j)
}
ribbon.setAttribute('position',new T.Float32BufferAttribute(strip,3));ribbon.setIndex(tri)
let lastFlow=-1
const amber=new T.Color(1.28,.91,.69)
const peach=new T.Color('#ffba91')
const baseWater=water.attributes.color.array.slice()
const tint=new T.Color()
function Spring(){
 const drops=React.useRef(),phase=React.useRef(0)
 useFrame((_,dt)=>{
   const volume=springFlow(daylight.wet||0,daylight.rain||0)
   if(Math.abs(volume-lastFlow)>.001){
     const attr=ribbon.attributes.position
     for(let i=0;i<strip.length;i++)attr.array[i]=strip[i]+(wide[i]-strip[i])*volume
     attr.needsUpdate=true;lastFlow=volume
   }
   phase.current=springPhase(phase.current,dt,volume)
   drops.current.children.forEach((o,i)=>flow.getPointAt((phase.current+i/7)%1,o.position))
   const glow=goldenHour(rot.a,daylight.rain||0)
   stoneMat.color.lerpColors(dayTint,amber,glow)
   const c=water.attributes.color
   if(glow>0 || water.userData.warm){
     for(let i=0;i<244;i++){
       const mix=.45+.24*Math.sin((i%61)*Math.PI/30)*(i/244)
       tint.fromArray(baseWater,3*i).lerp(peach,glow*mix)
       c.setXYZ(i,tint.r,tint.g,tint.b)
     }
     c.needsUpdate=true;water.userData.warm=glow>0
   }
   pathMat.color.lerpColors(dayTint,nightTint,daylight.night)
   pondMat.color.copy(pathMat.color)
 })

 return <><mesh geometry={ribbon}><meshBasicMaterial color="#94d7dc" side={T.DoubleSide} transparent opacity={.84}/></mesh>
 <group ref={drops}>{Array.from({length:7},(_,i)=><mesh key={i} geometry={rock} scale={.012}><meshBasicMaterial color="#d9f7ef"/></mesh>)}</group></>
}
returnWall.forEach((a,i)=>{a[2]*=i===1?.48:.88;a[4]*=i===1?.66:.92;addSlab(a)})
const rand=mulberry32(307884500)
const grassy=[],bloom=[],bracken=[]
const {treads,plinths,ink,carve,lanterns:stairLights,abutments,stairBlocks}=descentGeometry()
items.push(<mesh key="lantern-bases" geometry={plinths} material={stoneMat}/>)
abutments.forEach(addSlab)
rocks.push(new T.Mesh(treads,stoneMat))
for(const {n,lift} of stairLights)put(n,<KeeperLantern/>,.93,0,lift)
items.push(<mesh key="stone-lips" geometry={ink}><meshBasicMaterial color="#4a3b31"/></mesh>)
lookoutBlocks.push(...stairBlocks)
for(let i=0;i<26;i++){
 const d=.06+carve()*1.35,s=bend(d)+(carve()>.5?1:-1)*(.50+carve()*.22)
 if(Math.abs(d-.58)<.22)continue
 const n=track(d,s)
 bracken.push({...place(n,summit(n)-pos(n).length()-.012,carve()*6),s:.68+carve()*.48})
}
for(let i=0;i<54;i++){
 const d=3.85+rand()*3.7,s=bend(d)+(rand()>.5?1:-1)*(.31+rand()*.98)
 if(s>0&&d<4.59||s<-.65&&d<4.87)continue
 const w=(.035+rand()*.106)*Math.min(1,(8.25-d)/2.8)
 addSlab([d,s,w,w*.77,w*.69,-w*.24,rand()*3])
}
for(let i=0;i<105;i++){
 const d=3.1+rand()*4.65,sign=rand()>.5?1:-1
 const s=bend(d)+sign*(.32+rand()*(d<4.6?.43:1.39))
 if(s>.45&&d<4.65||s<-.94&&d<4.9)continue
 const flowers=rand()<.31
 for(let j=0;j<6;j++){
 const x=d+.38*(rand()-.5),y=s+.29*(rand()-.5)
 if(Math.abs(y-bend(x))<.226)continue
 const n=track(x,y)
 grassy.push({...place(n,-.006,rand()*6),s:.65+rand()*.86})
 if(flowers&&j<4)bloom.push({...place(n,0,rand()*6),s:.8+rand()*.59,c:new T.Color(rand()<.5?'#fff9d9':'#ffce55')})
 }
}
const edgePlants=new T.Group()
const grassPasses=[]
let distantGrass=false
// Keep all three blades and the ink pass. Change only their tessellation,
// with separate thresholds so small zoom corrections don't toggle the meshes.
function setGrassDetail(far){
 if(far===distantGrass)return
 const light=far?plantGeo('vegGrass',2,{far:3}).body:null
 for(const {mesh,full} of grassPasses)mesh.geometry=light||full
 distantGrass=far
}
for(const [id,list] of [['vegGrass',grassy],['vegFlower',bloom],['vegFern',bracken]]){
 const g=plantGeo(id,0),fl=id==='vegFlower'
 const obj=new T.Object3D()
 for(const geo of [g.body,g.outline].filter(Boolean)){
 const m=new T.InstancedMesh(geo,geo===g.body?plantMaterial(1,fl,fl?'flower':'grass'):plantOutline(1,fl?'flower':'grass'),list.length)
 list.forEach((item,i)=>{
 obj.position.copy(item.pos);obj.quaternion.copy(item.q);obj.scale.setScalar(item.s);obj.updateMatrix();m.setMatrixAt(i,obj.matrix)
 if(geo===g.body)m.setColorAt(i,item.c||new T.Color(1,1,1))
 })
 m.computeBoundingSphere();m.boundingSphere.radius+=.35;edgePlants.add(m)
 if(id==='vegGrass')grassPasses.push({mesh:m,full:geo})
 }
}
lookoutBlocks.push(...ruinBlocks)
const ruins=lookoutRuins(summit,engravedDisc())
const originN=track(2.7,-.36)
items.push(<mesh key="ruin-stone" geometry={ruins.body} material={stoneMat}/>)
ruins.ink.forEach(({geometry,position},i)=>items.push(<mesh key={'ruin-ink'+i} geometry={geometry} position={position} material={rim}/>))
const slabs=mergeGeometries(rocks.map(m=>m.geometry.applyMatrix4(m.matrixWorld)))
rocks.length=0

// Camphors thin out toward the meadow. Keep the entrance, court floor and the seat's view clear.
const grove=[],ferns=[]
{
 const random=mulberry32(736)
 for(const [d,s,size] of [[-.55,-1.12,1.32],[-.2,-2.42,1.48],[.08,-3.5,1.16],[.43,-4.92,1.3],[1.32,-6.1,1.51],[2.56,-6.72,1.16],[3.92,-6.31,1.4],[4.85,-5.38,1.34],[5.36,-4.28,1.17],[5.45,-3.12,.93],[.46,-.65,1.16],[1.32,-.71,.84],[-.35,1.17,1.38],[.55,.85,1.09],[1.39,1.12,1.16],[1.93,.74,.86],[.18,3.29,1.36],[1.46,4.15,1.26],[2.76,4.58,1.18],[3.86,4.24,.91],[4.90,3.13,.78]]){
   const n=track(d,s)
   if(n.angleTo(MEADOW_C)<FIELD_R+.035)continue
   grove.push({...place(n,-.025,random()*6),s:size})
   lookoutBlocks.push({n,r:.16*size/R,what:'camphor'})
   for(let i=0;i<4;i++){
     const spot=around(n,(.20+random()*.18)/R,random()*Math.PI*2)
     const [x,y]=coords(spot)
     if(Math.abs(y-bend(x))>.35)ferns.push({...place(spot,-.01,random()*6),s:.86+random()*.61})
   }
 }
}
function Grove(){
 const g=plantGeo('vegFern',0)
 const mat=React.useMemo(()=>plantMaterial(1,false,'grass'),[])
 const ink=React.useMemo(()=>plantOutline(1,'grass'),[])
 return <><TreeSet id="treeCamphor" items={grove}/><Instanced items={ferns} geo={g.body} mat={mat} hull={{geo:g.outline,mat:ink}} minCluster={1}/></>
}

export const visit={n:track(1.98,-3.55),at:center,act:'look',stage:'observing'}
// The approach is on dry ground. Only the seated pose slides back onto the stone.
export const guestSeat=track(4.46,1.30)
const guest={n:track(4.46,1.035),at:track(5.85,-.86),act:'sit',stage:'lookout',bench:guestSeat,snap:true}
const remembrance={...visit,act:'remember',stage:'remembrance',snap:true}
const reflection={n:courtSeat.n,at:center,act:'sit',bench:courtSeat.n,stage:'reflection',snap:true}
export function courtStop(key,period,day,normal,st){
 if(key==='grandpa'){
   if(st.courtDay!==day){st.courtDay=day;st.courtTime=0}
   const stage=ishiCourtStage(day,period,daylight.rain||0,st.courtTime)
   if(stage)return stage==='reflection'?reflection:remembrance
 }
 if(key===lookoutVisitor(day,period,daylight.rain||0))return guest
 return key==='scholar' && courtReading(day,period) ? visit : normal
}
export const mayRest=()=>pipRest(G.s.day,daylight.rain||0)
export const companion={n:track(3.82,.51),at:track(6.8,.38)}
export const pulse={at:-100}
export function touchStone(player){
 if(wind.time.value-pulse.at<3)return
 player.fwd.copy(center).projectOnPlane(player.n).normalize()
 player.face.copy(player.fwd)
 player.target=null
 pulse.at=wind.time.value
 startAct("resonate",{dur:1.12,sound:false})
 window.__tpAudio?.fx?.('keeper_resonance',{source:center,range:3.5})
}
export default function KeeperLookout(){
 const root=React.useRef(),eye=React.useMemo(()=>new T.Vector3(),[])
 useFrame(({camera})=>{
   root.current.worldToLocal(eye.copy(camera.position))
   setGrassDetail(!TOUCH && VIEW.mode==='orbit' && eye.lengthSq()>(distantGrass?44*44:48*48))
   // Avoid rendering the opposite hemisphere or the distant side of the globe.
   root.current.visible=eye.normalize().dot(originN)>.07
 })
 return <group ref={root}><mesh geometry={slabs} material={stoneMat}/><mesh geometry={slabs} material={rim}/><Grove/><primitive object={edgePlants}/><Spring/>
 <CourtLife center={center} forward={front} pulse={pulse}/>
 <SpringLife pond={pond} forward={track(3.16,2.22)} lift={level-pos(pond).length()} bank={track(2.58,1.32)} impact={stream.at(-1)} />
 <mesh geometry={geo} material={pathMat}/>{items}</group>}
