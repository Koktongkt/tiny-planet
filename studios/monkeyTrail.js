// Isolated motion course. Each branch top and trunk radius is shared by
// the model targets and the scenery. No world spawns or game clock changes.
import * as T from 'three'
import {branchRoute} from '../src/world/monkeyBranches.js'
import {forestMonkey} from '../src/world/forestMonkey.js'
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(1280,720)
document.getElementById("stage").append(renderer.domElement)
const scene=new T.Scene(),cam=new T.OrthographicCamera(-.37,.37,.208,-.208,.1,12)
scene.background=new T.Color('#fff1cf')
scene.fog=new T.FogExp2('#fff3d8',.102)
const sun=new T.DirectionalLight(0xfff3dd,2.08)
sun.position.set(-2,5,4)
scene.add(sun,new T.HemisphereLight(0xfffbf6,0xffdfcd,1.45))
const {sin,cos,PI}=Math
const models=['capuchin','silver'].map(forestMonkey)
for(const m of models)scene.add(m.root)
const groups=Array.from({length:4},()=>new T.Group())
scene.add(...groups)
const ball=new T.SphereGeometry(1,14,10),cube=new T.BoxGeometry(1,1,1)
function add(g,geo,c,x,y,z,a=1,b=1,d=1){
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color:c}))
  mesh.position.set(x,y,z);mesh.scale.set(a,b,d);g.add(mesh)
  return mesh
}
function log(g,x,y,z,len,r,axis){
  const m=add(g,new T.CylinderGeometry(r,r,len,32),'#a46540',x,y,z)
  if(axis==='x')m.rotation.z=PI/2
  if(axis==='z')m.rotation.x=PI/2
  for(let i=0;i<8;i++){
    const a=i*2.4
    const knot=add(m,ball,i%2?'#80503a':'#bb8050',r*.97*cos(a),len*(i/9-.4),r*.97*sin(a),r*.07,len*.056,r*.07)
    knot.rotation.y=-a
  }
}
for(let i=-10;i<=10;i++){
  const x=i*.245,z=-.53-.2*cos(i*4)
  log(scene,x,.23,z,2,.04+.025*sin(i*2),'y')
  for(let j=0;j<4;j++)add(scene,ball,['#8fa860','#bac970','#c3d77e','#a4bb6a'][j],x+.07*sin(i+j),j===0?-.08:.33+.28*sin(i*6+j)+.2*j,z+.05,.22,.17,.22)
}
const [ground,trunk,leap,hang]=groups
add(ground,cube,'#bad579',0,-.05,0,5,.1,3)
for(let i=0;i<85;i++){
  const x=i*.047-2
  add(ground,ball,i%2?'#96ba61':'#dae788',x,.001,.18*cos(i*5),.018,.001,.008)
  if(i%2===0)add(ground,ball,i%4?'#9bb849':'#c3dc63',x,.02,-.25+.04*sin(i),.073,.05,.064)
  if(i%6===0)add(ground,ball,'#ffecab',x,.065,-.25+.04*sin(i),.013,.016,.013)
}
const radius=.09,reach=.09
log(trunk,reach+radius,.35,0,1.9,radius,'y')
const gap=.26,thick=.084,edge=gap/2+.077
const arcs=models.map((m,i)=>{
  const route=branchRoute(),a=new T.Vector3(-edge,0,0),b=new T.Vector3(edge,0,0)
  route.reserve(m,a)
  return route.leap(m,a,b,i?.119:.142)
})
for(const side of [-1,1]){
  const x=side*(gap/2+.33)
  log(leap,x,-thick,0,.66,thick,'x')
  log(leap,x+side*.174,.1,0,1.4,.076,'y')
}
log(hang,0,.209,reach,.8,.014,'x')
for(const s of [-1,1])log(hang,s*.36,.16,reach,1,.036,'y')
const title=document.createElement('canvas')
title.width=1280;title.height=720
const ctx=title.getContext('2d')
const label=new T.CanvasTexture(title)
label.colorSpace=T.SRGBColorSpace
const overlay=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2)
flat.position.z=1
overlay.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:label,transparent:true,depthTest:false})))
let last=''
function caption(text){
  if(text===last)return
  last=text
  ctx.clearRect(0,0,1280,720)
  ctx.fillStyle='#fff9e9'
  ctx.beginPath();ctx.roundRect(34,30,ctx.measureText(text).width+66,58,29);ctx.fill()
  ctx.fillStyle='#533d2f';ctx.font='bold 26px sans-serif'
  ctx.fillText(text,62,68);label.needsUpdate=true
}
ctx.font='bold 26px sans-serif'
renderer.autoClear=false
function view(x,y,z,a,el,width){
  cam.position.set(x+3*sin(a),y+el,z+3*cos(a))
  cam.lookAt(x,y,z)
  cam.left=-width/2;cam.right=width/2;cam.top=width*9/32;cam.bottom=-cam.top
  cam.updateProjectionMatrix()
}
const smooth=u=>T.MathUtils.smoothstep(u,0,1)
export function draw(t,id=0){
  const m=models[id],o=m.root
  models.forEach((a,i)=>a.root.visible=i===id)
  const stage=t<5?0:t<9?1:t<13?2:3
  groups.forEach((g,i)=>g.visible=i===stage)
  o.rotation.set(0,PI/2,0);o.position.set(0,0,0)
  const shadow=o.getObjectByName('ground')
  shadow.visible=stage===0
  let text
  if(stage===0){
    const running=t>=3.2
    const speed=(running?.61:.265)*(id?.81:1)
    const u=running?t-3.2:t,d=speed*u
    const angle=running?0:.95*Math.max(0,1-u/2)
    const r=speed*2/.95
    const x=running?d-.48:r*(sin(.95)-sin(angle))+speed*Math.max(0,u-2)-.46,z=running?0:r*(cos(angle)-1)
    o.position.set(x,0,z)
    o.rotation.y-=angle
    const hop=running?Math.max(0,Math.min(1,(u-.72)/.39)):0
    o.position.y=4*hop*(1-hop)*.066
    shadow.position.y=.55-o.position.y*1000
    m.move(t,{mode:running?'run':'walk',distance:d*1000,turn:-angle,hop:sin(PI*hop)})
    view(x,.095+.037*sin(PI*hop),z,running?.27:.47,.57,running?.72:.64)
    text=running?'Run & hop':'Walk & turn'
  }else if(stage===1){
    const u=(t-5)/4,d=(id?.32:.41)*sin(PI*u)**2
    o.position.y=d
    m.move(t,{mode:'climb',distance:d*1000,reach:reach*1000,radius:radius*1000})
    view(.025,d+.071,0,.26,.23,.84)
    text=u<.5?'Climb':'Descend'
  }else if(stage===2){
    const u=t-9,f=(u-1.55)/.68,p=Math.max(0,Math.min(1,f))
    arcs[id].sample(u-1.55,o.position)
    const x=f<0?-edge-.096*(1-smooth(u/1.34)):f>1?edge+.096*smooth((u-2.5)/1.38):edge*(2*p-1)
    o.position.x=x
    const jump=u>1.27&&u<2.55
    const load=f<0?smooth((u-1.27)/.17)*(1-smooth((u-1.44)/.11)):smooth((u-2.23)/.09)*(1-smooth((u-2.32)/.23))
    m.move(t,{mode:jump?'jump':'balance',extension:smooth((u-1.27)/.25)*(1-smooth((u-2.27)/.28)),phase:p,distance:1000*(x+(x<0?edge:-edge)),load})
    view(x*.88,.14+.057*sin(PI*p),0,.56-.39*sin(PI*p),.63,.88)
    text=jump?'Branch leap':'Balance'
  }else{
    o.rotation.y=0
    m.move(t,{mode:'hang',reach:reach*1000})
    view(0,.092,0,.34*sin(t*2),.12,.7)
    text='Two-hand hang'
  }
  caption((id?'D   /   Silver':'B   /   Capuchin')+'     ·     '+text)
  renderer.clear();renderer.render(scene,cam);renderer.render(overlay,flat)
  return renderer.domElement
}
window.draw=draw
function playback(){
  const byId=id=>document.getElementById(id)
  const seek=byId('seek'),play=byId('play'),speed=byId('speed')
  let time=0,previous=performance.now(),running=true
  function pause(value){
    running=!value
    play.textContent=value?'Play':'Pause'
  }
  function update(t){
    time=(t+30)%30
    seek.value=time
    const i=Math.floor(time/15)
    draw(time%15,i)
    byId('clock').textContent=time.toFixed(2)+' s'
    byId('switch').textContent=i?'See Capuchin':'See Silver'
  }
  play.onclick=()=>pause(running)
  seek.oninput=()=>{pause(true);update(+seek.value)}
  byId('switch').onclick=()=>update(time+15)
  for(const b of document.querySelectorAll('[data-at]'))b.onclick=()=>update(+b.dataset.at+(time>=15?15:0))
  for(const b of document.querySelectorAll('[data-frame]'))b.onclick=()=>{pause(true);update(time+Number(b.dataset.frame)/24)}
  renderer.setAnimationLoop(()=>{
    const now=performance.now()
    if(running)update(time+Math.min(.125,(now-previous)/1000)*Number(speed.value))
    previous=now
  })
}
if(location.search==='?capture')draw(0)
else playback()
