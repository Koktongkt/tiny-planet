// The live canopy planner on one pair of climbing trees, with no game round it: real boughs, vine, register and minds.
import * as T from 'three'
import {R,height} from '../src/world.js'
import {canopy} from '../src/world/climbTrees.js'
import {canopyLife} from '../src/world/monkeyCanopy.js'
import {makePose} from '../src/world/monkeyRig.js'
import {forestMonkey} from '../src/world/forestMonkey.js'
import {treeGeo,worldTreeMaterials} from '../src/art/trees/kit.js'
import {place} from '../src/world.js'
import {northWalks} from '../src/world/northWood.js'
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1280,720);document.getElementById('stage').append(renderer.domElement)
const scene=new T.Scene();scene.background=new T.Color('#d3e6ee')
const mid=northWalks[0].getPointAt(.7).normalize(),x=new T.Vector3(0,1,0).cross(mid).normalize(),z=x.clone().cross(mid).normalize(),tree=s=>({n:mid.clone().addScaledVector(x,s*.78/R).normalize(),s:1.05,spin:s+1,role:'edge'})
const a=tree(-1),b=tree(1),can=canopy([{a,b,sides:[1,1]}]),P=makePose(),life=canopyLife(can,P);scene.add(can.group)
life.ground((n,out)=>out.copy(n).normalize().multiplyScalar(R+height(n)+.0125))
const g=treeGeo('treeCamphor',0,{grove:true}),m=worldTreeMaterials('treeCamphor')
for(const t of [a,b]){const o=place(t.n,-.02,t.spin),f=new T.Group();f.position.copy(o.pos);f.quaternion.copy(o.q);f.scale.setScalar(t.s);f.add(new T.Mesh(g.body,m.body),new T.Mesh(g.outline,m.outline));scene.add(f)}
const floor=new T.Mesh(new T.SphereGeometry(R+height(mid)-.01,96,64),new T.MeshToonMaterial({color:'#78a951'}));scene.add(floor)
const sun=new T.DirectionalLight(0xfff3dd,2.1);sun.position.copy(mid).addScaledVector(z,.5).multiplyScalar(20);scene.add(sun,new T.HemisphereLight(0xfffbf6,0xffdfcd,1.45))
const cam=new T.PerspectiveCamera(40,16/9,.05,60);cam.up.copy(mid);cam.position.copy(mid).multiplyScalar(R+height(mid)+.85).addScaledVector(z,2.5);cam.lookAt(mid.clone().multiplyScalar(R+height(mid)+.62))
let crew=[],running=true,speed=1,last=0
function cast(kind){
  for(const c of crew){life.leave(c);scene.remove(c.model.root)}
  const eye=cam.position.clone().normalize()
  crew=(kind==='silver'?[4]:[0,1,2,3,5,6]).map(i=>({i,n:mid.clone(),f:x.clone(),r:.108,clock:i*1.7,slot:i,pos:new T.Vector3(),player:eye,range:2.5,mayLand:false,canLand:()=>false,reserve(){},model:forestMonkey(i===4?'silver':'capuchin')}))
  crew=crew.filter(c=>{scene.add(c.model.root);const up=can.trees[c.i%2],ok=life.spawn(c,up)||life.spawn(c,up.other);if(!ok)scene.remove(c.model.root);return ok})
}
cast('6')
window.step=dt=>{can.update(dt);for(const c of crew){c.clock+=dt;life.update(c,dt)}renderer.render(scene,cam);return renderer.domElement}
renderer.setAnimationLoop(t=>{const dt=Math.min(.05,(t-last)/1000)*speed;last=t;if(running)window.step(dt)})
document.getElementById('play').onclick=e=>{running=!running;e.target.textContent=running?'Pause':'Play'}
document.getElementById('speed').onchange=e=>{speed=+e.target.value}
for(const el of document.querySelectorAll('[data-crew]'))el.onclick=()=>cast(el.dataset.crew)
