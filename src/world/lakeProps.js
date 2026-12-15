import * as T from 'three'
import {compose} from '../props/kit.js'
import {R,height,place} from '../world.js'
import {mulberry32} from './scatter.js'
import {waterRadius,landing,ruins} from './lakeRide.js'

const brown='#8f5736',gold='#cc8a45',oak='#ad6d39',rope='#dfbb7e'
const box=(k,size,pos,c,rot)=>k.add(new T.BoxGeometry(...size),pos,c,{rot})
const post=(k,r,h,pos,c)=>k.add(new T.CylinderGeometry(r,r*1.04,h,10),pos,c)
export function pier(){
  return compose(k=>{
    for(let i=0;i<14;i++){
      const z=i*.099-.07
      box(k,[.49,.038,.096],[0,-.006,z],[gold,'#bf803f','#c58a50'][i%3])
      for(const s of [-1,1])post(k,.007,.005,[s*.17,.014,z],brown)
      k.add(new T.CircleGeometry(1,6),[.06*Math.sin(i),.014,z+.026],brown,{rot:[-Math.PI/2,0,0],scale:[.085,.002,1],out:false})
    }
    for(const s of [-1,1]){
      box(k,[.065,.088,1.36],[s*.18,-.063,.58],brown)
      for(const z of [.055,.62,1.2]){
        const x=s*.224
        post(k,.045,.58,[x,-.14,z],oak)
        post(k,.039,.005,[x,.152,z],rope)
        for(let i=0;i<3;i++)k.add(new T.TorusGeometry(.047,.008,5,12),[x,.06+i*.016,z],rope,{rot:[Math.PI/2,0,0],out:false})
        box(k,[.04,.044,.30],[x,-.166,z+(z>1?-.1:.1)],brown,[z>1?.77:-.77,0,0])
      }
    }
    post(k,.027,.53,[-.224,.345,1.2],brown)
    box(k,[.048,.041,.28],[-.224,.56,1.28],oak)
    post(k,.008,.07,[-.224,.51,1.375],brown)
    post(k,.053,.108,[-.224,.422,1.375],'#ffdb85')
    for(const y of [.36,.48])post(k,.064,.02,[-.224,y,1.375],brown)
  })
}

export function skiff(){
  return compose(k=>{
    const w=[.032,.138,.178,.185,.165,.111,.01]
    for(let i=0;i<6;i++){
      const z=(i-2.5)*.132, width=(w[i]+w[i+1])/2
      box(k,[width*1.92,.04,.14],[0,.006,z],brown)
      for(const s of [-1,1]){
        const rot=[0,s*Math.atan2(w[i+1]-w[i],.132),0]
        const length=Math.hypot(.132,w[i+1]-w[i])+.016
        for(let j=0;j<3;j++)box(k,[.023,.055,length],[s*(width+j*.008),.026+j*.044,z], [brown,oak,gold][j],rot)
      }
    }
    for(const z of [-.199,0,.199])box(k,[z===0?.36:.30,.02,.094],[0,.125,z],gold)
  })
}
export function paddle(){
  return compose(k=>{
    box(k,[.515,.016,.016],[.133,0,0],oak)
    box(k,[.14,.018,.065],[.404,0,0],gold)
  })
}

// Shore runs follow the actual carved terrain. Bake all pockets together.
export function bank(runs){
  const rand=mulberry32(4387)
  return compose(k=>{
    const rock=new T.DodecahedronGeometry(1),blade=new T.ConeGeometry(1,1,5)
    const up=new T.Vector3(1,1,1)
    for(const run of runs.filter(r=>r.kind==='lake')){
      for(let i=5;i<run.pts.length-5;i+=26+Math.floor(rand()*29)){
        const p=run.pts[i]
        if(p.n.angleTo(landing)*R<.89||p.n.angleTo(ruins)*R<.94)continue
        const size=.72+rand()*.64, reeds=rand()>.24
        for(let j=-5;j<=5;j++){
          const pt=run.pts[i+j], n=pt.n.clone().addScaledVector(pt.out,-(.02+rand()*.047)/R).normalize()
          const {q}=place(n,0,rand()*6)
          const pos=n.clone().multiplyScalar(Math.max(waterRadius-.035,R+height(n)))
          k.within(new T.Matrix4().compose(pos,q,up),()=>{
            if(Math.abs(j)<=2){
              const w=size*(.196-.047*Math.abs(j))
              k.add(rock,[0,.033,0],j%2?'#999383':'#868276',{scale:[w,w*.76,w*.9]})
              if(!j && size>.9)k.add(rock,[0,w*.69,0],'#93ad51',{scale:[w*.78,w*.23,w*.66]})
              if(Math.abs(j)===2){
                for(let m=0;m<4;m++){
                  const a=m*1.8+i, l=.13+.045*Math.sin(m+i)
                  k.add(blade,[.09*Math.sin(a),.105,.09*Math.cos(a)],m%2?'#85b24c':'#609250',
                    {scale:[.038,l,.025],rot:[.8,a,0],order:'YXZ',out:false})
                }
              }
            }else{
              for(let b=0;b<7;b++){
                const a=(rand()-.5)*1.9,l=.13+rand()*.14
                k.add(blade,[-Math.sin(a)*l*.45,l*.36,rand()*.07],['#75963c','#a8c451','#528041'][b%3],{scale:[.026,l,.016],rot:[0,0,a],out:false})
              }
              if(reeds && (j===4 || (j===-4 && size>1.12))){
                const h=.18+rand()*.15
                post(k,.005,h,[0,h/2,0],'#668048')
                k.add(new T.CapsuleGeometry(.016,.055,2,6),[0,h,0],'#a05d32')
              }
            }
          })
        }
      }
    }
  })
}
