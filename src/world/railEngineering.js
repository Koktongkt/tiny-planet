// Spatial batches for hardware, rounded masonry
// and gravel. No changes to the world RNG.
import {behindGlobe} from './planetOcclusion.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { R, height } from '../world.js'
import { RAMP } from '../props/kit.js'
import { openStations } from './railStations.js'
import { halts } from './railReview.js'
import { halfGauge, crossingOffset, bridgeEdge, railTerrain, vergeHeight, railPoint, railHeight, railTangent, railBehind, railSpan, RAIL_LEN, lonAtArc, TRESTLE, onTrestle } from './railway.js'

// One precomputed tile for nine bays. The irregular outer edge reveals
// the underlying terrain without a transparent second layer.
function ballastMaterial(){
  const map=new T.TextureLoader().load(new URL('../assets/ballast.webp',import.meta.url).href)
  map.colorSpace=T.SRGBColorSpace
  map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  return new T.MeshToonMaterial({map,gradientMap:RAMP,alphaTest:.48})
}

export function buildDetails(){
  // Pack transforms straight into sector staging buffers. Avoid retaining a
  // matrix, colour object and pair of array entries for each piece of ballast.
  const sectors=()=>Array.from({length:24},()=>({count:0,data:null}))
  const group=new T.Group(), boxes=sectors(), gravel=sectors(), masonry=sectors()
  const transform=new T.Matrix4(),pitchRotation=new T.Matrix4(),dimensions=new T.Vector3()
  const scratch=new T.Vector3(),tint=new T.Color()
  const mat=new T.MeshToonMaterial({gradientMap:RAMP})
  let seed=7649
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const crossings=[1.35558,1.83759,...halts.filter(h=>h.side<0).map(h=>railBehind(h.lon,-h.access))]
  function place(lon,x,y,w,h,d,color,tilt=0,batch=boxes){
    const n=railPoint(lon,x), f=new T.Vector3().copy(railTangent(lon))
    transform.makeBasis(scratch.crossVectors(n,f),n,f)
    if(tilt)transform.multiply(pitchRotation.makeRotationX(tilt))
    transform.scale(dimensions.set(w,h,d)).setPosition(n.multiplyScalar(R+railHeight(lon)+y))
    const sector=batch[Math.floor(Math.atan2(n.x,n.z)*12/Math.PI+24)%24]
    const offset=19*sector.count++
    if(!sector.data)sector.data=new Float32Array(19*64)
    if(offset===sector.data.length){
      const next=new Float32Array(offset*2)
      next.set(sector.data)
      sector.data=next
    }
    transform.toArray(sector.data,offset)
    tint.set(color).toArray(sector.data,offset+16)
  }
  // Rail webs and lower flanges meet the existing steel running surface.
  const count=Math.floor(RAIL_LEN/.13), pitch=RAIL_LEN/count
  const hues=['#afa391','#c0b39f','#ada595','#c9bda8','#b8ac98']
  // Cool granite from the harbour, with darker courses at the waterline.
  const granite=['#bfc7ce','#d0d1cc','#bbc2c8','#b4bec4']
  const block=(l,x,y,w,h,d,tone)=>place(l,x,y,w,h,d,tone,0,masonry)
  for(let i=0;i<count;i++){
    const l=lonAtArc(i*pitch), bridge=onTrestle(l)
    const crossing=crossings.some(c=>Math.abs(railSpan(c,l))<.19)
    for(const s of [-1,1]){
      for(let j=0;j<2;j++){
        const a=lonAtArc((i+j*.5)*pitch)
        place(a,s*halfGauge,.042,.014,.014,pitch*.55,'#674d42')
        place(a,s*halfGauge,.049,.021,.005,pitch*.55,'#b5afa3')
      }
      if(crossing)continue
      place(l,s*halfGauge,.036,.052,.006,.036,'#55483f')
      for(const x of [halfGauge-.018,halfGauge+.018])place(l,s*x,.04,.009,.01,.013,'#ac8b62')
      if(bridge)continue
      // Hold back high fill without lining the low, grassy shoulders.
      const fill=railHeight(l)-height(railPoint(l,s*.185))
      if(fill>.073){
        for(let j=0;j<Math.ceil(fill/.052);j++)
          block(l,s*.186,-.051-j*.052,.053,.05,pitch-.002,granite[(i+j)%4])
        block(l,s*.186,-.016,.059,.023,pitch-.002,'#d0d2d1')
      }
      // Use the same sloping shoulder as the draft roadbed.
      for(let j=0;j<7;j++){
        const a=lonAtArc((i+random())*pitch), x=.116+random()*.089
        const t=Math.max(0,(x-.125)/.105)
        const dh=vergeHeight(a,s*.23)-railHeight(a)
        const r=.006+.007*random()
        place(a,s*x,.018+t*(dh-.034),r,r*.58,r*1.19,hues[Math.floor(random()*5)],random()*.32,gravel)
      }
    }
  }
  // Bond the abutments into the banks with stepped wing walls.
  if(TRESTLE)for(const s of [-1,1]){
    const end=s<0?TRESTLE.lon0:TRESTLE.lon1
    // Stagger the joints and taper the top course into the bank.
    for(const side of [-1,1]){
      for(let row=0;row<4;row++){
        const count=row%2?5:4
        for(let j=0;j<count;j++){
          const half=count===5 && (j===0||j===4)
          const u=(j-(count-1)/2)*.144+(half?(j===0?.036:-.036):0)
          const l=railBehind(end,-s*u)
          const x=side*(.252-.105*u+row*.004)
          const y=-.056-row*.067
          if(railHeight(l)+y+.04<height(railPoint(l,x))-.02)continue
          block(l,x,y,.094,.065,half?.072:.144,row>1?'#a6b2bc':granite[(j+row+1)%4])
        }
      }
      for(let j=-2;j<=2;j++){
        const u=j*.116
        block(railBehind(end,-s*u),side*(.252-.105*u),-.006,.106,.035,.115,'#d0d2d1')
      }
    }
  }
  // A recessed boardwalk leaves a flangeway either side of each rail.
  for(const [index,c] of crossings.entries()){
    for(let i=-3;i<=3;i++){
      const l=railBehind(c,i*.051)
      const tone=i%2?'#c68b53':'#dda76a'
      place(l,0,.037,2*halfGauge-.046,.019,.048,tone)
      for(const s of [-1,1]){
        place(l,s*(.137+halfGauge/2),.03,.224-halfGauge,.032,.048,tone)
        place(l,s*.224,.047,.012,.004,.012,'#714832')
      }
    }
    for(const s of [-1,1]){
      // The two rural crossings already have a platform at the outer edge.
      if(index>=2 && s<0)continue
      const l=railBehind(c,s*.236), x=s*crossingOffset
      const base=height(railPoint(l,x))-railHeight(l)
      place(l,x,base+.149,.029,.316,.029,'#795034')
      place(l,x,base+.037,.048,.083,.048,'#867769')
      for(const t of [-1,1]){
        const off=x+.009*t
        place(l,off,base+.288,.017,.033,.208,'#ffedc5',t*.69)
        for(const u of [-1,1]){
          place(railBehind(l,-u*.061),off,base+.288-t*u*.05,.019,.034,.045,'#c64d36',t*.69)
        }
      }
    }
  }
  if(railTerrain){
    // Masonry half-round drain mouths on the high village approach. The
    // visible recess sits in front of the backfill, below sleeper height.
    const drain=5.56
    for(const s of [-1,1]){
      const x=s*.222
      place(drain,x,-.087,.013,.079,.125,'#443c37')
      place(drain,x,-.052,.013,.049,.10,'#443c37')
      for(let i=-4;i<=4;i++){
        const a=i*Math.PI/9
        const l=railBehind(drain,-.077*Math.sin(a))
        place(l,s*.242,-.095+.077*Math.cos(a),.063,.038,.029,
          i===0?'#e0d8bc':granite[(i+4)%4],a,masonry)
      }
      block(drain,s*.246,-.119,.093,.024,.19,'#969d97')
      for(const j of [-1,1]){
        block(railBehind(drain,j*.079),s*.244,-.103,.068,.029,.04,'#aeb7b1')
        for(let k=0;k<2;k++)
          block(railBehind(drain,j*(.133+.029*k)),s*(.247+.02*k),-.048-k*.054,.064,.051,.075,granite[k])
      }
    }
    // Timber end caps and brass straps follow the actual bent spacing.
    if(TRESTLE){
      const {lon0,lon1}=TRESTLE
      const spans=Math.max(2,Math.round(railSpan(lon0,lon1)/.34))
      for(let j=0;j<=spans;j++)for(const s of [-1,1]){
        const l=lon0+(lon1-lon0)*j/spans
        const end=j===0||j===spans
        block(l,s*bridgeEdge,.176,end?.075:.061,.024,end?.075:.061,'#d29e59')
        place(l,s*bridgeEdge,.071,.052,.045,.052,'#835439')
        place(l,s*(bridgeEdge+.024),.137,.009,.014,.014,'#5e4436')
        place(l,s*(bridgeEdge+.032),-.042,.008,.046,.046,'#58473c')
        place(l,s*(bridgeEdge+.039),-.042,.008,.017,.017,'#e3be72')
      }
      for(const [l,dir] of [[lon0,-1],[lon1,1]])for(const s of [-1,1]){
        for(let j=0;j<13;j++){
          const a=railBehind(l,dir*(.09+.32*random()))
          const x=s*(.27+random()*.11),r=.041+random()*.049
          const base=height(railPoint(a,x))-railHeight(a)
          if(base>-.09||base<-.42)continue
          place(a,x,base,r,r*.84,r*1.3,granite[j%4],.24*random(),gravel)
        }
      }
    }
    // Connect the timber flangeways to the local walking grade. The rural
    // platforms already bridge one side, so only extend the inland approach.
    for(const [index,c] of crossings.entries())for(const s of [-1,1]){
      if(index>=2 && s<0)continue
      const n=index<2?3:5
      const goal=height(railPoint(c,s*(.249+.061*n)))-railHeight(c)+.008
      for(let j=0;j<n;j++){
        const x=s*(.279+j*.061)
        const y=.046+(goal-.046)*(j+.5)/n
        place(c,x,y-.027,.059,.054,.34,j%2?'#c08c5d':'#d3a36d')
        for(const k of [-1,1])place(railBehind(c,k*.137),x,y,.011,.004,.011,'#77533f')
      }
    }
  }
  const pebble=new T.IcosahedronGeometry(1,0)
  // Smooth normals without subdividing each pebble.
  pebble.setAttribute('normal',pebble.attributes.position.clone())
  // Bound each sector separately. A single ring always intersects the
  // frustum, even when the entire visible scene is on the other hemisphere.
  const geometry=[new T.BoxGeometry(),pebble,new RoundedBoxGeometry(1,1,1,1,.13)]
  const batches=[]
  for(const [k,batch] of [boxes,gravel,masonry].entries()){
    for(const sector of batch){
      if(!sector.count)continue
      const mesh=new T.InstancedMesh(geometry[k],mat,sector.count)
      for(let i=0;i<sector.count;i++){
        mesh.setMatrixAt(i,transform.fromArray(sector.data,19*i))
        mesh.setColorAt(i,tint.fromArray(sector.data,19*i+16))
      }
      sector.data=null
      mesh.computeBoundingSphere()
      mesh.receiveShadow=true
      batches.push(mesh)
      group.add(mesh)
    }
  }
  const axis=new T.Vector3()
  group.userData.cullRail=camera=>{
    group.worldToLocal(axis.copy(camera.position))
    const distance=axis.length()
    axis.normalize()
    for(const mesh of batches){
      const {center,radius}=mesh.boundingSphere
      mesh.visible=!behindGlobe(center,radius+.05,axis,distance,R-1)
    }
  }
  const stops=railTerrain ? openStations() : null
  if(stops)group.add(stops)
  if(stops)group.userData.lamps=stops.children.filter(o=>o.isSprite)
  group.userData.bedMaterial=ballastMaterial()
  group.dispose=()=>{
    if(stops){group.remove(stops);stops.dispose()}
    group.userData.bedMaterial.map.dispose()
    group.userData.bedMaterial.dispose()
    for(const mesh of batches)mesh.dispose()
    for(const g of geometry)g.dispose()
    mat.dispose()
  }
  return group
}
