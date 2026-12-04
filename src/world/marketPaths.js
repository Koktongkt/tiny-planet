import * as T from 'three'
import {place} from '../world.js'
import {spot,underSlot,studioPlane,entranceRoad,toPlane} from './square.js'

const routes = [
  [[0.02,3.91],[0.02,2.65],[-0.03,1.50],[-0.15,0.62]],
  [[-0.15,0.74],[-0.74,0.45],[-0.86,-0.21],[-0.70,-0.81],[-0.31,-1.29],[-0.18,-2.15],[-1.05,-2.75]],
  [[0.05,0.78],[0.72,0.52],[0.83,-0.09],[0.64,-0.78],[0.19,-1.27],[0.05,-1.90],[0.78,-2.84]],
  [[0.76,0.35],[1.24,1.30],[1.94,1.22],[2.55,0.74],[2.45,-0.18],[2.76,-0.58]],
  [[-0.85,0.44],[-1.58,0.36],[-2.31,0.30],[-2.79,-0.71],[-2.87,-1.42]],
].map(route=>route.map(([x,z])=>studioPlane(x,z)))
routes.push([routes[0][1], toPlane(entranceRoad)])
const segments=routes.flatMap(route=>route.slice(1).map((b,i)=>[route[i],b]))
function distance(x,y){
 let best=Infinity
 for(const [[a,b],[c,d]] of segments){
 const dx=c-a,dy=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
 best=Math.min(best,Math.hypot(x-a-t*dx,y-b-t*dy))
 }return best
}
function at(x,y,lift,yaw=0){return place(spot(Math.hypot(x,y),Math.atan2(y,x)),lift,yaw)}
export function marketPaths(){
 const positions=[],colors=[],indices=[],tiles=[],earth=new T.Color('#f2d7a1')
 let seed=775
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const size=105,step=.08
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
 const x=(i-52)*step,y=(j-52)*step,r=Math.hypot(x,y),n=.045*Math.sin(x*8+y*4)+.025*Math.cos(y*11-x*5)
 const width=.45+.22*Math.exp(-r*r/3)
 const alpha=T.MathUtils.smoothstep(width+n-distance(x,y),0,.25)
 positions.push(...at(x,y,.009).pos.toArray())
 const shade=.99+.045*Math.sin(3*x+1.7*y)+.035*rand()
 colors.push(earth.r*shade,earth.g*shade,earth.b*shade,alpha)
 if(i&&j){const k=j*size+i;indices.push(k-size-1,k-size,k,k-size-1,k,k-1)}
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 geo.setIndex(indices);geo.computeVertexNormals()
 const dirt=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}))
 dirt.renderOrder=-1
 const palette=['#d8c7ac','#e2d2b9','#cdbfa8','#ede0c5','#dccbb2']
 for(let j=-15;j<=15;j++)for(let i=-15;i<=15;i++){
 const x=i*.235+(rand()-.5)*.12,y=j*.225+(rand()-.5)*.12
 if(Math.hypot(x,y)<.50||distance(x,y)>.34||underSlot(x,y,.09)||rand()<.27)continue
 tiles.push({...at(x,y,.018,rand()*6.28),sx:.13+rand()*.10,sz:.11+rand()*.085,sy:.014+rand()*.008,c:new T.Color(palette[Math.floor(rand()*palette.length)])})
 }
 return {tiles,dirt}
}
