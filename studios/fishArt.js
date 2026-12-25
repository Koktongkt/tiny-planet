// Offline bake of the fish pictures (src/ui/bag/catches.webp), from the same models she lifts out of the water.
// Load as a browser module in an empty Vite page, then save window.baked.
import {WebGLRenderer,Scene,OrthographicCamera,Box3,Vector3,DirectionalLight,HemisphereLight,Group,Mesh} from 'three'
import {FISH_IDS} from '../src/game/fishTable.js'
import {buildFishGeometry} from '../src/art/fish/geometry.js'
import {fishMaterial,fishInkMaterial,fishHullGeometry,FISH_U} from '../src/art/fish/material.js'
const px=192,columns=6,canvas=document.createElement('canvas')
canvas.width=px*columns;canvas.height=px*Math.ceil(FISH_IDS.length/columns)
const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high'
const renderer=new WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(px*3,px*3)
const camera=new OrthographicCamera(-1,1,1,-1,.01,10),scene=new Scene()
camera.position.set(0,.5,3);camera.lookAt(0,0,0)
const sun=new DirectionalLight('#fff3dc',2.3);sun.position.set(-1.6,4,3.2)
scene.add(sun,new HemisphereLight('#eef5ff','#e9d9b4',1.25))
FISH_U.uSwim.value=0
FISH_IDS.forEach((id,index)=>{
  const geo=buildFishGeometry(id,'fine'),fish=new Group()
  fish.add(new Mesh(geo,fishMaterial()),new Mesh(fishHullGeometry(geo),fishInkMaterial(.0125)))
  fish.rotation.set(id==='flounder'?1.05:.05,Math.PI+.3,.04)
  const box=new Box3().setFromObject(fish,true),size=box.getSize(new Vector3())
  fish.position.sub(box.getCenter(new Vector3()))
  camera.zoom=1.74/Math.max(size.x,size.y,size.z*.5);camera.updateProjectionMatrix()
  scene.add(fish);renderer.render(scene,camera)
  ctx.drawImage(renderer.domElement,index%columns*px,Math.floor(index/columns)*px,px,px)
  scene.remove(fish)
})
window.baked=canvas.toDataURL('image/webp',.94)
