import * as T from 'three'
import layout from './studioLayout.json' with { type: 'json' }
import {place} from '../world.js'
import {spot,underSlot,studioSpot,studioPlane,entranceRoad,toPlane,SLOTS,slotCorners} from './square.js'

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
const smooth = T.MathUtils.smoothstep
function hash(x,y){
 const n=Math.sin(x*127.1+y*311.7)*43758.5453
 return n-Math.floor(n)
}
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i,0,1),v=smooth(y-j,0,1)
 return T.MathUtils.lerp(T.MathUtils.lerp(hash(i,j),hash(i+1,j),u),T.MathUtils.lerp(hash(i,j+1),hash(i+1,j+1),u),v)
}
function entrance(x,y){
 const z=x*Math.cos(.91)+y*Math.sin(.91), side=-x*Math.sin(.91)+y*Math.cos(.91)
 return smooth(z,-.28,.40)*(1-smooth(Math.abs(side),.84,1.58))
}
function sandDetails(tiles) {
 const size=1024, span=8.32, canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 const c=canvas.getContext('2d'), pixels=c.createImageData(size,size)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const x=(i/size-.5)*span,y=(j/size-.5)*span,w=entrance(x,y)
   const grain=(hash(i,j)-.5)*.045, ripple=(noise(x*8,y*8)-.5)*.12
   const v=1-w*(.055+grain+ripple)
   const k=4*(i+size*j)
   pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=Math.min(255,255*v)
   pixels.data[k+3]=255
 }
 c.putImageData(pixels,0,0)
 const pix=([x,y])=>[(x/span+.5)*size,(y/span+.5)*size]
 for(const tile of tiles){
   const n=tile.pos.clone().normalize(),[x,y]=toPlane(n),weight=tile.raised ? .56 : entrance(x,y)
   if(weight<.02)continue
   // Project the actual stone outline to leave a fine broken earth seam at its lip.
   const points=[[-.49,-.15],[-.34,-.43],[.15,-.46],[.46,-.26],[.49,.16],[.20,.41],[-.21,.46],[-.46,.25]]
   c.beginPath()
   for(const [i,[a,b]] of points.entries()){
     const world=new T.Vector3(a*tile.sx,0,-b*tile.sz).applyQuaternion(tile.q).add(tile.pos).normalize()
     const [u,v]=pix(toPlane(world))
     if(i===0)c.moveTo(u,v);else c.lineTo(u,v)
   }
   c.closePath()
   if(tile.raised){
     c.save();c.translate(.45,.55);c.shadowColor='rgba(91,68,46,.28)';c.shadowBlur=1.6;c.shadowOffsetX=.55;c.shadowOffsetY=.65
     c.fillStyle='rgba(126,99,70,.22)';c.fill();c.restore()
   }
   c.strokeStyle='rgba(121,93,65,'+weight*.39+')';c.lineWidth=2.0;c.stroke()
 }
 for(let i=0;i<17000;i++){
   const x=(hash(i,113)-.5)*span,y=(hash(i,987)-.5)*span,w=entrance(x,y)
   if(w<.1||hash(i,84)>.10+.48*smooth(distance(x,y),.20,.70))continue
   const [u,v]=pix([x,y]),size=.45+hash(i,883)*1.25
   c.fillStyle='rgba(123,98,68,'+w*(.1+.26*hash(i,221))+')'
   c.beginPath();c.ellipse(u,v,size*1.45,size*.65,hash(i,486)*3,0,Math.PI*2);c.fill()
 }
 const tex=new T.CanvasTexture(canvas);tex.flipY=false;tex.anisotropy=4
 return tex
}
// Four soft projected silhouettes sampled on the curved ground as one small mesh.
function daylightShadows(){
 const pos=[],colors=[],idx=[],ink=new T.Color('#66543c')
 for(const prop of layout.props){
   const tree=prop.id==='puffTree' && [3,12].includes(prop.opts.seed)
   if(!tree && !['market-soup-cart','market-red-bakery-stall'].includes(prop.id))continue
   const size=22, first=pos.length/3
   for(let j=0;j<=size;j++)for(let i=0;i<=size;i++){
     const u=i/size*2.25-.75,v=j/size*1.8-.95
     const dx=u-.38,dz=v+.14
     const a=dx*Math.cos(prop.yaw)-dz*Math.sin(prop.yaw)
     const b=dz*Math.cos(prop.yaw)+dx*Math.sin(prop.yaw)
     const d=tree ? Math.hypot(dx/.54,dz/.40)+.06*Math.cos(5*Math.atan2(dz,dx))
       : Math.max(Math.abs(a)/.49, Math.abs(b)/.37)
     const contact=1-smooth(Math.hypot(u,v),.07,.34)
     const alpha=Math.max(contact*.32,(1-smooth(d,.83,1.18))*.30)
     pos.push(...place(studioSpot(prop.x+u,prop.z+v),.034).pos.toArray())
     colors.push(ink.r,ink.g,ink.b,alpha)
     if(i&&j){const k=first+j*(size+1)+i;idx.push(k-size-2,k-size-1,k,k-size-2,k,k-1)}
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,4));g.setIndex(idx)
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}))
 mesh.renderOrder=1
 return mesh
}
export function marketPaths(){
 const uvs=[],positions=[],colors=[],indices=[],tiles=[],earth=new T.Color('#f2d7a1')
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
 const d=distance(x,y), w=entrance(x,y)
 const margin=width+n-d
 const broken=(noise(x*3,y*3)-.5)*.22+(noise(x*11,y*11)-.5)*.10
 const path=T.MathUtils.lerp(smooth(margin,0,.25),smooth(margin+broken-.08,0,.048),w)
 uvs.push(.5+x/8.32,.5+y/8.32)
 let contact=0
 for(const f of footprints){
   const dx=x-f.x,dy=y-f.y
   const across=Math.max(0,Math.abs(dx*f.cos+dy*f.sin)-f.width*.46)
   const along=Math.max(0,Math.abs(dy*f.cos-dx*f.sin)-f.depth*.45)
   contact=Math.max(contact,1-T.MathUtils.smoothstep(Math.hypot(across,along),0,.16))
 }
 const alpha=Math.max(path,contact*.22)
 tint.copy(earth)
 if(w>0){
   const shoulder=smooth(d,.17,width-.05), patches=noise(x*2.7,y*2.7)
   tint.lerp(new T.Color('#bb9d72'),w*(.06+shoulder*.41+patches*.21))
 }
 tint.lerp(shadow, alpha ? contact*.22/alpha : 0)
 positions.push(...at(x,y,.009).pos.toArray())
 const shade=.99+.045*Math.sin(3*x+1.7*y)+.035*rand()
 colors.push(tint.r*shade,tint.g*shade,tint.b*shade,alpha)
 if(i&&j){const k=j*size+i;indices.push(k-size-1,k-size,k,k-size-1,k,k-1)}
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals()
 const dirt=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}))
 dirt.renderOrder=-1
 const palette=['#b5a28f','#d5c5ab','#c3b59e','#e0c9a5']
 for(let j=-15;j<=15;j++)for(let i=-15;i<=15;i++){
 const x=i*.235+(rand()-.5)*.12,y=j*.225+(rand()-.5)*.12
 if(Math.hypot(x,y)<.50||distance(x,y)>.41||underSlot(x,y,.09)||rand()<.27)continue
 const offset=.009-entrance(x,y)*.002
 tiles.push({rank:hash(i+76,j-38),...at(x,y,offset,rand()*6.28),sx:.16+rand()*.13,sz:.12+rand()*.08,sy:.004+rand()*.002,c:new T.Color(palette[Math.floor(rand()*palette.length)])})
 }
 const ranked=[...tiles].sort((a,b)=>a.rank-b.rank)
 const raisedCount=Math.round(tiles.length*.3)
 for(const tile of ranked.slice(0,raisedCount)){
   tile.raised=true
   tile.sy+=.006
 }
 if(typeof CanvasRenderingContext2D!=='undefined') dirt.material.map=sandDetails(tiles)
 return {tiles,dirt,shadows:daylightShadows()}
}
