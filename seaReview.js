/* global document, devicePixelRatio, innerWidth, innerHeight, performance, requestAnimationFrame, onresize:writable, window */
import {createElement} from 'react'
import {createRoot} from 'react-dom/client'
import {Stick,PAD,TOUCH} from './src/touch.jsx'
import './src/ui/glass/glass.css'
import * as T from 'three'
import {voyage,docks,normal,project} from './src/world/seaHelm.js'
import {east,markers,beacon,skerries,stalls,cottages} from './src/world/harbourPlan.js'
import {R,height} from './src/world.js'
import {tideSanctuary,sanctuary} from './src/world/tideSanctuary.js'
import {lighthouse} from './src/world/lighthouse.js'
import {fishingBoat,channelMarker,cabinPanes} from './src/world/fishingFleet.js'
import {coastalWood} from './src/world/coastalWood.js'
import {advanceSea,followWave,swell,waveHeight} from './src/world/harbourSwell.js'
import {makeProp} from './src/props/kit.js'
import {buildHouse} from './src/props/houses/buildHouse.js'
import {harbourStyles} from './src/props/houses/harbour.js'
import './src/props/items/market.js'
const $=id=>document.getElementById(id),V=T.Vector3,pi=Math.PI,{sin,cos,atan2}=Math
const r=new T.WebGLRenderer({canvas:$('world'),antialias:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.03,65)
scene.background=new T.Color(0xc5e6e8);scene.fog=new T.FogExp2(0xc5e6e8,.055)
onresize=()=>{r.setPixelRatio(Math.min(devicePixelRatio,1.65));r.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};onresize()
let sun=new T.DirectionalLight(0xffebce,2.15)
sun.position.copy(east.n).addScaledVector(east.side,-.75).addScaledVector(east.fwd,.35);scene.add(sun,new T.AmbientLight(0xfff6e3,1.48))
const sea=R-.25
function place(obj,n,fwd,h,scale=1){
 const z=fwd.clone().projectOnPlane(n).normalize(),x=n.clone().cross(z)
 obj.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,n,z))
 obj.position.copy(n).multiplyScalar(h);obj.scale.setScalar(scale);scene.add(obj);return obj
}
function fixed(obj,a,h=R+height(a.n),scale=1){return place(obj,a.n,a.fwd,h,scale)}
scene.add(coastalWood())
fixed(lighthouse(),beacon,undefined,.91);fixed(tideSanctuary(),sanctuary,sea)
cottages.forEach((a,i)=>fixed(buildHouse(harbourStyles[i],{scale:1.04}),a))
stalls.forEach((a,i)=>fixed(makeProp(i?'market-day-catch':'market-harbour-supplies',{lit:true,quayside:true}),a,R+east.level,i?.83:.72))
skerries.forEach(({n,s},i)=>place(new T.Mesh(new T.DodecahedronGeometry(s),new T.MeshStandardMaterial({color:i%2?0x939b9b:0xb7b9ad,flatShading:true})),n,east.fwd,sea+.025))
const buoys=markers.map((a,i)=>fixed(channelMarker(i?'#288682':'#d6533f'),a,sea))
const land=new T.PlaneGeometry(1,1,190,98),pos=land.attributes.position,colors=[]
for(let i=0;i<pos.count;i++){
 const n=normal(pos.getX(i)*22,1.5-pos.getY(i)*11),h=height(n)
 const c=new T.Color(h<-.10?0xcabc90:h<-.02?0xb2c872:0x89b760)
 colors.push(c.r,c.g,c.b);n.multiplyScalar(R+h-.012);pos.setXYZ(i,n.x,n.y,n.z)
}
land.setAttribute('color',new T.Float32BufferAttribute(colors,3));land.computeVertexNormals()
scene.add(new T.Mesh(land,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true})))
const ocean=new T.Mesh(new T.SphereGeometry(sea,256,180),new T.ShaderMaterial({
 uniforms:{t:{value:0},side:{value:east.side},axis:{value:east.fwd}},
 vertexShader:'varying vec2 p;uniform vec3 side,axis;void main(){p=vec2(dot(position,side),dot(position,axis));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 p;uniform float t;
 float rand(vec2 p){return fract(sin(dot(mod(p,50.),vec2(14.12,47.31)))*4171.93);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);}
 void main(){float a=noise(p*vec2(3.,14.)+vec2(t*.36,t*1.27));float b=noise(p*vec2(7.,31.)+vec2(-t*.3,t*1.6)+a);
 vec3 c=mix(vec3(.18,.68,.69),vec3(.12,.46,.64),smoothstep(0.,6.,p.y));c+=.09*(a+b-.86)+.37*smoothstep(.70,.91,a*.46+b*.54);gl_FragColor=vec4(c,1.);}`}))
scene.add(ocean)
const sim=voyage(),{p,g}=sim
const fleet=[false,true].map(big=>{
 const base=new T.Group(),hull=fishingBoat(big);base.add(hull);if(big)hull.add(cabinPanes());scene.add(base)
 const trails=new T.InstancedMesh(new T.CircleGeometry(1,8),new T.MeshBasicMaterial({color:0xd0fff8,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide}),100)
 trails.frustumCulled=false;scene.add(trails)
 return {base,hull,trails,foam:[],last:null,big}
})
const temp=new T.Object3D()
function boat(b,j,dt){
 const {base,hull,trails,foam,big}=fleet[j],n=normal(b.x,b.z),f=east.fwd.clone().multiplyScalar(cos(b.h)).addScaledVector(east.side,sin(b.h)).projectOnPlane(n).normalize(),x=n.clone().cross(f)
 place(base,n,f,sea)
 followWave(hull,n,f,x,big?.68:.88)
 hull.rotation.z+=(b.yaw||0)*b.v*.135;hull.rotation.x-=.055*b.v
 const last=fleet[j].last
 if(!last||n.distanceTo(last)*sea>.055){
   fleet[j].last=n.clone()
   if(Math.abs(b.v)>.055)for(const s of [-1,1])foam.push({n:n.clone().addScaledVector(f,(b.v>0?-1:1)*.032).addScaledVector(x,s*.014).normalize(),d:x.clone().multiplyScalar(s*.017),t:0})
 }
 while(foam.length>96||foam[0]?.t>1.82)foam.shift()
 foam.forEach((o,i)=>{o.t+=dt;o.n.addScaledVector(o.d,dt).normalize();temp.position.copy(o.n).multiplyScalar(sea+.012);temp.quaternion.setFromUnitVectors(new V(0,0,1),o.n);temp.scale.setScalar(.046*(1-o.t/1.9));temp.updateMatrix();trails.setMatrixAt(i,temp.matrix)})
 trails.count=foam.length;trails.instanceMatrix.needsUpdate=true
}
// A short float line appears only while the cabin boat is fishing.
const floats=new T.Group()
scene.add(floats)
for(let i=0;i<7;i++){
 const float=new T.Mesh(new T.SphereGeometry(i===6?.046:.027,9,7),new T.MeshBasicMaterial({color:i%2?0xfff1c9:0xf18239}))
 floats.add(float)
}
const line=new T.Line(new T.BufferGeometry().setFromPoints(floats.children.map(o=>o.position)),new T.LineBasicMaterial({color:0x6c543d}))
floats.add(line)
function setLine(dt){
 floats.userData.amount=Math.min(1,Math.max(0,(floats.userData.amount||0)+(g.label==='Fishing'?dt:-dt)*.55))
 const amount=floats.userData.amount
 floats.visible=amount>.01
 if(!floats.visible)return
 for(let i=0;i<7;i++){
   const n=normal(g.x-(.32+.16*i)*amount,g.z+(.14+.09*i+.023*sin(p.elapsed+i))*amount)
   const o=floats.children[i]
   o.position.copy(n).multiplyScalar(sea+.017+waveHeight(n,swell))
   line.geometry.attributes.position.setXYZ(i,...o.position.toArray())
 }
 line.frustumCulled=false
 line.geometry.attributes.position.needsUpdate=true
}
const rings=docks.map(d=>{
 const m=new T.Mesh(new T.RingGeometry(.31,.334,44),new T.MeshBasicMaterial({color:0xffea9c,side:T.DoubleSide,transparent:true,opacity:.88}))
 m.geometry.rotateX(-pi/2);return place(m,normal(...d.gate),east.fwd,sea+.018)
})
const keys=new Set(),pad=$('pad')
let blockedUntil=0,overview=false
const controls=TOUCH?createRoot(pad):null
let steering=false
function zero(){keys.clear()}
window.onblur=zero;document.onvisibilitychange=zero
$('act').onclick=()=>{if(sim.action()){overview=false;zero()}else blockedUntil=p.elapsed+2}
$('cam').onclick=()=>overview=!overview
window.onkeydown=e=>{if(e.repeat)return;keys.add(e.code);if(e.code==='Space'||e.code==='KeyE'){$('act').click();e.preventDefault()}if(e.code==='KeyC')$('cam').click()}
window.onkeyup=e=>keys.delete(e.code)
const held=(a,b)=>+(keys.has(a)||keys.has(b))
let yaw=-pi,focus=new V(),eye=new V(),init=false
function follow(dt){
 const shore=p.mode==='ashore'&&!p.returned||overview&&['ashore','boarded'].includes(p.mode)
 const watching=shore&&overview
 const z=watching?g.z:shore?1.28:p.z,x=watching?g.x:shore?-2.12:p.x,n=normal(x,z)
 const wide=overview||shore
 const target=watching?atan2(g.x+2.14,g.z+1.55):wide?-pi:p.h
 const change=atan2(sin(target-yaw),cos(target-yaw))
 const rate=wide||p.mode==='boarded'||p.mode==='launch'?1.32:3.1
 yaw+=Math.sign(change)*Math.min(1.05*dt,Math.abs(change)*(1-Math.exp(-dt*rate)))
 const f=east.fwd.clone().multiplyScalar(cos(yaw)).addScaledVector(east.side,sin(yaw)).projectOnPlane(n).normalize()
 const size=Math.max(1,Math.min(1.75,1/camera.aspect))
 const q=init?1-Math.exp(-dt*(wide||p.mode==='boarded'||p.mode==='launch'?1.65:5)):1;init=true
 eye.lerp(n.clone().multiplyScalar(sea+(watching?1.86:overview?7.8:shore?4.1:2.44)*size).addScaledVector(f,-(watching?3.85:overview?2.6:shore?5:2.75)*size),q)
 focus.lerp(n.clone().multiplyScalar(sea+.08).addScaledVector(f,wide?0:.84),q)
 camera.position.copy(eye);camera.up.copy(n);camera.lookAt(focus)
}
const ctx=$('chart').getContext('2d')
function chart(){
 const c=ctx;c.setTransform(1,0,0,1,0,0);c.fillStyle='#1c5360';c.fillRect(0,0,340,340)
 c.translate(170,170);c.scale(17,17);c.translate(2,-4.4)
 function dot(x,z,r,col){c.fillStyle=col;c.beginPath();c.arc(x,z,r,0,2*pi);c.fill()}
 c.strokeStyle='#599099';c.lineWidth=.06;c.beginPath();c.arc(-2,4.4,8.8,0,pi*2);c.stroke()
 c.fillStyle='#86aa79';c.fillRect(-12,-6,20,4.5);c.fillRect(-12,-3,8.43,5.64);c.fillRect(-.53,-3,10,4.88)
 for(const k of skerries)dot(...project(k.n),k.s,'#b6beac')
 for(const d of docks)dot(...d.at,.34,'#ffe29a')
 dot(...project(sanctuary.n),.75,'#dacab1');dot(...project(sanctuary.n),.44,'#1c5360')
 for(const m of markers)dot(...project(m.n),.13,'#f18b73')
 for(const b of [g,p]){c.save();c.translate(b.x,b.z);c.rotate(-b.h);c.fillStyle=b===p?'#fff3c5':'#8fe2ea';c.beginPath();c.moveTo(0,.72);c.lineTo(.4,-.43);c.lineTo(-.4,-.43);c.fill();c.restore()}
}
function ui(){
 const helm=p.mode==='helm',d=helm&&sim.nearby()
 const enabled=helm||p.mode==='launch'
 if(steering!==enabled){
   steering=enabled
   pad.hidden=!enabled
   controls?.render(enabled?createElement(Stick,{label:'Steer and control throttle'}):null)
 }
 $('speed').hidden=!helm
 $('gear').textContent=p.v<-.01?'Reverse':p.v<.01?'Neutral':p.v<.49?'Slow ahead':'Cruising'
 $('meter').style.width=Math.abs(p.v)*100+'%'
 $('story').textContent='Gonta  ·  '+g.label
 $('title').textContent=helm?(p.z<2.65?'Inner harbour':'Open sea'):p.dock.name
 $('act').hidden=!(d||['boarded','ashore'].includes(p.mode))
 $('act').textContent=d?(d.id==='market'?'Market':'Light')+' · Dock':p.mode==='ashore'?'Board':'Cast off'
 $('cam').textContent=p.mode==='ashore'||p.mode==='boarded'?(overview?'Skiff':'Gonta'):(overview?'Follow':'Chart')
 $('hint').textContent=blockedUntil>p.elapsed?'Waiting for Gonta to clear the channel':helm?(p.block|| (p.departing?(p.stern?'Reverse gently to leave':'Ease forward to leave') :d?'Dock at '+d.name:(p.z<2.65?'Steer between the buoys · release to coast':'Gold dots mark the docks · slow near the rings'))):({ashore:overview?'Watching Gonta · tap Skiff to return':'Watch Gonta fish or board the striped skiff',boarded:p.stern?'Ease back to reverse out':'Push up to sail · pull back to slow and reverse',launch:p.stern?'Casting off · ease back':'Casting off · ease forward',dock:'Tying up…'})[p.mode]
 rings.forEach((m,i)=>{
   m.visible=helm&&!p.departing&&(!d||d===docks[i])
   m.material.opacity=d?.96:.5
 })
 chart()
}
let last=performance.now(),count=0
function frame(now){
 const dt=Math.min(.1,(now-last)*.001);last=now
 const lever=Math.abs(PAD.y)>.1?PAD.y:0,rudder=Math.abs(PAD.x)>.09?PAD.x:0
 sim.tick(dt,lever||held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),rudder||held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'))
 advanceSea(swell,dt,.4,'breezy')
 ocean.material.uniforms.t.value=p.elapsed
 boat(p,0,dt);boat(g,1,dt);setLine(dt)
 buoys.forEach((m,i)=>m.position.copy(markers[i].n).multiplyScalar(sea+waveHeight(markers[i].n,swell)))
 follow(dt);if(++count%3===1)ui()
 r.render(scene,camera);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
