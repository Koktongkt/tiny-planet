import * as T from 'three'
import {place} from '../world.js'
import {spot,underSlot,studioPlane,entranceRoad,toPlane,SLOTS,slotCorners} from './square.js'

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
 // Bake contact colour into the ground so both renderers see the same soft edge.
 const footprints = Object.values(SLOTS).filter(s => s.kind === 'stall' || s.built === 'bench')
   .map(s => {
     const [a,b,,d] = slotCorners(s, 0, true)
     const width = Math.hypot(b[0]-a[0], b[1]-a[1]), depth = Math.hypot(d[0]-a[0], d[1]-a[1])
     return { x:(b[0]+d[0])/2, y:(b[1]+d[1])/2, cos:(b[0]-a[0])/width, sin:(b[1]-a[1])/width, width, depth }
   })
 const shadow = new T.Color('#977b60'), tint = new T.Color()
 const size=105,step=.08
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
 const x=(i-52)*step,y=(j-52)*step,r=Math.hypot(x,y),n=.045*Math.sin(x*8+y*4)+.025*Math.cos(y*11-x*5)
 const width=.63+.30*Math.exp(-r*r/3)
 const path=T.MathUtils.smoothstep(width+n-distance(x,y),0,.25)
 let contact=0
 for(const f of footprints){
   const dx=x-f.x,dy=y-f.y
   const across=Math.max(0,Math.abs(dx*f.cos+dy*f.sin)-f.width*.46)
   const along=Math.max(0,Math.abs(dy*f.cos-dx*f.sin)-f.depth*.45)
   contact=Math.max(contact,1-T.MathUtils.smoothstep(Math.hypot(across,along),0,.16))
 }
 const alpha=Math.max(path,contact*.22)
 tint.copy(earth).lerp(shadow, alpha ? contact*.22/alpha : 0)
 positions.push(...at(x,y,.009).pos.toArray())
 const shade=.99+.045*Math.sin(3*x+1.7*y)+.035*rand()
 colors.push(tint.r*shade,tint.g*shade,tint.b*shade,alpha)
 if(i&&j){const k=j*size+i;indices.push(k-size-1,k-size,k,k-size-1,k,k-1)}
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 geo.setIndex(indices);geo.computeVertexNormals()
 const dirt=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}))
 dirt.renderOrder=-1
 const palette=['#dfcaab','#e6d5b6','#d8c4a8']
 for(let j=-15;j<=15;j++)for(let i=-15;i<=15;i++){
 const x=i*.235+(rand()-.5)*.12,y=j*.225+(rand()-.5)*.12
 if(Math.hypot(x,y)<.50||distance(x,y)>.41||underSlot(x,y,.09)||rand()<.27)continue
 tiles.push({...at(x,y,.018,rand()*6.28),sx:.16+rand()*.13,sz:.12+rand()*.08,sy:.007+rand()*.005,c:new T.Color(palette[Math.floor(rand()*palette.length)])})
 }
 return {tiles,dirt}
}
