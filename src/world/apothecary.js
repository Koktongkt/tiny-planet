import { HOUSES, houseSpin, onHouse } from './village.js'
import { R, height, place } from '../world.js'
import { buildCamphor } from '../art/trees/evergreens.js'
import { BufferGeometry, Float32BufferAttribute, OctahedronGeometry, IcosahedronGeometry, Matrix4, Vector3, CatmullRomCurve3, TubeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, BoxGeometry } from 'three'
import { defineProp } from '../props/kit.js'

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
const ring=(k,p,r,t,c,flat=false)=>k.add(new TorusGeometry(r,t,4,12),p,c,{rot:[flat?Math.PI/2:0,0,0],out:false})
const bar=(k,p,s,c,angle=0)=>k.add(new BoxGeometry(...s),p,c,{rot:[0,0,angle],out:false})
function windowPane(k,x,y,z,r,trim=bark){
  disc(k,[x,y,z],r+.013,.027,trim,true,true)
  k.add(new CylinderGeometry(r,r,.012,18),[x,y,z+.014],'#ffda8a',{glow:true,rot:[Math.PI/2,0,0]})
  ring(k,[x,y,z+.023],r,.009,trim)
  for(const a of [0,Math.PI/2])bar(k,[x,y,z+.025],[2*r,.013,.015],bark,a)
}
// A folded leaf with a raised centre vein. The upward faces catch light
// across a clump without adding one outline hull per blade.
function blade(k,x,y,z,a,length,rise,width,c){
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute([
    0,0,0, -width,rise*.73,length*.44, 0,rise*.91,length*.51,
    width,rise*.73,length*.44, 0,rise,length
  ],3))
  g.setIndex([0,1,2,0,2,3,1,4,2,2,4,3])
  k.add(g,[x,y,z],c,{rot:[0,a,0],out:false})
}
const greens=['#518042','#73a445','#99bc53','#bbc961','#608e3e']
function rosette(k,x,y,z,s,phase=0,n=8){
  for(let i=0;i<n;i++){
    const u=i*2.4+phase
    blade(k,x,y,z,u,s*(.96-.067*i),s*(.38+.095*i),s*.21,greens[(i+2)%5])
  }
}
function fern(k,x,y,z,s,phase){
  for(let i=0;i<4;i++){
    const a=phase+i*1.61,sn=Math.sin(a),cs=Math.cos(a)
    const h=s*(.46+i*.16)
    blade(k,x,y,z,a,s,h,.008,greens[i])
    for(let j=1;j<=3;j++)for(const side of [-1,1]){
      const d=j*.215*s
      blade(k,x+sn*d,y+h*j*.336,z+cs*d,a+side*.94,s*(.39-j*.048),s*.135,s*.075,greens[(i+j)%5])
    }
  }
}
function bloom(k,x,y,z,r){
  const petals=[]
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4
    for(const [u,l] of [[0,0],[-.54,r],[.54,r]]){
      const v=Math.sin(a+u)*l
      petals.push(Math.cos(a+u)*l,v*.65+l*.22,-v*.76)
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(petals,3))
  k.add(g,[x,y,z],'#fff7dc',{out:false})
  k.add(new OctahedronGeometry(r*.39),[x,y+.004,z+.004],'quilt',{out:false})
}
function moss(k,x,y,z,w,h,d,c){
  k.add(new SphereGeometry(1,6,2,0,Math.PI*2,0,Math.PI*.61),[x,y,z],c,{scale:[w,h,d],out:false})
}
function woodlandGarden(k){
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
    rosette(k,x,y+.011,z,s,13*x)
    rosette(k,x-s*.52,y,z+s*.54,s*.63,9*z,5)
    if(s>.12)fern(k,x+.025,y,z-.04,s*1.16,x*7)
    if(s<.14 && x!==.443 && x!==.756 && x!==-.17)for(const j of [-1,0,1]){
      bloom(k,x+j*.03,y+s*(.82-.17*j*j),z+s*.63,.018+.004*j)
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
    rosette(k,x,y+.009,z,s,7*z,7)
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
function roof(k){
  const shakes=['#a75530','#b5683e','#c17b49','#ae6035','#cc8552']
  for(const side of [-1,1]){
    for(let i=0;i<16;i++){
      const x=(i-7.5)*.106
      const slope=-.228*Math.sin(6*x)-.388*x
      for(let j=0;j<4;j++){
        const u=.072+j*.131+.008*Math.cos(5*i+j)
        k.add(new BoxGeometry(.111,.043,.19),[x,ridge(x)-u*.412-j*.004,side*u],shakes[(i*7+j*3)%5],
          {rot:[side*.386,0,slope],order:'ZXY',out:j===3 && side===1})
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
  bar(k,[x,.802,.197],[.292,.175,.266],honey)
  k.arch(.28,.066,.025,[x,.746,.33],honey,{bevel:0,out:false})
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
  tube(k,[[.542,.705,.33],[.49,.837,.348],[.536,.972,.391],[.418,1.018,.414],[.265,.988,.366],[.192,1.209,.01]],.064,bark,true,.46,12)
  tube(k,[[.55,.697,.38],[.504,.852,.399],[.533,.97,.443],[.413,1.009,.471],[.255,.993,.399]],.019,honey,false,.36,9)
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
  k.add(new BoxGeometry(.467,.247,.018),[-.4,.328,.321],'#ffca68',{glow:true})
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
  disc(k,[-.493,.304,.421],.077,.014,gold)
  disc(k,[-.493,.356,.421],.023,.045,copper)
  tube(k,[[-.493,.375,.421],[-.458,.403,.421],[-.389,.371,.421],[-.336,.36,.421],[-.336,.317,.421]],.012,copper,true)
  orb(k,[-.336,.269,.421],.034,'#83bf67',true)
  disc(k,[-.336,.304,.421],.015,.029,'leafLight')
  k.add(new CylinderGeometry(.052,.028,.06,10),[-.22,.265,.429],'stoneDark')
  ring(k,[-.22,.294,.429],.048,.008,'cream',true)
  bar(k,[-.203,.324,.426],[.018,.098,.019],'stone',-.6)
  tube(k,[[-.694,-.088,.406],[-.67,.243,.436],[-.645,.438,.437],[-.51,.56,.419],[-.301,.583,.404],[-.126,.633,.39]],.038,bark,true,.52,12)
  for(let j=0;j<3;j++){
    const x=-.51+j*.074
    bar(k,[x,.536,.423],[.007,.093,.008],'woodLight')
    for(let i=-1;i<=1;i++)k.add(new SphereGeometry(1,5,2),[x+.014*i,.478,.423],['#a77bc2','#8aa34b','#e9af5f'][j],{scale:[.013,.044,.014],rot:[0,0,i*.29],out:false})
  }
  bar(k,[-.219,.404,.383],[.169,.018,.076],honey)
  for(let j=0;j<3;j++){
    const x=-.273+j*.052
    orb(k,[x,.439,.384],[.023,.026,.022],['#e69a3c','#bc7bd7','#55c8ab'][j])
    disc(k,[x,.467,.384],.012,.019,'woodLight')
  }
}
defineProp('woodlandApothecary',{size:[1.72,1.81,1.08],pal:{bark:'#a96e46'},tags:['structure']},k=>{
  bar(k,[0,.032,0],[1.324,.208,.603],'#967765')
  bar(k,[0,.323,0],[1.305,.436,.55],'#854b30')
  for(const side of [-1,1]){
    for(let i=-7;i<=7;i++){
      const x=i*.087,h=ridge(x)-.187
      bar(k,[x,h/2+.061,side*.276],[.084,h,.044],[honey,'#ad5f35','#c57942'][(i+7)%3])
    }
    for(const x of [-.622,.622])bar(k,[x,.288,.283*side],[.063,.515,.074],bark)
    if(side===1)windowPane(k,.411*side,.325,.306,.093)
    for(let i=-3;i<=3;i++)bar(k,[side*.654,.261,i*.078],[.032,.41,.074],i%2?honey:'woodDark')
    bar(k,[side*.65,.104,0],[.063,.054,.58],bark)
  }
  k.arch(.319,.264,.073,[.066,.109,.321],bark,{bevel:0})
  k.arch(.244,.249,.032,[.066,.115,.367],'#d38b42',{bevel:0,out:false})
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
  woodlandGarden(k)
  roof(k)
  workshop(k)
  camphor(k)
})
