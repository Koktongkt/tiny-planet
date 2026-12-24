import React,{useLayoutEffect,useMemo,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas,useFrame} from '@react-three/fiber'
import {Group,Vector3} from 'three'
import {T} from '../src/common.jsx'
import {ChibiHer} from '../src/characters/player/ChibiHer.jsx'
import {artBank} from '../src/collections/fieldArt.js'
import {fields} from '../src/collections/fieldSet.js'
import {studies} from '../src/collections/finds.js'
import {satchelController} from '../src/collections/satchel.js'
import {toolRack} from '../src/collections/gatherTools.js'
import {lead} from '../src/collections/gaze.js'
import {POSES} from '../src/act.js'
import {cloudSheep} from '../src/meadow/cloudSheep.js'
import {bindSheep} from '../src/meadow/cloudMotion.js'
import {careProps,careAnimation,playerPose,reachCare,hideProps} from '../src/meadow/cloudCare.js'
import {makeProp} from '../src/props/kit.js'
import '../src/props/items/beefarm.js'
T.sun.set(.52,.76,.68).normalize()
const $=s=>document.querySelector(s), items=$('#items'),mode=$('#mode'),slider=$('input'),stage=$('#stage')
const pages=[
 ['D13 · Ground & petals',{
 mushroom:'Turn the cap gently before lifting it free.',flower:'Lean the stem sideways, then bring the petals up to her face.',shell:'Turn the shell over and sweep a thumb across it.',acorn:'Pinch a small find between her fingertips.',firefly:'Cup both hands around the light.'}],
 ['D14 · Plants & fruit',{
 berries:'Hold the bush steady while pulling a cluster free.',herbs:'Support the leaves and separate a sprig.',persimmon:'Roll a fallen fruit into the palm.',ginger:'Rock the root loose and pull upward.',bamboo_shoot:'Separate a spring pea pod at the terraces.',rice:'Gather the rice in one hand and cut across the stems.',wheat:'Sweep the sickle across the wheat.',bamboo:'Gather loose rice straw between both hands.',reed:'Hold the reeds while cutting through the stems.',lotus:'Skim the bloom from the surface.'}],
 ['D15 · Weight, tools & care',{
 wood:'Balance the forked branch across both hands.',driftwood:'Turn the long piece clear of her coat.',stone:'Lift with both hands and lean into the weight.',crystal:'Keep the free hand near the seam as the pick comes down.',water:'Tip the flask at the spring and bring it upright.',relic_tile:'Loosen the tile, then wipe soil off the face.',clay:'Slide a trowel under the clay and lift it with the other hand.',honey:'Keep the jar upright between both palms.',wool:'Brush the fleece, then carry the tuft to the satchel.'}]]
