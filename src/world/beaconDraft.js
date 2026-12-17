import * as T from 'three'
import {compose} from '../props/kit.js'
const red='#cf4836', ink='#344c58',sea='#278688',gold='#e4a143',cream='#fff3d9',rock='#aba49b'
export function beaconDraft(){return compose(k=>{
 const disk=(r,y,h,c,o)=>k.pill([r,h],[0,y,0],c,o)
 const repeat=(count,fn)=>{for(let i=0;i<count;i++)k.within(new T.Matrix4().makeRotationY(i*2*Math.PI/count),()=>fn(i))}
 disk(.385,-.036,.226,rock)
 for(let j=0;j<2;j++)k.within(new T.Matrix4().makeRotationY(j*.19),()=>repeat(18,i=>k.box([.131,.072,.065],[0,.014+j*.074,.366],['#baaa92','#c9bba4','#b0a394','#d7c5ac'][(i+j)%4],{r:.009,seg:1})))
 disk(.402,.14,.052,'#e2ceb0')
 let y=.16,r=.336
 for(const [h,c] of [[.42,cream],[.218,red],[.303,cream],[.21,red],[.105,cream]]){
 const t=r-h*.088
 k.add(new T.CylinderGeometry(t,r,h,36),[0,y+h/2,0],c,{shade:.055,out:c===cream});y+=h;r=t}
 disk(.264,1.394,.082,ink);disk(.324,1.446,.049,ink);disk(.325,1.475,.018,gold)
 repeat(14,()=>k.pill([.009,.166],[0,1.56,.3],ink,{out:false,seg:8}))
 for(const h of [1.546,1.644]) k.ring(.302,.011,[0,h,0],ink,{rot:[Math.PI/2,0,0],out:false})
 disk(.19,1.517,.076,ink);disk(.164,1.675,.256,'#ffda76',{glow:true})
 repeat(8,()=>{k.pill([.012,.268],[0,1.674,.173],ink,{seg:8}); k.box([.022,.183,.008],[.041,1.674,.157],'#fff1bf',{out:false,glow:true,rot:[0,.25,0]})})
 disk(.202,1.8,.038,ink);disk(.244,1.832,.051,red)
 const points=[[.233,1.85],[.212,1.9],[.174,1.948],[.119,1.984],[.045,2.011],[0,2.012]]
 k.add(new T.LatheGeometry(points.map(v=>new T.Vector2(...v)),32),[0,0,0],red)
 repeat(8,()=>k.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.slice(0,-1).map(([z,y])=>new T.Vector3(0,y,z))),10,.004,5),[0,0,0],'#a23828',{out:false}))
 disk(.03,2.029,.074,ink);k.ball(.041,[0,2.078,0],gold)
 const arch=(w,h,z,c)=>{const s=new T.Shape();s.moveTo(-w,.14);s.lineTo(w,.14);s.lineTo(w,h);s.absarc(0,h,w,0,Math.PI,false);s.closePath();k.add(new T.ExtrudeGeometry(s,{depth:.022,bevelEnabled:true,bevelSegments:2,bevelSize:.004,bevelThickness:.004}),[0,0,z],c)}
 arch(.129,.375,.303,'#ae8c65');arch(.113,.375,.326,cream);arch(.095,.375,.349,sea)
 for(let i=-2;i<=2;i++)k.box([.004,.206,.006],[i*.034,.277,.375],'#185e60',{out:false})
 k.ball(.016,[.059,.284,.385],gold)
 for(let i=0;i<3;i++)k.box([.272+i*.038,.067,.116],[0,.142-i*.052,.416+.087*i],i===0?'#d4c2a5':'#bba893',{seg:1})
 const port=(y,z,r)=>{k.ball([r,r,.021],[0,y,z],ink);k.ring(r,.011,[0,y,z+.013],gold)
 for(let a of [0,Math.PI/2])k.box([.008,r*1.85,.01],[0,y,z+.022],cream,{out:false,rot:[0,0,a]})}
 port(.406,.369,.029)
 repeat(4,()=>port(.95,.269,.069))
 for(let i of [-1,1])k.within(new T.Matrix4().makeRotationY(i*.57),()=>{
 k.box([.032,.089,.064],[0,.384,.333],ink)
 k.pill([.032,.074],[0,.372,.376],'#ffd477',{glow:true})
 for(let y of [.332,.414]) k.pill([.039,.021],[0,y,.376],ink)
 })
})}
