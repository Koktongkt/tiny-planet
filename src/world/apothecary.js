import {tileG} from '../props/houses/buildHouse.js'
import { HOUSES, houseSpin, onHouse } from './village.js'
import { R, height, place } from '../world.js'
import { buildCamphor } from '../art/trees/evergreens.js'
import { BufferGeometry, Float32BufferAttribute, OctahedronGeometry, IcosahedronGeometry, Matrix4, Vector3, CatmullRomCurve3, TubeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, BoxGeometry } from 'three'
import { defineProp, mkOutline } from '../props/kit.js'

const bark='#783f28', honey='#b96c3d', copper='#c97a42', gold='#f4b952'
function tube(k,points,r,c,out=false,end=1,steps=6){
  const path=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
  const g=new TubeGeometry(path,steps,r,6,false)
  if(end!==1){
    const v=new Vector3(),p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const t=Math.floor(i/7)/steps
      v.fromBufferAttribute(p,i).lerp(path.getPointAt(t),t*(1-end))
      p.setXYZ(i,v.x,v.y,v.z)
    }
    g.computeVertexNormals()
  }
  k.add(g,[0,0,0],c,{out})
}
const orb=(k,p,s,c,out=false,glow=false)=>k.add(new SphereGeometry(1,6,3),p,c,{scale:s,out,glow})
const disc=(k,p,r,h,c,front=false,out=false)=>k.add(new CylinderGeometry(r,r,h,r<.035?6:8),p,c,{rot:[front?Math.PI/2:0,0,0],out})
const ring=(k,p,r,t,c,flat=false)=>k.add(new TorusGeometry(r,t,3,12),p,c,{rot:[flat?Math.PI/2:0,0,0],out:false})
const bar=(k,p,s,c,angle=0)=>k.add(new BoxGeometry(...s),p,c,{rot:[0,0,angle],out:false})
function windowPane(k,x,y,z,r,trim=bark){
  disc(k,[x,y,z],r+.013,.027,trim,true,true)
  k.add(new CylinderGeometry(r,r,.012,18),[x,y,z+.014],'#ffdfa3',{glow:true,rot:[Math.PI/2,0,0]})
  ring(k,[x,y,z+.023],r,.009,trim)
  for(const a of [0,Math.PI/2])bar(k,[x,y,z+.025],[2*r,.013,.015],bark,a)
}
// A shallow domed leaf. Only the big edge leaves need a reverse face for ink.
function leafCap(sides,closed){
  const points=[0,1,0,0,-.55,0],indices=[]
  for(let i=0;i<sides;i++){
    const a=i*2*Math.PI/sides,j=i+2,next=(i+1)%sides+2
    points.push(Math.sin(a),0,Math.cos(a))
    indices.push(0,j,next)
    if(closed)indices.push(1,next,j)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(points,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
const smallLeaf=leafCap(6,false),largeLeaf=leafCap(8,false),inkLeaf=leafCap(8,true)
function blade(k,x,y,z,a,length,rise,width,c,outline=false){
  const size=Math.hypot(length,rise)
  k.add(outline?inkLeaf:size>.07?largeLeaf:smallLeaf,
    [x+Math.sin(a)*length*.49,y+rise*.5,z+Math.cos(a)*length*.49],c,
    {rot:[-Math.atan2(rise,length),a,0],order:'YXZ',scale:[width*1.19,width*.52,size*.55],shade:.29,hi:.27,out:outline})
}
const greens=['#39714e','#569151','#90b959','#b6ce69','#52824a']
function rosette(k,x,y,z,s,phase=0,n=8,ink=false){
  for(let i=0;i<n;i++){
    const u=i*2.4+phase
    blade(k,x,y,z,u,s*(.96-.067*i),s*(.38+.095*i),s*.21,greens[(i+2)%5],ink&&(i===1||i===3))
  }
}
function fern(k,x,y,z,s,phase){
  for(let i=0;i<3;i++){
    const a=phase+i*1.61,sn=Math.sin(a),cs=Math.cos(a)
    const h=s*(.46+i*.16)
    blade(k,x,y,z,a,s,h,.008,greens[i])
    for(let j=1;j<=3;j++)for(const side of [-1,1]){
      const d=j*.215*s
      blade(k,x+sn*d,y+h*j*.336,z+cs*d,a+side*.94,s*(.39-j*.048),s*.135,s*.075,greens[(i+j)%5])
    }
  }
}
// Five lobes in one cupped corolla, with a warm raised centre.
function flowerCup(soft=false){
  const points=[0,0,0],indices=[]
  const radii=soft?[.49,.89,1.09,1.15,1.09,.89]:[.4,.92,1.12,.92]
  const count=radii.length*5
  for(let j=0;j<count;j++){
    const a=j*2*Math.PI/count,r=radii[j%radii.length]
    points.push(r*Math.cos(a),r*Math.sin(a),r*.23)
    indices.push(0,j+1,(j+1)%count+1)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(points,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
const daisy=flowerCup(),softDaisy=flowerCup(true),eye=new OctahedronGeometry(1)
// One shaded flower spike replaces four stacked buds on each lavender stem.
const spike=new SphereGeometry(1,6,4)
function bloom(k,x,y,z,r,soft=false){
  if(soft){
    r*=1.17
    k.add(softDaisy,[x,y,z],'#fff8e6',{scale:r,rot:[-.65+.15*Math.sin(x*34),0,x*8],out:false})
    k.add(largeLeaf,[x,y+r*.19,z+r*.26],'#ffb22f',{scale:[r*.41,r*.23,r*.41],rot:[.92,0,0],out:false})
    return
  }
  k.add(daisy,[x,y,z],'#fff7df',{scale:r,rot:[-.66,0,x*8],out:false})
  k.add(eye,[x,y+r*.18,z+r*.24],'#ffb233',{scale:r*.39,out:false})
}
function moss(k,x,y,z,w,h,d,c){
  k.add(largeLeaf,[x,y,z],c,{scale:[w,h,d],out:false,shade:.38,hi:.22})
}
function woodlandGarden(k,middle){
  // Match the same terrain projection as the cottage's Surface.
  const base=place(HOUSES[10],-.02,houseSpin(10))
  const floor=(x,z)=>{
    const n=onHouse(10,x,z)
    return (R+height(n))/n.dot(base.n)-base.pos.length()
  }
  // Two uneven banks. Keep the middle of the path and the bench stop open.
  for(const [x,z,s] of [[-.81,.18,.18],[-.76,.4,.17],[-.65,.52,.11],[-.54,.575,.081],
    [-.187,.51,.085],[-.17,.63,.058],[.306,.593,.069],[.443,.545,.108],
    [.565,.485,.132],[.756,.384,.13],[.838,.22,.138],[.77,.012,.123]]){
    const y=floor(x,z)
    moss(k,x,y-.013,z,s*1.16,s*.36,s*.84,'#648f3d')
    rosette(k,x,y+.011,z,s,13*x,middle?4:7,!middle&&z>.3)
    if(middle)continue
    rosette(k,x-s*.52,y,z+s*.54,s*.63,9*z,5)
    if(s>.12&&z>.15)fern(k,x+.025,y,z-.04,s*1.16,x*7)
    if(s<.14 && x!==.443 && x!==.756 && x!==-.17)for(const j of [-1,0,1]){
      bloom(k,x+j*.03,y+s*(.82-.17*j*j),z+s*.63,.018+.004*j,true)
    }
  }
  for(const [x,z,w] of [[.51,.402,.089],[.66,.31,.078],[-.698,.382,.082],[-.152,.518,.042],[.266,.55,.047]]){
    const y=floor(x,z)
    k.add(new IcosahedronGeometry(1,0),[x,y+.02,z],'#9e8a70',{out:false,scale:[w,w*.79,w]})
    moss(k,x,y+w*.69,z,w*.8,.019,w*.81,'#94b24b')
  }
  for(const [x,z,s] of [[-.88,.57,.139],[-.71,.644,.094],[.65,.673,.098],[.765,.56,.149]]){
    const y=floor(x,z)
    moss(k,x,y-.01,z,s*1.19,s*.29,s,'#789740')
    if(!middle)rosette(k,x,y+.009,z,s,7*z,7,true)
  }
  // Isolated clumps on the aged step corners and the window sill.
  for(const [x,y,z] of [[-.1,.054,.565],[.198,.093,.478],[-.052,.132,.382],[.514,.218,.353]]){
    moss(k,x,y,z,.039,.013,.031,'#8ca848')
    rosette(k,x,y,z,.034,1,4)
  }
}

function sprouts(k,x,y,z,size){
  for(let j=-2;j<=2;j++)
    k.add(new SphereGeometry(1,5,2),[x+j*size*.18,y+size*(.57-.06*j*j),z+.01*(j%2)],j%2?'leaf':'leafLight',
      {scale:[.014,size*.48,.013],rot:[0,0,-j*.49],out:false})
}
// The courses follow a shallow wave. The ends drop toward the two lean-tos.
function ridge(x){
  return .86+.031*Math.cos(6*x)-.163*x*x
}
// The continuous backing covers the undersides of the upper courses.
const shingle=tileG(true)
const upperShingle=shingle.clone()
const visible=[]
for(let i=0;i<shingle.attributes.normal.count;i+=3){
  if(shingle.attributes.normal.getY(i)>-.99)visible.push(i,i+1,i+2)
}
upperShingle.setIndex(visible)
function roof(k){
  const shakes=['#b46143','#c37350','#cd7953','#ba6746','#d68660']
  for(const side of [-1,1]){
    for(let i=0;i<16;i++){
      const x=(i-7.5)*.106
      const slope=-.228*Math.sin(6*x)-.388*x
      k.add(new BoxGeometry(.115,.031,.542),[x,ridge(x)-.116,side*.251],bark,{rot:[side*.386,0,slope],order:'ZXY',out:false})
      for(let j=0;j<4;j++){
        const u=.072+j*.131+.008*Math.cos(5*i+j)
        k.add(j===3?shingle:upperShingle,[x,ridge(x)-u*.412+.023+j*.004,side*u],shakes[(i*7+j*3)%5],
          {scale:[.105,.029,.197],rot:[side*.475,side<0?Math.PI:0,slope],order:'ZXY',hi:.28,shade:.29,out:j===3 && side===1})
      }
    }
    const eave=Array.from({length:13},(_,i)=>{
      const x=(i-6)*.136
      return [x,ridge(x)-.221,side*.386]
    })
    tube(k,eave,.036,bark,side===1,1,11)
    for(let j=-3;j<=3;j++){
      const x=j*.225
      disc(k,[x,ridge(x)-.248,side*.455],.029,.083,honey,true)
    }
  }
  for(let i=-5;i<=5;i++)bar(k,[i*.15,ridge(i*.15)+.02,0],[.159,.048,.104],bark,-.32*Math.sin(i*.82))
  // Projecting attic and little flue above the drying rack.
  const x=-.12
  bar(k,[x,.802,.197],[.292,.175,.266],'#ffe3ad')
  k.arch(.28,.066,.025,[x,.746,.33],'#ffe3ad',{bevel:0,out:false})
  for(const s of [-1,1]){
    k.add(new BoxGeometry(.221,.04,.369),[x+s*.089,.916,.184],bark,{rot:[0,0,-s*.56]})
    for(let j=0;j<3;j++)bar(k,[x+s*.089,.937,.074+j*.122],[.22,.026,.118],j===1?'#c47a47':honey,-s*.56)
  }
  windowPane(k,x,.825,.354,.061)
  for(let i=0;i<4;i++)bar(k,[-.424,.739+i*.04,-.173],[.115,.039,.108],i%2?'#88604b':'#ad8061')
  bar(k,[-.424,.897,-.173],[.148,.043,.136],bark)
  for(const [x,z] of [[-.68,.26],[-.32,.31],[.22,.22],[.54,.055],[.594,-.22],[-.354,-.11]]){
    for(let i=-2;i<=2;i++){
      const u=x+i*.053,v=z+.033*Math.cos(i*3)
      const y=ridge(u)-Math.abs(v)*.459+.028
      moss(k,u,y,v,.083,.039+.012*Math.cos(i),.08,i%2?'#72933f':'#9db74b')
      if(i===-1 || i===2)rosette(k,u,y+.018,v,.067+i*.009,x*5,5)
    }
  }
  for(const [x,z] of [[-.57,.23],[-.51,.25],[.248,.19],[.308,.17]]){
    const y=ridge(x)-z*.45+.062
    disc(k,[x,y,z],.009,.07,'cream')
    orb(k,[x,y+.036,z],[.035,.022,.031],'#e5a156')
  }
}
function camphor(k){
  // Use the same branching, crown pads and foliage palette as the grove.
  const m=new Matrix4().makeScale(.858,.91,.858).setPosition(.465,.114,-.04)
  k.within(m,()=>buildCamphor(k,{tier:1}))
  tube(k,[[.47,.978,-.042],[.54,.797,.091],[.515,.656,.284],[.56,.335,.33],[.47,.189,.367],[.377,.092,.433],[.333,-.04,.56]],.082,'bark',true,.39,14)
  tube(k,[[.53,.415,.306],[.562,.198,.32],[.688,.1,.354],[.78,-.051,.426]],.071,'#99603d',true,.33)
  tube(k,[[.542,.519,.266],[.43,.493,.314],[.327,.446,.322],[.292,.34,.328]],.045,'bark',true,.26)
  tube(k,[[.534,.369,.321],[.625,.466,.318],[.745,.487,.224]],.038,'bark',false,.26)
  tube(k,[[.482,.925,-.02],[.365,1.028,.016],[.143,1.103,.037],[.059,1.184,-.03]],.07,'bark',true,.32)
  tube(k,[[.766,-.065,.39],[.704,.182,.391],[.617,.44,.379],[.616,.724,.344],[.593,.913,.283],[.484,1.083,.162],[.518,1.28,.033]],.135,'bark',true,.46,14)
  tube(k,[[.612,.819,.314],[.687,.978,.266],[.778,1.063,.184],[.817,1.228,.025]],.062,'bark',true,.42,9)
  tube(k,[[.635,.411,.416],[.63,.19,.48],[.552,.084,.528],[.467,-.036,.6]],.073,'bark',true,.25,9)
  tube(k,[[.666,.342,.433],[.751,.152,.444],[.848,.083,.468],[.981,-.03,.401]],.065,'bark',true,.25,9)
  // Secondary roots wind outward and split into the moss.
  tube(k,[[.473,.99,-.005],[.476,.79,.171],[.453,.634,.262],[.543,.438,.323],[.568,.284,.364],[.395,.177,.421],[.314,.048,.509]],.032,'#87502e',false,.27,14)
  tube(k,[[.531,.381,.332],[.614,.191,.341],[.768,.088,.333],[.826,-.046,.202]],.049,'bark',false,.39)
  tube(k,[[.533,.374,.316],[.466,.265,.355],[.321,.212,.36],[.26,.081,.36]],.036,'#97552c',false,.32)
  for(const [x,y,z] of [[.587,.15,.34],[.4,.088,.48],[.69,.064,.29],[.53,.613,.218],[.5,.786,.099],[-.53,.061,.48]]){
    orb(k,[x,y,z],[.065,.035,.057],'#89a54b')
    rosette(k,x,y,z,.081,x*9,6)
  }
}
function workshop(k){
  bar(k,[-.389,.276,.278],[.546,.374,.078],bark)
  k.add(new BoxGeometry(.467,.247,.018),[-.4,.328,.321],'#f5d596',{glow:true})
  for(const x of [-.525,-.408,-.291])bar(k,[x,.335,.336],[.012,.245,.021],bark)
  bar(k,[-.396,.345,.336],[.48,.013,.026],bark)
  for(const x of [-.627,-.156])bar(k,[x,.067,.431],[.042,.292,.053],bark)
  bar(k,[-.399,.203,.401],[.548,.044,.182],'woodDark')
  bar(k,[-.399,.221,.406],[.564,.022,.19],'woodLight')
  for(const x of [-.52,-.295]){
    disc(k,[x,.063,.388],.069,.209,'woodDark')
    for(const y of [.061,.14])disc(k,[x,y,.388],.072,.012,'woodLight')
  }
  // Woven herb basket and wooden braces below the table.
  bar(k,[-.388,.099,.427],[.12,.111,.107],'woodDark')
  for(const y of [.069,.108,.146])bar(k,[-.388,y,.481],[.122,.011,.012],'woodLight')
  for(const x of [-.432,-.385,-.343])bar(k,[x,.099,.484],[.009,.107,.012],honey)
  rosette(k,-.394,.148,.424,.045,1)
  bar(k,[-.391,.184,.492],[.562,.039,.022],bark)
  rosette(k,-.601,.237,.416,.078,0)
  // Copper alembic, receiver and stone mortar.
  orb(k,[-.493,.297,.421],[.077,.064,.064],copper,true)
  orb(k,[-.524,.324,.469],[.011,.007,.004],'cream')
  disc(k,[-.493,.304,.421],.077,.014,gold)
  disc(k,[-.493,.356,.421],.023,.045,copper)
  tube(k,[[-.493,.375,.421],[-.458,.403,.421],[-.389,.371,.421],[-.336,.36,.421],[-.336,.317,.421]],.012,copper,true)
  orb(k,[-.336,.269,.421],.034,'#83bf67',true)
  disc(k,[-.336,.304,.421],.015,.029,'leafLight')
  k.add(new CylinderGeometry(.052,.028,.06,10),[-.22,.265,.429],'stoneDark')
  disc(k,[-.22,.295,.429],.041,.003,'#8b7158')
  disc(k,[-.493,.242,.421],.056,.014,bark)
  ring(k,[-.22,.294,.429],.048,.008,'cream',true)
  bar(k,[-.203,.324,.426],[.018,.098,.019],'stone',-.6)
  tube(k,[[-.694,-.088,.406],[-.67,.243,.436],[-.645,.438,.437],[-.51,.56,.419],[-.301,.583,.404],[-.126,.633,.39]],.038,bark,true,.52,12)
  for(let j=0;j<3;j++){
    const x=-.51+j*.074
    disc(k,[x,.513,.423],.016,.012,'woodLight')
    bar(k,[x,.536,.423],[.007,.093,.008],'woodLight')
    for(let i=-1;i<=1;i++)k.add(new SphereGeometry(1,6,3),[x+.014*i,.478,.423],['#a77bc2','#8aa34b','#e9af5f'][j],{scale:[.015,.041,.016],rot:[0,0,i*.29],out:false})
  }
  bar(k,[-.219,.404,.383],[.169,.018,.076],honey)
  for(let j=0;j<3;j++){
    const x=-.273+j*.052
    orb(k,[x,.439,.384],[.023,.026,.022],['#e69a3c','#bc7bd7','#55c8ab'][j])
    disc(k,[x,.466,.384],.013,.02,bark)
    disc(k,[x,.474,.384],.016,.008,'woodLight')
    disc(k,[x,.434,.384],.023,.012,'cream')
    orb(k,[x-.007,.449,.403],.005,'cream')
  }
}
defineProp('woodlandApothecary',{size:[1.72,1.81,1.08],pal:{bark:'#a96e46'},tags:['structure']},k=>{
  bar(k,[0,.032,0],[1.324,.208,.603],'#967765')
  bar(k,[0,.323,0],[1.305,.436,.55],'#854b30')
  for(const side of [-1,1]){
    for(let i=-7;i<=7;i+=3){
      const x=(i+1)*.087,h=ridge(x)-.187
      bar(k,[x,h/2+.061,side*.276],[.261,h,.044],'#ffe5b6')
    }
    for(const x of [-.622,.622])bar(k,[x,.288,.283*side],[.063,.515,.074],bark)
    bar(k,[0,.137,.302*side],[1.29,.052,.042],bark)
    bar(k,[.395,.537,.302*side],[.428,.046,.045],bark)
    if(side===1)windowPane(k,.411*side,.325,.306,.093)
    bar(k,[side*.654,.261,0],[.032,.41,.548],honey)
    bar(k,[side*.65,.104,0],[.063,.054,.58],bark)
  }
  k.arch(.319,.264,.073,[.066,.109,.321],bark,{bevel:0})
  k.arch(.244,.249,.032,[.066,.115,.367],'#b76337',{bevel:0,out:false})
  for(let i=-2;i<=2;i++)bar(k,[.066+i*.045,.279,.384],[.004,.303,.005],'#a6602f')
  for(const y of [.202,.373])bar(k,[-.049,y,.392],[.062,.018,.012],'woodDark')
  ring(k,[.141,.254,.403],.02,.005,gold)
  orb(k,[.141,.275,.399],.012,'brass')
  // Segmented timber lintel, recessed frame and latch.
  tube(k,[[-.102,.34,.382],[-.068,.465,.381],[.065,.516,.382],[.183,.467,.38],[.227,.34,.38]],.025,'#693927',false,1,12)
  for(const x of [-.096,.223]){
    bar(k,[x,.243,.385],[.038,.261,.036],bark)
    for(const y of [.174,.349])bar(k,[x,y,.41],[.049,.027,.025],honey)
  }
  bar(k,[.248,.419,.38],[.025,.023,.137],bark)
  for(const x of [.219,.277])bar(k,[x,.359,.426],[.007,.1,.009],bark)
  k.add(new CylinderGeometry(.017,.059,.036,6),[.248,.426,.404],bark,{out:false})
  // Each tread extends into the bank, including at the low downhill edge.
  for(let i=0;i<3;i++)bar(k,[.066,-.023+.04*i,.559-.088*i],[.37-.041*i,.139,.13],'#90745e')
  for(let i=0;i<3;i++)k.box([.38-.041*i,.049,.133],[.066,.032+.04*i,.559-.088*i],i%2?'#ba9f80':'#cbb498',{seg:1,r:.013,out:false})
  bar(k,[.248,.414,.386],[.018,.146,.016],bark)
  k.add(new CylinderGeometry(.039,.032,.088,8),[.248,.358,.403],'#ffdc84',{glow:true})
  for(const y of [.31,.407])disc(k,[.248,y,.403],.045,.014,bark)
  orb(k,[.283,.072,.417],[.056,.091,.054],'#c27540',true)
  disc(k,[.283,.141,.417],.058,.019,'woodLight')
  sprouts(k,.283,.144,.417,.08)
  for(const i of [-1,0,1])orb(k,[.283+.021*i,.211-.013*i*i,.417],[.011,.033,.012],'#b186d0')
  for(const x of [-.45,-.225,.225,.45])disc(k,[x,ridge(x)-.248,.497],.021,.012,'woodLight',true)
  roof(k)
  workshop(k)
  camphor(k)
})

// Soft planting in the pockets between the cottage and the lower loop.
// Each stand has its own form. Keep the work stop and both door approaches open.
defineProp('medicinalGarden',{size:[4.6,2,2.8],tags:['structure'],opts:{outlineMaterial:mkOutline(.00425,'#4a3a35')}},(k,{far,middle})=>{
  if(!far)woodlandGarden(k,middle)
  const base=place(HOUSES[10],-.02,houseSpin(10))
  // The outer bank extends well past the cottage tangent. Solve the local
  // elevation on the sphere, then resample the hill at the projected point.
  const floor=(x,z)=>{
    const offset=new Vector3(x,0,z).applyQuaternion(base.q)
    let r=base.pos.length()
    for(let pass=0;pass<2;pass++){
      const n=base.n.clone().multiplyScalar(r).add(offset).normalize()
      r=Math.sqrt((R+height(n))**2-x*x-z*z)
    }
    return r-base.pos.length()
  }
  const banks=[
    [-.685,-.56,.22],[-.75,-.37,.21],[-.86,-.15,.2],[-1.01,.09,.22],
    [-1.16,.26,.19],[-1.21,.47,.165],[-1.08,.64,.145],[-.93,.77,.124],
    [-.758,.806,.105],[-.629,.9,.109],[-.493,.976,.091],[-.354,.999,.062],
    [.79,-.61,.212],[.848,-.51,.188],[.838,-.32,.196],[.887,-.102,.165],
    [.883,.141,.186],[.925,.334,.151],[.885,.479,.123],[.818,.618,.092],
    [.399,.71,.096],[.34,.82,.059],[-.21,.82,.076],[-.176,.956,.052],
    [.54,-.689,.185],[.35,-.787,.155],[.154,-.71,.207],[-.087,-.653,.197]
  ]
  // Use a single ink hull for the largest leaves and the edges of the banks.
  // Smaller leaflets and blooms use vertex shading alone.
  const pad=(x,y,z,w,h,d,c,out=true)=>{
    k.add(new SphereGeometry(1,far?5:w>.1?7:5,far?2:w>.1?3:2),[x,y,z],c,{scale:[w,h,d],out:out&&!far&&!middle,shade:.29,hi:.22})
  }
  const leaf=(x,y,z,s,a,c,outline)=>blade(k,x,y,z,a,s*.95,s*.51,s*.27,c,outline&&!middle)
  // Approved yard bush, turned along the contour and slightly flattened.
  // Keep these soft pockets low enough to see the mortar over the leaves.
  const pockets=[
    [-.72,-.43,1.64,.65],[-.45,-.65,1.51,.22],[.35,-.68,1.72,-.08],
    [.65,-.53,1.46,-.63],[.81,-.215,1.36,-1.16],[-.94,.065,1.35,1.21],
    [-1.09,.346,1.07,.81],[.861,.18,1.15,-.95],
    [-1.97,-.415,1.56,-.7],[-1.784,-.72,1.83,1.12],[-1.624,-1.05,1.26,.56],
    [1.944,.276,1.59,1.22],[1.835,-.51,1.62,.21],[1.875,-.172,1.23,-1.36],
    [1.046,-1.47,1.8,.95],[.967,-1.085,1.35,-1.07]
  ]
  if(!far)for(const [x,z,s,yaw] of pockets){
    const outer=Math.hypot(x,z)>1.28,first=k.parts.length
    const m=new Matrix4().makeRotationY(yaw).scale(new Vector3(s*1.17,s*(outer ? .92 : .83),s))
    m.setPosition(x,floor(x,z)-.008,z)
    k.use('vegBush',m,{tier:2,shadow:false,pal:{a:'#5d934f',b:'#8db455',c:'#46734b'}})
    if(middle||outer)for(let i=first;i<k.parts.length;i++)k.parts[i].out=false
  }
  // Low lateral limbs from the three camphors framing the roof.
  for(const line of [
    [[-2.12,.71,-.62],[-1.79,.77,-.61],[-1.46,1.07,-.69],[-.97,1.26,-.78]],
    [[.3,1.05,-1.14],[.65,1.12,-1.12],[1.04,1.33,-1.18],[1.49,1.46,-1.15]],
    [[2.13,.91,.49],[1.75,.99,.31],[1.48,1.24,.12],[1.16,1.36,-.08]]
  ]){
    tube(k,line,.079,'#a96c44',!far&&!middle,.32,far?4:7)
    for(let j=0;j<3;j++){
      const [x,y,z]=line[j+1], w=[.39,.472,.36][j]
      pad(x,y+.255,z,w*1.27,w*.8,w,'#729851')
      if(!far){
        pad(x-.15,y+.18,z+.18,w*.73,w*.63,w*.66,'#87aa57',false)
        pad(x+.17,y+.25,z+.18,w*.79,w*.74,w*.67,'#92b462',false)
      }
    }
  }
  for(const [i,[x,z,s]] of banks.entries()){
    const y=floor(x,z),a=i*2.4
    if(far){
      k.add(smallLeaf,[x,y,z],'#638840',{scale:[s*1.25,s*.66,s*1.18],out:false})
      continue
    }
    k.add(largeLeaf,[x,y-.009,z],'#456b39',{scale:[s*1.42,.02,s*1.32],out:false})
    moss(k,x,y-.005,z,s*1.25,s*.46,s*1.18,i%2?'#57783b':'#759144')
    if(!middle&&z<0){
      // Keep distant blooms anchored to the rear clumps even in a low side view.
      for(let j=0;j<3;j++)leaf(x,y+s*.28,z,s*1.12,a+j*2.1,greens[j+1],false)
      if(i%4===1){
        bar(k,[x,y+s*.6,z],[.008,s*1.2,.008],'#587a39')
        k.add(spike,[x,y+s*1.25,z],'#b78ace',{scale:[.019,.043,.018],out:false})
      }else if(i%3!==0)bloom(k,x,y+s*.74,z+s*.52,.028)
      continue
    }
    if(middle){
      for(let j=0;j<3;j++)leaf(x,y+s*.28,z,s*1.12,a+j*2.1,greens[j+1],false)
      if(i%4===1||i===10||i===20)pad(x,y+s*1.42,z,.024,.046,.023,'#b78ace',false)
      else if(i%3!==0)bloom(k,x,y+s*.91,z+s*.52,.028)
      continue
    }
    for(let j=0;j<7;j++){
      const u=a+j*2.4
      leaf(x,y+s*(.18+.056*j),z,s*(1.23-.067*j),u,greens[j%4],j===4||j===1)
    }
    if(s>.18&&i%4===0&&z>.2)fern(k,x,y+.02,z-.04,s*1.34,a)
    if(s<.17){
      for(const sign of [-1,1]){
        const u=x+sign*s*.78,v=z+.48*s
        rosette(k,u,floor(u,v),v,s*.76,a,4,sign===1)
      }
    }
    if(i%4===1||i===10||i===20){
      for(const j of [-1,0,1]){
        const u=x+j*s*.36,v=z+s*.34,h=s*(1.48-.34*j*j),ground=floor(u,v)
        bar(k,[u,ground+h/2,v],[.006,h,.006],'#587a39')
        k.add(spike,[u,ground+h+.015,v],j===0?'#d19aef':'#bf8add',
          {scale:[.019,.043,.018],rot:[0,0,-j*.14],shade:.53,hi:.23,out:false})
        leaf(u,ground+.44*h,v,.055,a+j,'#8aa446',false)
      }
    }else if(i%3!==0){
      for(const j of [-1,0,1])bloom(k,x+j*s*.42,y+s*(.96-j*j*.21),z+s*.52,.014+s*.085,true)
    }
  }
  if(far)return
  // Flat, walkable stone faces set into the moss and the worn approach.
  for(const [x,z,w,d] of [[.05,.697,.128,.069],[-.019,.84,.093,.052],[.137,.943,.084,.047],
    [-.94,.52,.115,.099],[.64,.59,.105,.088],[-.28,.593,.103,.081],[.917,.04,.08,.056]]){
    const y=floor(x,z),edge=Math.abs(x)>.2,h=edge ? .043 : .022
    k.add(new CylinderGeometry(.82,1,1,7),[x,y-.004,z],edge?'#95836a':'#b79d79',{rot:[0,x*7,0],scale:[w,2.3*h,d],out:!middle,shade:.31})
    if(edge&&!middle){
      moss(k,x-.017,y+h*.85,z,w*.94,.026,d*.87,'#90a943')
      rosette(k,x+.04,y+h,z+.03,.063,2,6)
    }
  }
})
