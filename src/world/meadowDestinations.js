// The Wind Compass faces the mill. The low relief follows the same curved
// surface as the player's feet. Only the fractured uprights need blockers.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { R, height } from '../world.js'
import { Builder, compose, mkOutline, RAMP } from '../props/kit.js'
import { buildPuffCrown } from '../art/trees/puffCrown.js'
import { treeMaterial, treeOutline } from '../art/trees/kit.js'
import { patchSeason } from '../art/season/patch.js'
import { lookoutRuins } from './lookoutRuins.js'
import { enableOutdoorShadows,softRamp } from './outdoorLight.js'
import { RIDGE_TREE, KITE_MAT, WIND_COMPASS, WIND_PILLARS, compassSite } from './meadowLayout.js'

const cube=new T.BoxGeometry()
const stroke=(k,size,pos,c,angle=0)=>k.add(cube,pos,c,{scale:size,rot:[0,angle,0],out:false})
const tau=Math.PI*2
function frame({n,fwd},lift=0){
  return new T.Matrix4().makeBasis(n.clone().cross(fwd),n,fwd)
    .setPosition(n.clone().multiplyScalar(R+height(n)+lift))
}
function compass(k,seal){
  const stone=['#d0c6a9','#b9b59c','#e1d7ba','#c3bda8']
  const incised='#7c7057'
  k.within(frame(WIND_COMPASS),()=>{
    k.pill([.31,.065],[0,-.016,0],stone[2],{seg:24,bevel:.15})
    k.add(new T.TorusGeometry(.267,.006,4,36),[0,.017,0],incised,{rot:[Math.PI/2,0,0],out:false})
    k.add(new T.TorusGeometry(.239,.004,4,36),[0,.017,0],'#c19951',{rot:[Math.PI/2,0,0],out:false})
    k.pill([.032,.013],[0,.022,0],'#d5a557',{seg:10,out:false})
  })
  seal.within(frame(WIND_COMPASS),()=>{
    // Three curling wind arms in the inset disc.
    for(let j=0;j<3;j++){
      const spin=j*tau/3
      const p=t=>new T.Vector3(.122+.096*(1-.68*t)*Math.cos(3.35+t*6.7),.018,.096*(1-.68*t)*Math.sin(3.35+t*6.7))
        .applyAxisAngle(new T.Vector3(0,1,0),spin)
      let a=p(0)
      for(let i=1;i<=21;i++){
        const b=p(i/21)
        stroke(seal,[a.distanceTo(b)+.005,.004,.018-i*.00049],a.clone().lerp(b,.5).toArray(),'#35695f',Math.atan2(a.z-b.z,b.x-a.x))
        a=b
      }
    }
  })
  k.within(frame(WIND_COMPASS),()=>{
    for(let i=0;i<32;i++){
      if(i%4===0||i===9||i===22)continue
      k.within(new T.Matrix4().makeRotationY(i*tau/32),()=>stroke(k,[.006,.005,.018],[0,.017,.286],incised))
    }
    for(let j=0;j<8;j++){
      const a=j*tau/8
      k.within(new T.Matrix4().makeRotationY(a),()=>{
        stroke(k,[.012,.005,.064],[0,.019,.264],incised)
        for(const side of [-1,1])stroke(k,[.009,.005,.047],[.011*side,.019,.275],incised,-side*.53)
      })
    }
  })
  // Ten surviving segments out of sixteen. The gaps retain tufts of grass.
  for(const i of [0,1,3,4,6,7,8,10,12,15]){
    const a=i*tau/16, y=.026+.012*Math.sin(i*4)
    const site=compassSite(.473*Math.sin(a),.473*Math.cos(a))
    k.within(frame(site).multiply(new T.Matrix4().makeRotationY(a)),()=>{
      const slab=new RoundedBoxGeometry(.17,.085,.217,1,.018)
      const p=slab.attributes.position
      for(let j=0;j<p.count;j++)p.setX(j,p.getX(j)*(1+2*p.getZ(j)))
      slab.computeVertexNormals()
      k.add(slab,[0,y-.042,0],stone[i%4],{rot:[.034*Math.sin(i),0,.041*Math.cos(i)]})
      if(i%2===0)stroke(k,[.014,.005,.094],[0,y+.003,0],incised)
      if(i%4===0){
        k.add(cube,[0,y+.005,0],'#a87634',{scale:[.049,.006,.049],rot:[0,.785,0],out:false})
        k.add(cube,[0,y+.009,0],'#488779',{scale:[.034,.006,.034],rot:[0,.785,0],out:false})
      }
      if(i===1||i===6||i===15){
        stroke(k,[.067,.004,.006],[-.046,y+.003,.009],incised,-.57)
        stroke(k,[.054,.004,.005],[-.009,y+.004,.048],incised,-1.25)
      }
      for(let j=0;j<4;j++)k.ball([.031,.009,.038],[.058-.017*j,y,.08-.011*(j%2)],j%2?'#93a35a':'#7a9349',{lo:[6,4],out:false})
    })
  }
  for(const [x,z,a] of [[-.74,-.24,.08],[-.74,-.55,-.06],[-.53,-.71,1.55],[.7,-.3,-.25]]){
    k.within(frame(compassSite(x,z)),()=>{
      k.box([.17,.116,.292],[0,-.026,0],stone[1],{rot:[.04,a,.08],r:.023,seg:1})
      k.ball([.09,.014,.044],[.018,.032,.007],'#839553',{lo:[7,4],out:false})
    })
  }
}
function blanket(k){
  const cream='#ffedc4',red='#bc5847'
  const m=frame(KITE_MAT,-.014),{n,fwd}=KITE_MAT
  const slope=dir=>{
    const at=s=>height(n.clone().addScaledVector(dir,s/(R+height(n))).normalize())
    return (at(.15)-at(-.15))/.3
  }
  m.multiply(new T.Matrix4().makeRotationZ(Math.atan(slope(n.clone().cross(fwd)))))
  m.multiply(new T.Matrix4().makeRotationX(-Math.atan(slope(fwd))))
  k.within(m,()=>{
    k.box([.298,.064,.203],[0,.001,0],red,{r:.012,seg:1})
    k.box([.293,.027,.184],[0,.043,-.008],cream,{r:.011,seg:1})
    for(let i=-3;i<=3;i++)stroke(k,[.022,.004,.179],[i*.041,.056,-.008],'#de9370')
    for(let j=-2;j<=2;j++)stroke(k,[.287,.005,.015],[0,.057,j*.036-.008],red)
    for(let i=-5;i<=5;i++)stroke(k,[.009,.008,.035],[i*.025,.037,.093],cream)
    for(const side of [-1,1])k.pill([.052,.015],[.064,.108,side*.045], '#a46537',{rot:[Math.PI/2,0,0],seg:10})
    k.pill([.036,.084],[.064,.108,0],cream,{rot:[Math.PI/2,0,0],seg:10})
  })
}
// A forked, wind-pruned tree. The roots, boughs and crown share one batch
// with the standard puffy-tree wind, seasonal mask and matching ink hull.
function ridgeTree(){
  const k=new Builder({leaf:'#92b754',leaf2:'#71994b',leaf3:'#afca63'})
  function limb(points,radii,colour){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    const steps=(points.length-1)*3
    const g=new T.TubeGeometry(curve,steps,1,9,false)
    const p=g.attributes.position,v=new T.Vector3()
    for(let j=0;j<=steps;j++){
      const centre=curve.getPointAt(j/steps)
      const l=Math.min(radii.length-2,Math.floor(j/3))
      const r=T.MathUtils.lerp(radii[l],radii[l+1],j/3-l)
      for(let i=0;i<=9;i++){
        const h=j*10+i
        v.fromBufferAttribute(p,h).sub(centre).multiplyScalar(r*(1+.035*Math.cos(4*tau*i/9))).add(centre)
        p.setXYZ(h,v.x,v.y,v.z)
      }
    }
    g.computeVertexNormals()
    k.add(g,[0,0,0],colour,{shade:.25,hi:.04})
  }
  for(let j=0;j<6;j++){
    const a=j*tau/6+.35,u=Math.cos(a),v=Math.sin(a),r=.27+.046*Math.sin(3.4*j)
    limb([[u*.05,.185,v*.05],[u*.134,.084,v*.134],[u*r,.018,v*r],[u*(r+.05),-.05,v*(r+.05)]],[.063,.055,.025,.009],'#895636')
  }
  limb([[0,-.075,0],[-.03,.19,0],[-.01,.38,.02],[.116,.64,0],[.16,.89,-.045],[.34,1.16,-.12]],[.174,.123,.105,.094,.069,.034],'#865133')
  limb([[.036,.45,.01],[-.096,.634,.026],[-.345,.756,.04],[-.49,.965,.068]],[.085,.069,.048,.025],'#8e5836')
  limb([[.11,.63,0],[.29,.727,.067],[.56,.8,.106],[.78,1.04,.085]],[.075,.061,.04,.014],'#885333')
  limb([[.14,.75,-.04],[.012,.94,-.185],[-.05,1.185,-.25]],[.067,.047,.016],'#74402c')
  limb([[.098,.64,0],[.17,.82,.264],[.075,1,.39]],[.053,.042,.02],'#8c5634')
  limb([[.445,.77,.09],[.54,.964,.01],[.48,1.19,-.065]],[.036,.03,.014],'#855335')
  // Uneven tiers leave a window above the low bough for the bell.
  const clusters=[
    [-.475,.966,.035,.27,1.05,.92],[-.26,1.1,-.15,.29,1,.97],
    [.04,1.285,-.21,.362,1.05,.93],[.30,1.27,-.024,.36,1.1,1],
    [.632,1.132,.017,.293,1.16,.91],[.849,1.047,.103,.206,1.19,.9],
    [.086,1.039,.325,.282,1.17,.84],[.36,1.069,.297,.194,1.17,.95]
  ]
  clusters.forEach(([cx,cy,cz,crown,crownWidth,crownHeight],index)=>{
    const h=cy-crown*.69
    buildPuffCrown({h,crown,crownWidth,crownHeight,seed:3+index*7},(scale,pos,colour)=>{
      k.ball(scale,[cx+pos[0],pos[1],cz+pos[2]],colour,{leaf:true,shade:.24,hi:.19,lo:[9,6]})
    })
  })
  const {body,outline}=k.geos(),id='treePuffy'
  const group=new T.Group()
  const canopy=new T.Mesh(body,patchSeason(treeMaterial(id),'leaf',{masked:true}))
  // The crown sways over a static shadow map. Avoid crawling self-shadow bands.
  canopy.material.gradientMap=softRamp
  canopy.userData.castOnly=true
  group.add(canopy,new T.Mesh(outline,treeOutline(id)))
  // A small bronze wind bell on a faded red cord beneath the long branch.
  const ornament=compose(b=>{
    const x=.487,z=.128
    stroke(b,[.006,.167,.006],[x,.709,z],'#9f4231')
    b.ball([.054,.048,.054],[x,.613,z],'#568e81',{lo:[10,6]})
    b.pill([.056,.016],[x,.589,z],'#dfad56',{seg:12})
    b.ball(.013,[x,.572,z],'#945c30',{lo:[6,4]})
    stroke(b,[.004,.055,.004],[x,.55,z],'#8c4e32')
    b.add(cube,[x+.015,.46,z],'#c65336',{rot:[0,.18,.22],scale:[.042,.135,.006],out:false})
    b.ball(.009,[x+.011,.49,z+.006],'#ffe1a0',{lo:[6,4],out:false})
  })
  const bell=new T.Group()
  bell.position.set(.487,.792,.128)
  ornament.position.copy(bell.position).negate()
  bell.add(ornament)
  group.add(bell)
  const anchor=new T.Group()
  anchor.applyMatrix4(frame(RIDGE_TREE,-.026))
  anchor.add(group)
  return {anchor,bell,tree:group}
}
export function meadowDestinations(){
  const group=new T.Group()
  const pieces=WIND_PILLARS.map(p=>({...p,axis:p.fwd,level:R+height(p.n)}))
  const ruins=lookoutRuins(null,null,pieces)
  group.add(new T.Mesh(ruins.body,new T.MeshToonMaterial({vertexColors:true,gradientMap:RAMP,side:T.DoubleSide})))
  for(const {geometry,position} of ruins.ink){
    const ink=new T.Mesh(geometry,mkOutline())
    ink.position.copy(position)
    group.add(ink)
  }
  const {anchor,bell,tree}=ridgeTree()
  const seal=new Builder({})
  group.add(compose(k=>{compass(k,seal);blanket(k)}),anchor)
  const engraving=new T.MeshToonMaterial({vertexColors:true,gradientMap:RAMP,emissive:'#7debd5'})
  group.add(new T.Mesh(seal.geos().body,engraving))
  enableOutdoorShadows(group)
  return {group,bell,tree,engraving}
}
