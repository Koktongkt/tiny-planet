import * as T from 'three'
import {mulberry32} from './scatter.js'

// The two courses sit on the planet's surface. Several outer stones dip under the turf.
export function courtFloor(center, along, pos, R, seat) {
 const rng=mulberry32(581), side=center.clone().cross(along), v=[], c=[]
 const tri=(a,b,d,color)=>{
   v.push(...a.toArray(),...b.toArray(),...d.toArray())
   for(let k=0;k<3;k++) c.push(...color.toArray())
 }
 const point=([x,y],h)=>pos(center.clone().addScaledVector(along,x/R).addScaledVector(side,y/R).normalize(),h)
 for(const [count,inner,outer,phase] of [[10,.20,.645,.01],[17,.655,1.058,.21]]){
  for(let i=0;i<count;i++){
   if(count===17 && [2,10].includes(i))continue
   const a=phase+i*2*Math.PI/count,b=a+2*Math.PI/count
   const edge=(t,r)=>[r*Math.cos(t),r*Math.sin(t)]
   const poly=[edge(a+.022,inner+.02),edge(a+.011,outer-.053),edge(a+.055,outer),edge((a+b)/2,outer+rng()*.03),edge(b-.021,outer-.018),edge(b-.011,outer-.073),edge(b-.027,inner+.018),edge((a+b)/2,inner)]
   const mid=edge((a+b)/2,(inner+outer)/2),h=.031+rng()*.02
   const perch=count===17 && i===4
   const slope=count===17 ? (.03+rng()*.06) : .014
   // One tipped paver has an exposed inner lip facing the standing stone.
   const rise=perch ? .094 : 0
   if(perch && seat){
     seat.n=point(edge((a+b)/2,inner+.045),0).normalize()
     seat.top=h+rise-slope*.08
   }
   const tint=new T.Color(['#bbb29c','#a6a08e','#c2bba8','#b9b39f'][i%4])
   const top=poly.map(([x,y])=>point([.923*x+.077*mid[0],.923*y+.077*mid[1]],h+rise-slope*(Math.hypot(x,y)-inner)/(outer-inner)))
   const base=poly.map(p=>point(p,-.016)),lip=tint.clone().multiplyScalar(.65)
   for(let j=0;j<poly.length;j++){
     const k=(j+1)%poly.length
     tri(top[j],top[k],point(mid,h+rise-slope*.33),tint)
     tri(top[j],base[j],base[k],lip);tri(top[j],base[k],top[k],lip)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.computeVertexNormals()
 return g
}
