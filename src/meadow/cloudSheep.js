import {animalOutline} from '../animals/ink.js'
import {wildlifeTemplate} from '../memory/wildlife.js'
import {shareOutlineBuffers} from '../art/vegetation/shared.js'
import * as T from 'three'
import {Builder,MAT,mkOutline,SHADOW} from '../props/kit.js'

// Model in thousandths of a world unit. Front is +Z.
const wool='#fff9f6', face='#ffd6ad', brown='#512d26'
const V=(...p)=>new T.Vector3(...p)
const drop=9
const lobes=[
  [0,155,0,108,94,133],[0,228,-13,73,78,74],
  [0,195,81,87,71,71],[0,193,-99,84,70,65],
  [0,103,111,66,51,64],[0,102,-104,71,48,59]
]
for(const s of [-1,1])lobes.push(
  [s*86,202,-21,62,68,67],[s*85,149,-99,62,68,65],
  [s*97,137,34,65,61,67],[s*77,110,105,52,53,54],
  [s*60,88,-10,61,40,57],[s*57,96,-98,55,44,53])

// Sculpt the curls into the shell. A tapered ridge blends to zero at
// both tips and across its width, without a separate tube or seam.
function curl(cy,cz,size){
  const points=[]
  for(let i=0;i<=64;i++){
    const u=i/64,t=8.1*u-1.3,r=size*(1-.84*u)
    points.push([cy+r*Math.sin(t),cz+r*Math.cos(t),T.MathUtils.smoothstep(u,0,.19)*(1-T.MathUtils.smoothstep(u,.86,1))])
  }
  return (y,z)=>{
    if(Math.abs(y-cy)>1.5*size||Math.abs(z-cz)>1.5*size)return 0
    let ridge=0
    for(const [a,b,taper] of points){
      const q=((y-a)**2+(z-b)**2)/((.45*size)**2)
      if(q<1)ridge=Math.max(ridge,taper*(1-q)**2)
    }
    return size*.245*ridge
  }
}
const upper=curl(209,8,31), lower=curl(133,57,24)

