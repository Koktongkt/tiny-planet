// Frames every item picture the same way, so none looks zoomed in beside another. Used by satchelArt.js and bakeGoods.js.
// The picture is centred on what is drawn, and its ink is one width whatever the size of the model.
import {WebGLRenderer,Scene,OrthographicCamera,Box3,Vector3,DirectionalLight,AmbientLight} from 'three'
import {T} from '../src/common.jsx'
export const px=144
const fine=4,big=px*fine
const line=2.2 // ink, in pixels of a cell
const longest=.9 // the longest side, as a share of the cell
const solid=.52 // the most of the cell a picture may cover: a framed picture fills its square, so it is drawn smaller

export function studio(columns,rows){
 const sheet=document.createElement('canvas');sheet.width=px*columns;sheet.height=px*rows
 const ctx=sheet.getContext('2d');ctx.imageSmoothingQuality='high'
 const look=document.createElement('canvas');look.width=look.height=big
 const eye=look.getContext('2d',{willReadFrequently:true})
 const renderer=new WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(big,big)
 const camera=new OrthographicCamera(-1,1,1,-1,.001,10),scene=new Scene(),lamp=new DirectionalLight(0xffffff,2)
 lamp.position.set(2,4,5);scene.add(lamp,new AmbientLight(0xffffff,1.6));T.sun.set(.52,.76,.68).normalize()

 function render(g,half,x,y){
  Object.assign(camera,{left:x-half,right:x+half,top:y+half,bottom:y-half});camera.updateProjectionMatrix()
  g.traverse(m=>{const width=m.material?.uniforms?.uT;if(width)width.value=line*2*half/px})
  renderer.render(scene,camera)
 }
 function measure(){
  eye.clearRect(0,0,big,big);eye.drawImage(renderer.domElement,0,0)
  const {data}=eye.getImageData(0,0,big,big)
  let l=big,r=0,t=big,b=0,n=0
  for(let i=3,p=0;i<data.length;i+=4,p++)if(data[i]>40){const x=p%big,y=p/big|0;n++;if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y}
  return {w:(r+1-l)/big,h:(b+1-t)/big,x:(l+r+1)/2/big-.5,y:.5-(t+b+1)/2/big,cover:n/big/big}
 }
 return {sheet,
  draw(g,index,from){
   camera.position.set(...from);camera.lookAt(0,0,0);camera.updateMatrixWorld()
   const bounds=new Box3().setFromObject(g)
   g.position.sub(bounds.getCenter(new Vector3()));scene.add(g)
   let half=bounds.getSize(new Vector3()).length()*.6,x=0,y=0
   for(let pass=0;pass<3;pass++){ // the ink keeps its width, so settle on the size in a few looks
    render(g,half,x,y)
    const m=measure();x+=m.x*2*half;y+=m.y*2*half
    half*=Math.max(Math.max(m.w,m.h)/longest,Math.sqrt(m.cover/solid))
   }
   render(g,half,x,y)
   ctx.drawImage(renderer.domElement,index%columns*px,Math.floor(index/columns)*px,px,px)
   scene.remove(g)
  }}
}
