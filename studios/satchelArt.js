// Offline art bake for the satchel. One transparent sheet, no WebGL in the bag.
import {WebGLRenderer,Scene,OrthographicCamera,Box3,Vector3,DirectionalLight,AmbientLight} from 'three'
import {T} from '../src/common.jsx'
import {fields,fieldAsset} from '../src/collections/fieldSet.js'
import {studies,makeFind} from '../src/collections/finds.js'
const px=144,canvas=document.createElement('canvas')
canvas.width=px*11;canvas.height=px*10
const ctx=canvas.getContext('2d')
const renderer=new WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(px*2,px*2)
const camera=new OrthographicCamera(-1,1,1,-1,.01,10),scene=new Scene()
camera.position.set(.84,.85,3);camera.lookAt(0,0,0)
const lamp=new DirectionalLight(0xffffff,2)
lamp.position.set(2,4,5);scene.add(lamp,new AmbientLight(0xffffff,1.6))
T.sun.set(.52,.76,.68).normalize()
const data={}
for(const [index,id] of [...Object.keys(studies),...Object.keys(fields)].entries()){
 const e=fields[id],g=e?fieldAsset(id):makeFind(id)
 const [zone,name,note]=e?[e.zone,e.name,e.note]:studies[id].slice(1)
 data[id]={name,zone,note}
 if(id==='shell')g.rotation.set(1.1,Math.PI,0)
 const bounds=new Box3().setFromObject(g)
 g.position.sub(bounds.getCenter(new Vector3()))
 camera.zoom=1.72/Math.max(...bounds.getSize(new Vector3()).toArray())
 camera.updateProjectionMatrix()
 scene.add(g);renderer.render(scene,camera)
 ctx.drawImage(renderer.domElement,index%11*px,Math.floor(index/11)*px,px,px)
 scene.remove(g)
}
window.baked={data,webp:canvas.toDataURL('image/webp',.95)}
