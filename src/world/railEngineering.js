// Isolated visual study. Shared batches for hardware, rounded masonry
// and gravel. No changes to the world RNG.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { R, height } from '../world.js'
import { RAMP } from '../props/kit.js'
import { halts } from './railReview.js'
import { railPoint, railHeight, railTangent, railBehind, railSpan, RAIL_LEN, lonAtArc, TRESTLE, onTrestle } from './railway.js'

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
  const group=new T.Group(), boxes=[], gravel=[], masonry=[]
  const mat=new T.MeshToonMaterial({gradientMap:RAMP})
  let seed=7649
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const crossings=[1.35558,1.83759,...halts.filter(h=>h.side<0).map(h=>railBehind(h.lon,-h.access))]
  function place(lon,x,y,w,h,d,color,tilt=0,batch=boxes){
    const n=railPoint(lon,x), f=new T.Vector3().copy(railTangent(lon))
    const m=new T.Matrix4().makeBasis(n.clone().cross(f),n,f)
    if(tilt)m.multiply(new T.Matrix4().makeRotationX(tilt))
    m.scale(new T.Vector3(w,h,d)).setPosition(n.multiplyScalar(R+railHeight(lon)+y))
    batch.push([m,color])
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
        place(a,s*.07,.042,.014,.014,pitch*.55,'#674d42')
        place(a,s*.07,.049,.021,.005,pitch*.55,'#b5afa3')
      }
      if(crossing)continue
      place(l,s*.07,.036,.052,.006,.036,'#55483f')
      for(const x of [.052,.088])place(l,s*x,.04,.009,.01,.013,'#ac8b62')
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
        const dh=height(railPoint(a,s*.23))-railHeight(a)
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
      place(l,0,.037,.094,.019,.048,tone)
      for(const s of [-1,1]){
        place(l,s*.172,.03,.154,.032,.048,tone)
        place(l,s*.224,.047,.012,.004,.012,'#714832')
      }
    }
    for(const s of [-1,1]){
      // The two rural crossings already have a platform at the outer edge.
      if(index>=2 && s<0)continue
      const l=railBehind(c,s*.236), x=s*.31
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
  const pebble=new T.IcosahedronGeometry(1,0)
  // Smooth normals without subdividing each pebble.
  pebble.setAttribute('normal',pebble.attributes.position.clone())
  for(const [geo,data] of [[new T.BoxGeometry(),boxes],[pebble,gravel],[new RoundedBoxGeometry(1,1,1,1,.13),masonry]]){
    const mesh=new T.InstancedMesh(geo,mat,data.length)
    data.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))})
    mesh.receiveShadow=true
    group.add(mesh)
  }
  group.userData.bedMaterial=ballastMaterial()
  group.dispose=()=>{
    group.userData.bedMaterial.map.dispose()
    group.userData.bedMaterial.dispose()
    for(const mesh of group.children){mesh.geometry.dispose();mesh.dispose()}
    mat.dispose()
  }
  return group
}