for(const [name,entries] of pages){
 const g=document.createElement('optgroup');g.label=name;items.append(g)
 for(const id of Object.keys(entries))g.append(new Option(({wool:'Brush a sheep',honey:'Honey jar',bamboo:'Rice straw'})[id]||fields[id]?.name||studies[id][2],id))
}
let playing=true,ratio=0,angle=-1.03,compare=false,cycle=0,manual=false,action,view=0
const bank=artBank(), root=createRoot($('#canvas'))
function play(v){playing=v;$('#play').textContent=v?'Pause':'Play'}
function seek(v){play(false);manual=true;ratio=v}
slider.oninput=()=>seek(+slider.value/1000)
$('#play').onclick=()=>{if(!playing&&ratio>=1)restart();play(!playing)}
function restart(){ratio=0;cycle++;manual=false}
$('#jumps').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
 if(!action)return
 const p=action.plan
 seek(p?(lead+p.duration*[p.contact*.6,p.contact,(p.contact+p.carry)/2,(p.carry+p.stow)/2,p.stow+(p.deposit-p.stow)*.68][i])/action.duration:[.08,.28,.61,.81,.91][i])
})
function next(d){items.selectedIndex=(items.selectedIndex+d+items.length)%items.length;refresh()}
$('#prev').onclick=()=>next(-1)
$('#next').onclick=()=>next(1)
$('#compare').onclick=()=>{compare=!compare;refresh()}
$('#view').onclick=()=>{view=(view+1)%4;angle=[-1.03,-1.57,0,1.2][view];$('#angle').textContent=['Three-quarter','Profile','Front','Reverse'][view]}
let drag=null
const scene=$('#scene')
scene.onpointerdown=e=>{drag=e.clientX;scene.setPointerCapture(e.pointerId)}
scene.onpointermove=e=>{if(drag!=null){angle+=(e.clientX-drag)*.012;drag=e.clientX;$('#angle').textContent='Free view'}}
scene.onlostpointercapture=()=>{drag=null}
function Clock({wool}){
 useFrame(({camera,size},dt)=>{
  if(!action)return
  const dur=action.duration
  if(playing){
   ratio+=Math.min(dt,.075)*Number($('#speed').value)/dur
   if(ratio>1+.42/dur)restart()
  }
  const at=Math.min(1,ratio)
  slider.value=at*1000
  $('output').textContent=(at*dur).toFixed(2)+' / '+dur.toFixed(2)+' s'
  camera.zoom=Math.min(size.width/(compare?1.41:wool?.91:.71),size.height/(wool?.78:.655))
  camera.lookAt(0,.207,0);camera.updateProjectionMatrix()
 },-4)
 return null
}
function Grass(){
 return <group scale={compare?.833:1}>
  <mesh position-y={-.042}><cylinderGeometry args={[.4,.37,.081,80]}/><meshStandardMaterial color="#9dbe65"/></mesh>
  <mesh position-y={-.059}><cylinderGeometry args={[.394,.367,.073,80]}/><meshStandardMaterial color="#b28650"/></mesh>
  {Array.from({length:38},(_,i)=>{
   const a=i*2.4,r=.26+.119*(i%5)/5
   return <mesh key={i} position={[Math.sin(a)*r,.001,Math.cos(a)*r]} rotation-x={-Math.PI/2} scale={[1,.5,1]}><circleGeometry args={[.009+.004*(i%4),9]}/><meshBasicMaterial color={['#b4d46c','#93b65a','#cae179'][i%3]}/></mesh>
  })}
  <mesh rotation-x={-Math.PI/2} position-y={.002} scale={[1,.67,1]}><circleGeometry args={[.117,48]}/><meshBasicMaterial transparent opacity={.23} color="#344326"/></mesh>
 </group>
}
// Keep fingertips at the same landmark on both sides even when the original
// animation reached for the item earlier. Only the reference clock is remapped.
function alignedTime(u,reference,current){
 if(!current?.plan)return u*reference.duration
 const elapsed=u*current.duration
 if(elapsed<=lead)return elapsed
 let start=lead,prior=lead
 for(const key of ['contact','carry','stow','deposit','end']){
  const end=key==='end'?current.duration:lead+current.plan[key]*current.plan.duration
  const next=key==='end'?reference.duration:lead+reference.plan[key]*reference.plan.duration
  if(elapsed<=end)return prior+(next-prior)*(elapsed-start)/(end-start)
  start=end;prior=next
 }
 return reference.duration
}
function Sample({id,old}){
 const rig=useRef(),turn=useRef()
 const data=useMemo(()=>{
  const st={seed:0,phase:0,t:0,move:0,wave:0,look:0,force:true,act:'pick',ownAct:true}
  const tools=toolRack(), prop=new Group(),begin=satchelController()
  if(id==='wool'){
   const sheep=cloudSheep(),pose=bindSheep(sheep),props=careProps()
   const job={t:0,kind:'brush',dur:3.8,contact:new Vector3()}
   sheep.position.set(0,0,.297);sheep.rotation.y=Math.PI/2
   prop.add(sheep)
   st.act='cloudCare';st.actDur=job.dur;st.actItem='brush'
   st.cloudReach=(B,S,w)=>{job.bag=st.life?.R?.bag;reachCare(job,B,S,w)}
   return {prop,st,tools,pose,props,sheep,job}
  }
  const art=id==='honey'?{find:makeProp('honey-jar'),base:new Group()}:bank.borrow(id)
  prop.add(art.find);prop.position.set(0,id==='honey'?.11:0,id==='berries'||id==='bamboo'?.245:.205)
  art.base.position.z=prop.position.z
  return {st,tools,prop,base:art.base,begin}
 },[id])
 useLayoutEffect(()=>{
  const {prop,tools,base,st,job}=data
  if(job){
   POSES.cloudCare=playerPose
   action={duration:job.dur}
   return ()=>{hideProps(data.props);delete POSES.cloudCare}
  }
  data.start=()=>{
   data.a?.cancel()
   prop.visible=true
   data.cycle=cycle
   data.opts={tools,base,baseline:old,first:mode.value==='first',repeat:mode.value==='repeat',preview:false}
   data.a=data.begin({item:id},prop,rig.current,fields[id]?.pose,()=>{
    if(!old)stage.dataset.deposits=String(Number(stage.dataset.deposits||0)+1)
   },data.opts)
   st.quayPose=data.a.pose
   if(!old){
    action=data.a
    $('#note').textContent=(compare?'Aligned by pickup phase.   ':'D16   ·   ')+(action.plan.first?'An extra moment to examine the find before stowing.':action.plan.repeat?'Shorter reach and lift for the same nearby find.':mode.value==='repeat'?'Full timing retained for tools and two-handed pickups.':'Try First discovery or Nearby repeat to compare the timing.')
   }
  }
  data.start()
  return ()=>{data.a.cancel();tools.dispose()}
 },[data,id,old])
 useFrame(()=>{
  turn.current.rotation.y=angle
  const {job,st}=data
  const u=Math.min(1,ratio)
  if(job){
   st.t=job.t=st.actT=u*job.dur
   st.actW=Math.min(1,u/.16,(1-u)/.22)
   data.pose('idle',job.t,job.t)
   careAnimation(job,data.sheep,data.props)
   stage.textContent=job.transfer>=1?'Recover':job.transfer?'Stow':'Brush'
   stage.dataset.stored=String(!!job.stored)
  }else{
   if(data.cycle!==cycle)data.start()
   const a=data.a
   data.opts.preview=manual
   st.t=a.elapsed=old?alignedTime(u,a,action):u*a.duration
   a.sampleAction(st)
   if(!old)stage.textContent=a.frame.phase||'reach'
  }
 },-2)
 return <group position-x={compare?(old?-.35:.35):0}><group ref={turn}>
  <group position-z={id==='wool'?-.13:-.067}>
   <group ref={rig}><ChibiHer st={data.st}/></group>
   <primitive object={data.prop}/>
   {data.base&&<primitive object={data.base}/>}
   {id==='honey'&&<mesh position={[0,.055,.205]}><cylinderGeometry args={[.085,.09,.11,20]}/><meshStandardMaterial color="#bf8643"/></mesh>}
  </group><Grass/>
 </group></group>
}
function refresh(){
 const id=items.value,wool=id==='wool'
 if(wool||id==='honey'||id==='water')compare=false
 const labels=wool?['Reach','Brush','Stroke','Tuft','Satchel']:['Reach','Contact','Lift','Look','Satchel']
 $('#jumps').querySelectorAll('button').forEach((b,i)=>{b.textContent=labels[i]})
 mode.disabled=wool
 $('#compare').disabled=wool||id==='honey'||id==='water'
 $('#compare').classList.toggle('on',compare)
 $('#labels').innerHTML=compare?'<span>Earlier pickup</span><span>Milestone D</span>':''
 const page=pages.find(([,p])=>id in p)
 $('#desc').textContent=page[0]+'   ·   '+page[1][id]
 $('#note').textContent=wool?'Sheep care keeps its full brushing time.':''
 stage.dataset.deposits='0';stage.dataset.stored='false'
 restart();play(true);action=null
 root.render(<Canvas orthographic dpr={[1,2]} gl={{antialias:true,toneMapping:0}} camera={{position:[0,1.03,3],near:.01,far:10}}>
  <ambientLight intensity={1.6}/><directionalLight position={[2,4,5]} intensity={2.05}/>
  <Clock wool={wool}/>
  {compare&&<Sample key={'old'+id} id={id} old/>}
  <Sample key={id+mode.value+compare} id={id}/>
 </Canvas>)
}
items.value='wool'
items.onchange=mode.onchange=refresh
refresh()
