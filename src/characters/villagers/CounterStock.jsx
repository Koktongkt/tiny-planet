import React,{useMemo} from 'react'
import {useFrame} from '@react-three/fiber'
import {Group,MathUtils,Vector3,TorusGeometry} from 'three'
import {compose,mkOutline} from '../../props/kit.js'
import {fish,prawn,block,rod,cylinder} from '../../props/items/market.js'
import {NPCS} from '../../talk/state.js'
import {actionFrame} from '../../animation/shopActions.js'

const ink=mkOutline(.00145,'#4a3a35')
const cream='#fff1cf',red='#d95d37',gold='#e4ad56',teal='#428886',wood='#744533'
const axis=new Vector3(1,0,0)
const smooth=MathUtils.smoothstep
function model(sea){
 const root=new Group(),items={}
 function item(id,build){
   const obj=compose(build)
   for(const part of obj.children)if(part.userData.outline)part.material=ink
   root.add(obj)
   items[id]=obj
   return obj
 }
 function line(id,color,width){
   return item(id,k=>block(k,[1,width,width],[0,0,0],color,{r:0,out:false}))
 }
 item('rag',k=>{
   block(k,[.061,.012,.048],[0,0,0],cream)
   for(const x of [-.021,.021])block(k,[.006,.013,.049],[x,0,0],teal,{out:false})
 })
 if(sea){
   item('catch',k=>fish(k,0,0,0,.59,'#66a4bc'))
   item('prawn',k=>prawn(k,0,0,.36,0)).scale.setScalar(.63)
   item('needle',k=>rod(k,[0,0,0],[0,.041,0],.006,red))
   // Sliding weighing pan reaches the seller from the back of the dial.
   item('pan',k=>{
     block(k,[.146,.009,.086],[0,0,0],'#b4ced1')
     for(const z of [-.041,.041])block(k,[.145,.009,.006],[0,.005,z],cream)
   })
   line('rail',wood,.009)
   item('scoop',k=>{
     rod(k,[0,0,0],[-.042,0,.02],.014,wood)
     k.ball([.035,.017,.032],[-.056,.004,.025],'#8bb9c6')
     for(let i=0;i<5;i++)k.ball(.011,[-.054+.016*Math.cos(i*3),.022,.024+.014*Math.sin(i*3)],'#ecfdff')
   })
   for(let i=0;i<8;i++)item('ice'+i,k=>block(k,[.012,.012,.012],[0,0,0],i%2?'#c7efff':'#ffffff',{out:false}))
 }else{
   item('reel',k=>{
     cylinder(k,[.025,.035],[0,0,0],teal,{rot:[0,0,Math.PI/2],out:true})
     for(const x of [-.018,.018])cylinder(k,[.034,.007],[x,0,0],gold,{rot:[0,0,Math.PI/2],out:true})
     for(let i=-2;i<=2;i++)cylinder(k,[.026,.003],[i*.006,0,0],cream,{rot:[0,0,Math.PI/2]})
     rod(k,[.026,0,0],[.026,.032,0],.006,wood)
     k.ball(.008,[.034,.032,0],red)
   })
   for(let i=0;i<3;i++)item('bob'+i,k=>{
     k.ball([.015,.024,.015],[0,0,0],i===0?red:i===1?gold:teal)
     cylinder(k,[.0155,.011],[0,0,0],cream)
     rod(k,[0,.02,0],[0,.045,0],.005,wood)
     k.ball(.005,[0,.046,0],red)
   })
   item('grip',k=>{
     rod(k,[-.116,0,0],[.014,0,0],.017,wood,true)
     for(const x of [-.105,-.022,.006])cylinder(k,[.013,.009],[x,0,0],gold,{rot:[0,0,Math.PI/2]})
     cylinder(k,[.023,.017],[-.034,-.022,0],teal,{rot:[Math.PI/2,0,0],out:true})
     k.add(new TorusGeometry(.015,.003,5,12),[-.034,-.022,-.011],gold)
   })
   for(let i=0;i<6;i++)line('cane'+i,i%2?'#a96e32':'#d89d48',.009-i*.0008)
   line('thread',cream,.0025)
   line('slack',cream,.0025)
   item('knot',k=>k.add(new TorusGeometry(.012,.0025,5,12),[0,0,0],gold))
 }
 // Only the small working stock is handled. Cover the main ice
 // display when Mio walks home, leaving the front signage intact.
 const cover=sea?compose(k=>{
   for(const x of [-.257,0,.257]){
     block(k,[.257,.138,.346],[x,.294,.096],'#508989',{rot:[.145,0,0]})
     for(const dx of [-.097,.097])block(k,[.015,.142,.349],[x+dx,.295,.096],cream,{rot:[.145,0,0],out:false})
   }
 }):null
 if(cover)root.add(cover)
 const a=new Vector3(),b=new Vector3(),v=new Vector3(),mid=new Vector3(),p=new Vector3(),q=new Vector3()
 function span(obj,start,end){
   obj.position.lerpVectors(start,end,.5)
   obj.scale.x=v.subVectors(end,start).length()
   obj.quaternion.setFromUnitVectors(axis,v.normalize())
   obj.visible=true
 }
 const idle={name:'',u:0,reach:0,lift:0,focus:0,beat:0,stroke:0}
 function update(st){
   const closed=!!st?.shopClosed
   if(cover)cover.visible=closed
   if(sea){
     items.catch.visible=items.prawn.visible=!closed
   }else{
     root.visible=!closed
     if(closed)return
   }
   const rig=st?.quayRig
   const {name,u,lift,focus,beat,stroke,reach}=rig&&st.shop&&!st.hobby&&st.quayJob&&!st.talking&&st.move<=.12&&st.act==='look'? actionFrame(st.shop,st.lessMotion):idle
   const {rag}=items
   const hold=smooth(reach,.65,1)
   if(reach){
     const {B,S}=rig
     root.worldToLocal(B.foR.localToWorld(a.subVectors(S.hdR,S.elR)))
     root.worldToLocal(B.foL.localToWorld(b.subVectors(S.hdL,S.elL)))
     mid.lerpVectors(a,b,.5)
   }
   rag.visible=name==='wipe'||name==='polish'
   if(rag.visible){
     rag.position.copy(a);rag.position.y-=.015
     rag.scale.setScalar(hold)
   }
   if(sea){
     const {needle,pan,rail,scoop}=items
     const weigh=name==='weigh'
     const load=weigh?focus:0
     needle.position.set(.221,.366,-.057)
     needle.rotation.z=.46-load*(1.27+.17*stroke)
     pan.visible=rail.visible=weigh&&lift>.01
     if(pan.visible){
       pan.position.set(.21-.155*lift,.273-.005*load,-.153-.11*lift)
       pan.scale.setScalar(lift)
       span(rail,p.set(.222,.271,-.15),pan.position)
     }
     const f=items.catch
     f.position.set(-.024,.26,-.233)
     f.rotation.set(0,0,0)
     if(name==='present'||weigh){
       f.position.lerp(mid,hold)
       f.position.y+=.006*hold
       f.rotation.z=.12*beat*lift
       if(weigh)f.position.lerp(p.copy(pan.position).add(v.set(0,.039,0)),load)
     }
     const tidy=name==='arrange'||name==='pack'||name==='rain'
     items.prawn.position.set(.091,.249,-.201)
     if(tidy){
       f.position.lerp(b,hold);f.rotation.y=.48*stroke*lift
       items.prawn.position.lerp(a,hold)
     }
     if(name==='wipe'||name==='ice'){
       f.position.x-=.067*reach
       f.position.z+=.039*reach
     }
     if(!closed)f.visible=st?.hobby?.pose!=='slippery'
     if(name==='shoo')f.position.z-=.022*reach
     scoop.visible=name==='ice'&&hold>0
     if(scoop.visible){
       scoop.scale.setScalar(hold)
       scoop.position.copy(a);scoop.rotation.z=.97*focus
     }
     for(let i=0;i<8;i++){
       const chip=items['ice'+i]
       chip.visible=scoop.visible&&focus>.25&&!st.lessMotion
       if(chip.visible){
         const d=(u*6+i*.13)%1
         chip.position.copy(a)
         chip.position.x+=-.048+.04*Math.sin(i*3)*d
         chip.position.z+=.028+.137*d
         chip.position.y+=.032*Math.sin(d*Math.PI)-.068*d*d
         chip.rotation.z=i+d*5
         chip.scale.setScalar(focus*Math.sin(d*Math.PI))
       }
     }
   }else{
     const {reel,grip,thread,slack,knot}=items
     const winding=name==='wind',tying=name==='tie',rodTest=name==='rod'
     reel.position.set(-.118,.269,-.285)
     reel.rotation.x=winding?u*8*Math.PI:0
     if(winding||name==='polish')reel.position.lerp(mid,hold)
     for(let i=0;i<3;i++){
       const bob=items['bob'+i]
       bob.position.set(.063+.033*i,.258,-.285)
       bob.rotation.z=0
       if(!i)bob.visible=st?.hobby?.pose!=='hooked' // it is in his cap
       if(!i&&(name==='float'||name==='sort'||name==='rain'||name==='pack')){
         bob.position.lerp(a,hold);bob.position.y+=.018*hold
         bob.rotation.z=.47*beat*lift
       }
     }
     grip.position.set(-.043,.278,-.205)
     const angle=rodTest?.33*beat*lift:0
     const sideRod=rodTest&&st.quayJob==='marketSide'
     const length=sideRod?smooth(reach,.12,.79):1
     grip.scale.setScalar(length)
     if(sideRod){
       // Anchor the tackle to his first hand while the other closes around it.
       grip.position.copy(a).lerp(mid,hold)
       grip.position.x-=.025*hold
     }else if(rodTest){
       grip.position.lerp(mid,hold);grip.position.x-=.025*hold
     }
     grip.rotation.z=angle
     p.copy(grip.position)
     for(let i=0;i<6;i++){
       const bend=angle+(rodTest?.095*i*stroke*lift:0)
       q.copy(p);q.x+=length*.048*Math.cos(bend);q.y+=length*.048*Math.sin(bend)
       span(items['cane'+i],p,q);p.copy(q)
     }
     thread.visible=slack.visible=knot.visible=false
     if((rodTest&&length>.25)||tying||winding){
       if(rodTest){a.copy(p);b.copy(grip.position)}
       if(winding)b.copy(reel.position)
       mid.lerpVectors(a,b,.5);mid.y-=rodTest?.025+.022*lift:tying?.034*(1-focus):.01
       if(rodTest||hold>.1){span(thread,a,mid);span(slack,mid,b)}
       if(tying){knot.visible=true;knot.position.copy(mid);knot.scale.setScalar(hold*(1-.7*focus))}
     }
   }
 }
 update()
 return {root,update}
}

export default function CounterStock({sea,state}){
 const stock=useMemo(()=>model(sea),[sea])
 useFrame(()=>stock.update(state??NPCS.find(o=>o.key===(sea?'mio':'nagi'))?.st))
 return <primitive object={stock.root}/>
}
