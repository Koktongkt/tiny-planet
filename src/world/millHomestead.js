// Stationary garden dressing shares one toon batch. All positions are local
// to the same yard frames that place the collision footprints.
import { BoxGeometry, CylinderGeometry, Matrix4, SphereGeometry, TorusGeometry } from 'three'
import { composeStatic as compose } from '../props/kit.js'
import { HOMESTEAD, MILL_BENCH, MILL_TABLE, MILL_EQUIPMENT, MILL_HOME } from './meadowLayout.js'

const oak='#a26038', pine='#cd8d54', bark='#714329', sap='#edbf7f', cream='#ffecc3'
const greens=['#619342','#8eb94b','#457a45','#a9c760']
const cube=new BoxGeometry()
const cylinder=new CylinderGeometry(1,1,1,10)
// Small cupped leaves are repeated on every plant. Use a closed, tapered
// blade with a central fold to keep the whole garden inexpensive on mobile.
const blade=new SphereGeometry(1,6,4)
const pos=blade.attributes.position
for(let i=0;i<pos.count;i++){
  const t=(pos.getY(i)+1)/2, x=pos.getX(i)*(.52-.23*t)
  pos.setXYZ(i,x,t,.075*pos.getZ(i)+.085*t*t-.26*x*x)
}
blade.computeVertexNormals()
const plank=(k,s,p,c,rot=[0,0,0])=>k.add(cube,p,c,{scale:s,rot,out:false})
const round=(k,s,p,c,rot=[0,0,0])=>k.ball(s,p,c,{rot,lo:[6,4],out:false})
const peg=(k,r,h,p,c,rot=[0,0,0])=>k.add(cylinder,p,c,{scale:[r,h,r],rot,out:false})
const hoop=(k,r,t,p,c,vertical=false)=>k.add(new TorusGeometry(r,t,4,12),p,c,{rot:[vertical?0:Math.PI/2,0,0],out:false})
const leaf=(k,x,y,z,a,l,e,c)=>k.add(blade,[x,y,z],c,{scale:l,rot:[Math.PI/2-e,a,0],order:'YXZ',out:false})
function tuft(k,x,z,i){
  for(let j=0;j<4;j++)leaf(k,x,.003,z,i+j*1.6,.055+.013*(j%2),.39+.2*j,greens[j])
  if(i%2)return
  for(let j=0;j<5;j++)round(k,[.009,.008,.009],[x+.012*Math.sin(1.26*j),.045,z+.012*Math.cos(1.26*j)],i%4?cream:'#ffb28a')
  round(k,.008,[x,.051,z],'#ffc641')
}
function bed(k,site){
  const {hw:w,hd:d}=site
  k.box([2*w,.067,2*d],[0,.019,0],'#875138',{r:.025,seg:1})
  for(const side of [-1,1]){
    plank(k,[w*2,.059,.016],[0,.038,d*side],oak)
    plank(k,[.016,.066,d*2],[w*side,.038,0],pine)
    for(const sign of [-1,1])plank(k,[.024,.106,.024],[w*side,.043,d*sign],bark)
  }
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    const x=(i-1.5)*w*.485,z=(j-.5)*.14+.008*Math.cos(i)
    if(site.what==='kitchenBed' && j===0){
      round(k,[.06,.052,.056],[x,.102,z],'#b5cd62')
      for(let l=0;l<7;l++){
        const a=l*2.4+i
        round(k,[.039,.045,.019],[x+.045*Math.sin(a),.093,z+.045*Math.cos(a)],greens[l%4],[-.42,a,0])
      }
    }else{
      const carrot=site.what==='kitchenBed'
      round(k,[.026,.027,.027],[x,.061,z],carrot?'#f78b38':j?cream:'#94b163')
      for(let l=0;l<5;l++){
        const a=l*2.4+i
        const length=carrot?.085:j?.139:.111
        if(!carrot&&j)plank(k,[.01,length,.009],[x+.015*Math.cos(a),.132,z+.012*Math.sin(a)],greens[l%4],[.26*Math.sin(a),0,.27*Math.cos(a)])
        else leaf(k,x,.069,z,a,length, .68+l*.13,greens[l%4])
      }
    }
  }
  for(let i=0;i<4;i++)tuft(k,-w+.09+i*.127,-d-.036,i)
}
function gardenKit(k){
  // Harvest basket with a bent handle and three fresh carrots.
  peg(k,.084,.105,[-.084,.058,0],pine)
  for(let j=0;j<4;j++)hoop(k,.082,.006,[-.084,.027+.026*j,0],j%2?oak:sap)
  hoop(k,.073,.008,[-.084,.106,0],oak,true)
  for(let j=-1;j<=1;j++)round(k,[.016,.055,.018],[-.084+.031*j,.111,.012*j],'#ef8740',[.6,.33*j,.47])
  const teal='#498e89'
  peg(k,.059,.102,[.091,.056,.024],teal)
  hoop(k,.055,.008,[.091,.105,.024],teal,true)
  peg(k,.018,.114,[.091,.075,-.059],teal,[-.91,0,0])
  peg(k,.03,.015,[.091,.108,-.104],'#e3bb71',[-.91,0,0])
  round(k,[.027,.054,.012],[.024,.048,.078],'#7c837c')
  peg(k,.009,.129,[.024,.13,.092],oak,[.18,0,0])
}
function stump(k,tea=false){
  peg(k,.107,.148,[0,.068,0],bark)
  for(let i=0;i<9;i++){
    const a=i*2*Math.PI/9
    peg(k,.021,.132,[.093*Math.sin(a),.064,.093*Math.cos(a)],i%2?oak:bark)
  }
  peg(k,.102,.012,[0,.145,0],sap)
  hoop(k,.074,.002,[0,.152,0],pine)
  // the two cups stand at the back: Genji's loaf has the front (FarmKeep.jsx)
  if(tea)for(const s of [-1,1]){
    peg(k,.028,.047,[s*.04,.176,-.044+.006*s],s===1?'#599590':cream)
    peg(k,.022,.003,[s*.04,.2,-.044+.006*s],bark)
    hoop(k,.014,.004,[s*.068,.178,-.044+.006*s],s===1?'#599590':cream,true)
  }
  else for(const s of [-1,1])peg(k,.028,.144,[0,.18,s*.023],oak,[0,.22,Math.PI/2])
  for(let i=0;i<5;i++)tuft(k,.127*Math.sin(i),.124*Math.cos(i),i)
}
function woodshed(k){
  for(const s of [-1,1])for(const z of [-.108,.108])plank(k,[.024,.344,.024],[s*.313,.166,z],bark)
  for(let j=0;j<3;j++)for(let i=0;i<7-j;i++){
    const x=(i-(6-j)/2)*.085,y=.05+j*.079
    peg(k,.044,.24,[x,y,0],(i+j)%2?bark:oak,[Math.PI/2,0,0])
    peg(k,.037,.009,[x,y,-.121],(i+j)%3?sap:pine,[Math.PI/2,0,0])
    peg(k,.013,.01,[x,y,-.123],pine,[Math.PI/2,0,0])
  }
  for(let i=-3;i<=3;i++)plank(k,[.103,.024,.306],[i*.104,.341,0],i%2?'#596984':'#708099',[-.15,0,0])
}
function line(k){
  for(const s of [-1,1]){
    peg(k,.021,.565,[s*.60,.265,0],oak)
    peg(k,.024,.022,[s*.60,.542,0],pine)
    for(let i=0;i<3;i++)tuft(k,s*.60+.044*Math.cos(i*2),.056*Math.sin(i*2),i)
  }
  plank(k,[1.21,.009,.009],[0,.49,0],bark)
  for(const x of [-.494,-.297,-.142,.055,.211,.359,.441,.53])
    plank(k,[.014,.047,.019],[x,.486,0],sap,[0,0,x*.32])
}
export function washing(){
  return compose(k=>{
    for(const [x,w,h,c,trim] of [[-.396,.213,.282,'#8ca9c2','#f9e6bc'],[-.044,.204,.232,cream,'#b56647'],[.285,.158,.18,'#a1c861',cream]]){
      k.box([w,h,.016],[x,-h/2,0],c,{seg:1,r:.006,taper:-.08})
      plank(k,[w,.015,.021],[x,-h+.023,0],trim)
      if(x===-.044)continue
      for(const s of [-1,1])plank(k,[w*.4,h*.316,.018],[x+s*w*.56,-h*.206,0],c,[0,0,-s*.39])
      round(k,[w*.2,.021,.013],[x,-.009,0],trim)
    }
    for(const x of [.44,.53]){
      plank(k,[.046,.116,.018],[x,-.058,0],cream)
      plank(k,[.065,.037,.018],[x+.01,-.103,0],cream)
      plank(k,[.048,.012,.02],[x,-.023,0],'#cc7051')
    }
  })
}
const recipes={kitchenBed:bed,onionBed:bed,gardening:gardenKit,firewood:woodshed,chopping:k=>stump(k),teaStump:k=>stump(k,true),laundry:line}
export function homestead(k,frame){
  const place=(site,fn)=>{
    const {position,quaternion}=frame(site,.003)
    k.within(new Matrix4().makeRotationFromQuaternion(quaternion).setPosition(position),fn)
  }
  for(const site of HOMESTEAD)place(site,()=>{
    recipes[site.what](k,site)
    if(site.what!=='laundry')k.shadow((site.hw??.12)*2.7,(site.hd??.12)*2.8)
  })
  place(MILL_BENCH,()=>{for(const s of [-1,1])for(let i=0;i<5;i++)tuft(k,s*(.264+.028*Math.sin(i*2)),i*.046-.114,i)})
  place(MILL_HOME,()=>{
    for(let i=0;i<12;i++){
      const side=i%2?1:-1, z=.372+.018*Math.sin(i*.84)
      plank(k,[.012,.049,.011],[-.608,.093+.039*i,z],'#627536',[.28*Math.cos(i*.84),0,0])
      round(k,[.013,.042,.026],[-.619,.085+.039*i,z+.02*side],greens[i%4],[side*.74,0,0])
    }
    // A child's little wooden pull-along duck on the step.
    round(k,[.039,.029,.026],[-.077,.087,.505],'#ffc556')
    round(k,.022,[-.05,.112,.506],'#ffce62')
    plank(k,[.026,.009,.023],[-.024,.11,.506],'#e7763a')
    for(const x of [-.101,-.055])peg(k,.013,.055,[x,.063,.505],bark,[Math.PI/2,0,0])
  })
  place(MILL_TABLE,()=>{
    for(let i=0;i<15;i++)round(k,[.008+.004*(i%4),.003,.01],[.10+.067*Math.sin(i*3),.003,.129+.044*Math.cos(i*4)],'#efdcb6')
  })
  place(MILL_EQUIPMENT.find(s=>s.what==='grainCart'),()=>{
    for(const s of [-1,1])for(let i=-3;i<4;i++)
      round(k,[.014,.004,.055],[s*.162,.002-i*i*.00035,i*.074],'#ba925e')
  })
}
