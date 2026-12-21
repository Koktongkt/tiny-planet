import { animalOutline } from '../animals/ink.js'
import * as T from 'three'
import {compose,mkOutline} from '../props/kit.js'

const ink='#452e29',cream='#ffedbc'
function line(k,points,r,c){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 k.add(new T.TubeGeometry(curve,8,r,5),[0,0,0],c,{out:false})
}

// A tapered membrane with a raised leading edge, two forked veins and
// the little coloured spot near the tip (pterostigma).
function wingShape(rear,blue){
 const span=rear?.061:.069
 const point=(u,v)=>[u*span,.0026*Math.sin(Math.PI*u),
   Math.pow(Math.sin(Math.PI*u),.61)*(.007+.006*u)*v+(rear?-.005:.002)*u]
 const xyz=[],rgb=[],indices=[]
 const root=new T.Color(blue?'#93c9ff':'#90efda'),tip=new T.Color('#fffce5')
 for(let i=0;i<=20;i++){
   const u=i/20,c=root.clone().lerp(tip,u)
   for(const v of [-1,1]){
     xyz.push(...point(u,v))
     rgb.push(c.r,c.g,c.b,.48+.24*u)
   }
   const n=2*i
   if(i)indices.push(n-2,n-1,n,n,n-1,n+1)
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(indices)
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,4))
 const membrane=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false}))
 membrane.material.forceSinglePass=true
 const frame=compose(k=>{
   const trim=blue?'#6787ad':'#487f76'
   for(const v of [-1,1])line(k,[0,.12,.3,.58,.79,.94,1].map(u=>point(u,v)),.00046,trim)
   line(k,[0,.3,.68,.97].map(u=>point(u,.22)),.00032,'#fffbe1')
   for(const u of [.23,.46])line(k,[point(u,.22),point(u+.12,-.23),point(u+.21,-.98)],.00028,'#92bfb3')
   k.add(new T.SphereGeometry(1,10,6),point(.84,.79),'#efad4b',{scale:[.004,.00084,.00145],out:false})
 })
 frame.add(membrane)
 return frame
}

export function dragonflyModel(index){
 const blue=!!index
 const jade=blue?'#65b5ee':'#52d0b5',deep=blue?'#395d9e':'#22796f',mint=blue?'#bfeaff':'#b7f2c9'
 const ball=new T.SphereGeometry(1,20,14)
 const egg=(k,pos,scale,c,out=true)=>k.add(ball,pos,c,{scale,out,shade:.055})
 const head=compose(k=>{
   egg(k,[0,0,0],[.0198,.0157,.0153],jade)
   egg(k,[0,-.0048,.002],[.018,.0113,.0142],mint,false)
   for(const s of [-1,1]){
     egg(k,[s*.0112,.0017,.0108],[.00565,.0073,.00455],ink,false)
     egg(k,[s*.0106-.0011,.00435,.01475],[.00166,.00176,.00122],'#fffbe1',false)
     egg(k,[s*.0124,-.006,.0115],[.0034,.0018,.00144],'#ffa984',false)
   }
   line(k,[[-.003,-.003,.0161],[0,-.0044,.01635],[.003,-.003,.0161]],.00063,ink)
   egg(k,[0,.0125,.008],[.0032,.0018,.002],cream,false)
 })
 head.scale.setScalar(.90)
 head.position.set(0,.005,.019)
 const body=compose(k=>{
   egg(k,[0,0,.001],[.011,.0102,.017],deep)
   egg(k,[0,.004,.003],[.0103,.008,.014],jade,false)
   for(const side of [-1,1])for(let j=0;j<3;j++){
     const z=.011-j*.009
     line(k,[[side*.005,-.004,z],[side*.012,-.008,z-.003],[side*.014,-.015,z+.002],[side*.017,-.015,z+.004]],.00091,ink)
   }
 })
 const tail=compose(k=>{
   for(let i=0;i<7;i++){
     const r=.0061-.00042*i
     egg(k,[0,0,-.009*i],[r,r,.00635],i===5?'#f6b955':i%2?deep:jade,false)
   }
   egg(k,[0,0,-.060],[.0028,.0027,.004],deep,false)
 })
 tail.position.z=-.012
 const outline=animalOutline('dragonfly',mkOutline)
 for(const g of [head,body])for(const m of g.children)if(m.userData.outline)m.material=outline
 const root=new T.Group(),wings=[]
 root.add(head,body,tail)
 for(const rear of [false,true]){
   const wing=wingShape(rear,blue)
   for(const s of [-1,1]){
     const g=s<0?wing:wing.clone()
     g.scale.x=s
     g.position.set(s*.006,.008,rear?-.005:.005)
     wings.push(g)
     root.add(g)
   }
 }
 return {root,head,tail,wings,outline,pose:{}}
}