// Blend neighbouring lobes into one continuous shell.
function field(x,y,z){
  let d=500
  for(const [a,b,c,w,h,l] of lobes){
    const q=(Math.sqrt(((x-a)/w)**2+((y-b)/h)**2+((z-c)/l)**2)-1)*Math.min(w,h,l)
    d=Math.min(q,d)-Math.max(0,7-Math.abs(q-d))**2/28
  }
  return d
}
function edge(fn){
  let a=0,b=220
  for(let i=0;i<16;i++){
    const m=(a+b)/2
    if(fn(m)<0)a=m
    else b=m
  }
  return a
}
function fleece(){
  const g=new T.SphereGeometry(1,160,100),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const r=edge(t=>field(x*t,155+y*t,z*t))
    const h=155+y*r,d=z*r
    const lift=Math.abs(x)>.5?upper(h,d)+lower(h,d):0
    p.setXYZ(i,x*r+Math.sign(x)*lift,h,d)
  }
  g.computeVertexNormals()
  return g
}
// Bake once, then clone the articulated hierarchy with shared geometry.
export function cloudSheep(){
  return wildlifeTemplate('sheep',build).clone()
}
function build(keep){
  const group=new T.Group(), torso=new T.Group(), skull=new T.Group()
  group.add(torso)
  torso.name='torso'
  skull.name='head'
  torso.add(skull)
  const ink=animalOutline('sheep',mkOutline),headInk=animalOutline('sheep',mkOutline,'head')
  const parts={}
  let start=0
  function finish(name){
    parts[name]??=[]
    parts[name].push(...k.parts.slice(start))
    start=k.parts.length
  }
  function mount(name,parent,x,y,z,local=false){
    const b=new Builder({})
    b.parts=parts[name]
    const {body,outline}=b.geos()
    const node=new T.Group()
    node.name=name
    for(const geo of [body,outline]){
      if(!geo)continue
      if(local)geo.applyMatrix4(head.clone().invert())
      geo.translate(-x,-y,-z).scale(.001,.001,.001)
      node.add(new T.Mesh(geo,geo===body?MAT:parent===skull?headInk:ink))
    }
    if(outline)shareOutlineBuffers(body,outline)
    node.position.set(x/1000,y/1000,z/1000)
    parent.add(node)
    return node
  }
  const k=new Builder({})
  const ball=(p,r,c=wool,o={})=>k.ball(r,p,c,{lo:[24,16],shade:.1,...o})
  function stroke(pts,r,c,out=false){
    const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)))
    const g=new T.TubeGeometry(curve,pts.length*2,1,10,false)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const u=Math.floor(i/11)/(pts.length*2)
      const v=V().fromBufferAttribute(p,i).sub(curve.getPointAt(u)).multiplyScalar(typeof r==='number'?r:r(u)).add(curve.getPointAt(u))
      p.setXYZ(i,v.x,v.y,v.z)
    }
    g.computeVertexNormals()
    k.add(g,[0,0,0],c,{out,hi:0})
  }
  k.add(fleece(),[0,-drop,0],wool,{shade:.18})
  // A warm crease below the raised wool stays visible within a single toon band.
  const {position,color}=k.parts[0].geo.attributes
  for(let i=0;i<position.count;i++){
    if(Math.abs(position.getX(i))<90)continue
    const y=position.getY(i)+drop,z=position.getZ(i)
    const shade=Math.max(0,(upper(y+8,z-3)+lower(y+6,z-2)-upper(y,z)-lower(y,z))/7.6)
    color.setXYZ(i,color.getX(i)*(1-.26*shade),color.getY(i)*(1-.39*shade),color.getZ(i)*(1-.43*shade))
  }
  finish("coat")
  for(const s of [-1,1]){
    for(const j of [-1,1]){
      const x=s*59,z=j*83
      ball([x,41,z],[16,34,16],face,{taper:.17})
      ball([x,12,z],[15,13,17],'#694438')
      for(const h of [-1,1])ball([x+h*5,10,z+9],[8,10,10],brown,{out:false})
      finish("leg"+s+":"+j)
    }
  }
  ball([0,154-drop,-156],[31,29,25])
  ball([0,168-drop,-159],[20,20,20],wool,{out:false})
  finish("tail")
  const head=new T.Matrix4().makeRotationFromEuler(new T.Euler(-.18,.18,.25)).setPosition(0,154-drop,143)
  k.within(head,()=>{
    ball([0,0,0],[67,52,46],face,{lo:[64,44]})
    // Blend a peach tint into the face itself, fading smoothly to skin at the edges.
    const cheeks=k.parts.at(-1).geo.attributes
    const local=head.clone().invert(), point=V()
    for(let i=0;i<cheeks.position.count;i++){
      point.fromBufferAttribute(cheeks.position,i).applyMatrix4(local)
      if(point.z<=0)continue
      const d=((Math.abs(point.x)-42)/14)**2+((point.y+13)/8)**2
      const blush=Math.max(0,1-d)**2
      const c=cheeks.color
      c.setXYZ(i,c.getX(i),c.getY(i)*(1-.23*blush),c.getZ(i)*(1-.15*blush))
    }
    finish("face")
    for(const s of [-1,1]){
      const ear={rot:[0,s*.28,-s*.88]}
      ball([s*79,0,2],[44,20,16],wool,ear)
      ball([s*81,-3,14],[33,12,6],'#fa9c84',{...ear,out:false})
      finish("ear"+s)
      const rot=[0,s*.29,0]
      ball([s*31,0,41],[8.3,12,4.5],'#432621',{rot,out:false,hi:0})
      ball([s*31-1,5,45.1],2.7,'#ffffff',{out:false})
      finish('eye'+s)
    }
    stroke([[-8,-8,45],[0,-12,45],[8,-8,45]],1.85,brown)
    stroke([[0,-12,45],[0,-15,44],[0,-20,43]],1.85,brown)
    for(const x of [-8,8])ball([x,-8,45],1.85,brown,{out:false})
    ball([0,-20,43],1.85,brown,{out:false})
    finish('mouth')
    ball([-45,40,15],[29,23,25])
    ball([-10,51,21],[34,32,30])
    ball([30,48,20],[28,25,27])
    stroke([[17,49,25],[27,42,30],[43,41,31],[56,50,29],[58,65,26],[51,77,24]],u=>20*(1-u**2),wool,true)
  })
  finish('face')
  mount('face',skull,0,0,0,true)
  mount('coat',torso,0,145,0)
  mount('tail',torso,0,145,-137)
  const mouth=mount('mouth',skull,0,-12,45,true)
  for(const s of [-1,1]){
    mount('eye'+s,skull,s*31,0,41,true)
    mount('ear'+s,skull,s*54,22,0,true)
    for(const j of [-1,1])mount('leg'+s+':'+j,group,s*59,72,j*83)
  }
  skull.position.set(0,.145,.143)
  skull.rotation.set(-.18,.18,.25)
  const call=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial({color:'#61322c'}))
  call.name='call'
  call.position.set(0,-.006,0)
  mouth.add(call)
  call.visible=false
  const shadow=new T.Mesh(new T.PlaneGeometry(.41,.46).rotateX(-Math.PI/2),SHADOW)
  shadow.position.y=.003
  group.add(shadow)
  return keep(group,ink,headInk,call.material)
}
