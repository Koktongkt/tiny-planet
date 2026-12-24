// Every monkey action on the live rig, both coats side by side. ?act=<name> holds one, ?capture draws a single frame.
import * as T from 'three'
import {forestMonkey} from '../src/world/forestMonkey.js'
import {makePose} from '../src/world/monkeyRig.js'
import {act,ACTIONS,tempo} from '../src/world/monkeyActs.js'
const scene=new T.Scene(),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),q=new URLSearchParams(location.search)
document.body.append(renderer.domElement);renderer.setSize(innerWidth,innerHeight)
const h=.34*innerHeight/innerWidth,camera=new T.OrthographicCamera(-.34,.34,h,-h,.05,10)
scene.background=new T.Color('#f8efd9');camera.position.set(0,.64,3.9);camera.lookAt(0,.112,0)
const sun=new T.DirectionalLight(0xfff1d9,2.12);sun.position.set(-2,5,4);scene.add(sun,new T.HemisphereLight(0xfffbf6,0xffd5be,1.43))
const P=makePose(),n=new T.Vector3(0,1,0),pair=['capuchin','silver'].map(k=>forestMonkey(k)),labels=document.querySelectorAll('footer span'),SPAN=4.5
pair.forEach(m=>scene.add(m.root));let last=0
window.draw=t=>{
  const i=Math.floor(t/SPAN)%ACTIONS.length,name=ACTIONS.includes(q.get('act'))?q.get('act'):ACTIONS[i]
  pair.forEach((m,k)=>{const v=tempo(name,k?4:0);act(P,name,{o:new T.Vector3(k?.157:-.18,0,0),f:new T.Vector3(k?-.16:.12,0,1),n,gaze:null},(t%SPAN)*v,SPAN*v,k?4:0,!!k);m.set(P,Math.max(.001,t-last),t);labels[k].textContent=(k?'Silver':'Capuchin')+'   ·   '+name})
  last=t;renderer.render(scene,camera);return renderer.domElement
}
if(q.has('capture'))window.draw(1);else renderer.setAnimationLoop(t=>window.draw(t/1000))
