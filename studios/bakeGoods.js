import {WebGLRenderer,Scene,OrthographicCamera,Box3,Vector3,DirectionalLight,AmbientLight} from 'three'
import {T} from '../src/common.jsx'
import {product} from './madeGoods.js'
import plans from '../src/collections/islandPlan.json' with {type:'json'}
const ids=[...plans.map(r=>r.id),'fish']
const px=144,canvas=document.createElement('canvas')
canvas.width=px*12;canvas.height=px*11
const ctx=canvas.getContext('2d')
const renderer=new WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(px*2,px*2)
const camera=new OrthographicCamera(-1,1,1,-1,.001,10),scene=new Scene()
const lamp=new DirectionalLight(0xffffff,2)
lamp.position.set(2,4,5);scene.add(lamp,new AmbientLight(0xffffff,1.6))
T.sun.set(.52,.76,.68).normalize()
for(const [index,id] of ids.entries()){
 const g=product(id)
 camera.position.set(.64,index<30?1.65:.94,3);camera.lookAt(0,0,0);camera.updateMatrixWorld()
 const bounds=new Box3().setFromObject(g)
 g.position.sub(bounds.getCenter(new Vector3()))
 g.updateMatrixWorld()
 const projected=new Box3(),pt=new Vector3()
 g.traverse(m=>{
   if(!m.isMesh)return
   const pos=m.geometry.attributes.position
   for(let j=0;j<pos.count;j++)projected.expandByPoint(pt.fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld).applyMatrix4(camera.matrixWorldInverse))
 })
 const center=projected.getCenter(new Vector3()),size=projected.getSize(new Vector3())
 g.position.sub(new Vector3(center.x,center.y,0).applyQuaternion(camera.quaternion))
 camera.zoom=1.77/Math.max(size.x,size.y)
 camera.updateProjectionMatrix()
 scene.add(g);renderer.render(scene,camera)
 ctx.drawImage(renderer.domElement,index%12*px,Math.floor(index/12)*px,px,px)
 scene.remove(g)
}
window.baked={data:ids,webp:canvas.toDataURL('image/webp',.95)}
