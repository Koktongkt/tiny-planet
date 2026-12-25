// Offline bake of the fish pictures (src/ui/bag/catches.webp), from the same models she lifts out of the water.
// Load as a browser module in an empty Vite page, then save window.baked.
import {WebGLRenderer,Scene,OrthographicCamera,DirectionalLight,HemisphereLight,Group,Mesh} from 'three'
import {FISH_IDS} from '../src/game/fishTable.js'
import {buildFishGeometry} from '../src/art/fish/geometry.js'
import {fishMaterial,fishInkMaterial,fishHullGeometry,FISH_U} from '../src/art/fish/material.js'
const px=192,columns=6,canvas=document.createElement('canvas')
canvas.width=px*columns;canvas.height=px*Math.ceil(FISH_IDS.length/columns)
const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high'
const renderer=new WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
const side=px*3,LINE=2.2*px/144 // the same ink as the other item pictures, 2.2 px in a 144 px cell
renderer.setSize(side,side)
const camera=new OrthographicCamera(-1,1,1,-1,.01,10),scene=new Scene()
camera.position.set(0,.5,3);camera.lookAt(0,0,0)
const sun=new DirectionalLight('#fff3dc',2.3);sun.position.set(-1.6,4,3.2)
scene.add(sun,new HemisphereLight('#eef5ff','#e9d9b4',1.25))
FISH_U.uSwim.value=0
const probe=document.createElement('canvas').getContext('2d',{willReadFrequently:true});probe.canvas.width=probe.canvas.height=side
function drawn(){
  probe.clearRect(0,0,side,side);probe.drawImage(renderer.domElement,0,0)
  const data=probe.getImageData(0,0,side,side).data;let x0=side,y0=side,x1=0,y1=0
  for(let y=0;y<side;y++)for(let x=0;x<side;x++)if(data[(y*side+x)*4+3]>100){x0=Math.min(x0,x);x1=Math.max(x1,x+1);y0=Math.min(y0,y);y1=Math.max(y1,y+1)}
  return [x0,y0,x1,y1]
}
FISH_IDS.forEach((id,index)=>{
  const geo=buildFishGeometry(id,'fine'),fish=new Group(),hull=new Mesh(fishHullGeometry(geo))
  fish.add(new Mesh(geo,fishMaterial()),hull)
  fish.rotation.set(id==='flounder'?1.05:.05,Math.PI+.3,.04)
  scene.add(fish)
  camera.zoom=1.2;fish.position.set(0,0,0)
  // Settle on what is drawn, outline included: centred, longest side 90% of the cell, one ink width for every item.
  for(let pass=0;pass<4;pass++){
    hull.material=fishInkMaterial(LINE/(px/2*camera.zoom*1.05))
    camera.updateProjectionMatrix();renderer.render(scene,camera)
    if(pass===3)break
    const [x0,y0,x1,y1]=drawn(),unit=2/camera.zoom/side
    fish.position.x-=((x0+x1)/2-side/2)*unit;fish.position.y+=((y0+y1)/2-side/2)*unit/Math.cos(camera.rotation.x)
    camera.zoom*=.9*side/Math.max(x1-x0,y1-y0)
  }
  ctx.drawImage(renderer.domElement,index%columns*px,Math.floor(index/columns)*px,px,px)
  scene.remove(fish)
})
window.baked=canvas.toDataURL('image/webp',.94)
