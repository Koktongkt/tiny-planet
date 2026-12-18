import * as T from 'three'
import {cloudSheep} from '../src/meadow/cloudSheep.js'
import {bindSheep,duration} from '../src/meadow/cloudMotion.js'
const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
gl.setSize(800,500)
document.body.append(gl.domElement)
const scene=new T.Scene(),camera=new T.OrthographicCamera(-.33,.33,.20625,-.20625,.01,10)
const sun=new T.DirectionalLight(0xfff6ea,1.84)
sun.position.set(-3,5,4)
scene.add(new T.HemisphereLight(0xfffaff,0xffdfbd,1.69),sun)
const meadow=new T.Mesh(new T.PlaneGeometry(16,16),new T.MeshBasicMaterial({color:'#b9cf83'}))
meadow.rotation.x=-Math.PI/2
scene.add(meadow)
const grass=new T.InstancedMesh(new T.ConeGeometry(.003,.023,5),new T.MeshBasicMaterial(),950)
let seed=352
const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
const o=new T.Object3D()
for(let i=0;i<950;i++){
  o.position.set(rnd()*4-2,.004,rnd()*2.4-1.6)
  o.scale.setScalar((.5+rnd())*(Math.abs(o.position.z)<.28?.22:1))
  o.rotation.z=rnd()-.5
  o.updateMatrix()
  grass.setMatrixAt(i,o.matrix)
  grass.setColorAt(i,new T.Color(['#9bbc6a','#d4df8a','#acc779'][i%3]))
}
scene.add(grass)
const sheep=cloudSheep(),pose=bindSheep(sheep)
scene.add(sheep)
const list=['look','eat','walk','trot','hop','shake','bleat','sit','sleep','rise','stretch']
let total=0
const clips=list.map(name=>{const start=total;total+=duration[name];return {start,name}})
window.total=total
export {scene,gl,camera,sheep,clips}
window.draw=(clock,capture=true)=>{
  const {start,name}=clips.findLast(c=>c.start<=clock)
  const t=clock-start
  let z=0,speed=0
  for(const c of clips){
    if(c.start>clock)break
    if(c.name==='walk'||c.name==='trot'){
      const v=c.name==='walk'?.143:.312,d=duration[c.name],u=Math.min(clock-c.start,d)
      z+=v*(u<.25?2*u*u:u>d-.25?d-.25-2*(d-u)**2:u-.125)
      if(c.name===name)speed=v*Math.min(1,u*4,(d-u)*4)
    }
  }
  pose(name,t,clock,z,speed)
  sheep.position.z=z-.46
  const angle=.73+.56*T.MathUtils.smoothstep(clock,7,9)-.75*T.MathUtils.smoothstep(clock,13,16)
  const target=z-.425
  camera.position.set(Math.sin(angle),.405,target+Math.cos(angle))
  camera.lookAt(0,.145,target)
  gl.render(scene,camera)
  return capture&&gl.domElement.toDataURL('image/jpeg',.94).split(',')[1]
}
