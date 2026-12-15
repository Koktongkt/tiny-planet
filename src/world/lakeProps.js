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
    // Low two-plank bench facing away from the moored boat.
    for(const z of [.215,.439]){
      box(k,[.114,.099,.034],[-.133,.062,z],brown)
    }
    for(const x of [-.17,-.096])box(k,[.071,.028,.304],[x,.112,.327],gold)
    // Lacquered tackle chest with brass latch, woven creel and two floats.
    box(k,[.13,.072,.177],[.145,.05,.392],'#325e5a')
    box(k,[.14,.024,.184],[.145,.096,.392],'#52847b')
    box(k,[.012,.034,.038],[.076,.083,.392],'brass')
    for(const z of [.344,.44])box(k,[.016,.025,.014],[.145,.12,z],brown)
    box(k,[.017,.014,.11],[.145,.136,.392],oak)
    const rim=(r,y,c)=>k.add(new T.TorusGeometry(r,.006,5,12),[-.149,y,.791],c,{rot:[Math.PI/2,0,0]})
    post(k,.066,.105,[-.149,.067,.791],'#c88d48')
    for(let i=0;i<6;i++)rim(.067,.025+i*.018,i%2?rope:gold)
    post(k,.061,.006,[-.149,.12,.791],brown)
    for(const [x,z,c] of [[-.17,.78,'#cc5436'],[-.13,.804,'cream']]){
      post(k,.003,.076,[x,.148,z],oak)
      k.add(new T.SphereGeometry(.015,8,6),[x,.142,z],c,{scale:[1,1.35,1]})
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
    const edge=w.map((x,i)=>new T.Vector2(x,(3-i)*.132))
    const floor=new T.Shape([...edge,...edge.slice().reverse().map(v=>new T.Vector2(-v.x,v.y))])
    k.add(new T.ExtrudeGeometry(floor,{depth:.04,bevelEnabled:false}),[0,-.014,0],brown,{rot:[-Math.PI/2,0,0]})
    for(let i=0;i<6;i++){
      const z=(i-2.5)*.132, width=(w[i]+w[i+1])/2
      for(const s of [-1,1]){
        const rot=[0,s*Math.atan2(w[i+1]-w[i],.132),0]
        const length=Math.hypot(.132,w[i+1]-w[i])+.016
        for(let j=0;j<3;j++)box(k,[.023,.055,length],[s*(width+j*.008),.026+j*.044,z], [brown,oak,gold][j],rot)
      }
    }
    // Close each course across the end grain, following the hull flare.
    for(const end of [-1,1]){
      const width=w[end<0?0:6]
      for(let j=0;j<3;j++){
        box(k,[2*(width+j*.008)+.02,.055,.027],[0,.026+j*.044,end*.396],[brown,oak,gold][j])
      }
      const cap=new T.Shape()
      cap.moveTo(-width-.027,0)
      cap.lineTo(width+.027,0)
      cap.lineTo(w[end<0?1:5]+.024,.152)
      cap.lineTo(-w[end<0?1:5]-.024,.152)
      cap.closePath()
      const deck=new T.ExtrudeGeometry(cap,{depth:.017,bevelEnabled:false})
      k.add(deck,[0,.14,end*.405],'#d29a58',{rot:[-Math.PI/2,0,end<0?Math.PI:0]})
      post(k,.012,.008,[0,.16,end*.335],brown)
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

// Broken ring (B) with a split stele and fallen wave lintel (C).
// All distances are local to the tangent frame of the lake surface.
export function keeperRing(){
  const limestone=['#eadfc5','#d8c9ab','#e4d6b7','#e0cfad']
  return compose(k=>{
    function cut(points,depth,pos,color,rot=[0,0,0]){
      const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
      shape.closePath()
      const geo=new T.ExtrudeGeometry(shape,{depth:depth-.018,bevelSize:.009,bevelThickness:.009,bevelSegments:1})
      geo.translate(0,0,-depth/2+.009)
      k.add(geo,pos,color,{rot})
    }
    const moss=(x,y,z,w)=>k.add(new T.DodecahedronGeometry(1),[x,y,z],'#8da94d',
      {scale:[w,.027,w*.61],out:false})
    const radius=.641, step=Math.PI/7
    const xy=(r,a)=>[r*Math.cos(a),r*Math.sin(a)]
    for(let i=0;i<12;i++){
      const a=1.29+i*step+.026,b=a+step-.052
      const points=[xy(.64,a),xy(.64,(a+b)/2),xy(.64,b)]
      if(i===11)points.push(xy(.585,b-.083),xy(.548,b+.028),xy(.498,b-.05))
      points.push(xy(.456,b),xy(.456,(a+b)/2),xy(.456,a))
      if(!i)points.push(xy(.502,a-.044),xy(.538,a+.057),xy(.592,a-.072))
      // Spill small moss clusters over the bevels at the damp joints.
      if([1,2,4,10].includes(i)){
        for(let j=0;j<4;j++){
          const [x,y]=xy(.615-j*.019,a+.08+.039*Math.sin(j*4))
          moss(x,radius+y,.113,.052-j*.009)
        }
      }
      cut(points,.219+.009*(i%3),[0,radius,0],limestone[i%4])
    }
    for(const s of [-1,1]){
      cut([[-.152,0],[.152,0],[.098,.375],[-.075,.375]],.378,[s*.505,-.044,.006],limestone[1])
      moss(s*.49,.346,.085,.082)
      post(k,.141,.121,[s*.753,.019,-.064],limestone[2])
    }
    for(let j=0;j<3;j++){
      const w=.444-.066*j
      k.add(new T.CylinderGeometry(w,w+.014,.103,8),[0,.002+j*.052,.352-j*.141],
        limestone[(j+1)%4],{scale:[1,1,.53],rot:[0,Math.PI/8,0]})
    }
    for(const [x,z,w] of [[-.76,.31,.13],[.72,.37,.116],[-.54,.54,.077],[.95,-.16,.114]]){
      k.add(new T.CylinderGeometry(w,w+.012,.139,7),[x,-.032,z],limestone[1],{scale:[1,1,.72]})
    }
    for(const a of [1.73,1.84,1.95,2.22,2.32,2.41,2.89]){
      moss(.635*Math.cos(a),radius+.635*Math.sin(a),.091,.098)
    }
    // Broken stair corners at the water line.
    for(const [x,z,angle] of [[-.398,.49,.38],[.438,.426,-.5],[.245,.65,.29]]){
      box(k,[.148,.083,.092],[x,-.043, z],limestone[1],[.12,angle,.19])
    }
    // The twin wave cuts are shallow inlays on both surviving side pieces.
    function wave(length,y,z){
      for(const offset of [0,.034]){
        const path=Array.from({length:13},(_,i)=>new T.Vector3(
          (i/12-.5)*length,y+offset+.015*Math.sin(i*Math.PI/6),z))
        k.add(new T.TubeGeometry(new T.CatmullRomCurve3(path),12,.005,5,false),[0,0,0],'#8f795e',{out:false})
      }
    }
    const transform=(x,y,z,tilt)=>new T.Matrix4().makeRotationZ(tilt).setPosition(x,y,z)
    k.within(transform(-.771,.074,-.061,.108),()=>{
      cut([[-.106,0],[.106,0],[.071,.44],[.022,.417],[-.063,.509]],.163,[0,0,0],limestone[0])
      wave(.167,.284,.082)
      moss(-.045,.489,.024,.042)
    })
    k.within(transform(.838,.204,.039,-.38),()=>{
      cut([[-.235,-.084],[.24,-.084],[.213,.016],[.237,.08],[-.222,.08]],.175,[0,0,0],limestone[2])
      wave(.46,-.016,.088)
      moss(.145,.084,.012,.071)
    })
  })
}
