/* global Image, document */
import * as T from 'three'
import {riverDir,riverHalf} from '../src/world/river.js'

// Unwrap the spherical centreline into a tabletop study, rotating its ends onto the horizontal axis.
const samples=180
const points=Array.from({length:samples+1},(_,i)=>{
  const p=riverDir(i/samples)
  return new T.Vector2(Math.atan2(p.x,p.z)*10.4*Math.cos(.15),-Math.asin(p.y)*10.4)
})
const origin=points[0].clone(), end=points.at(-1).clone().sub(origin), angle=-end.angle()
for(const p of points)p.sub(origin).rotateAround(new T.Vector2(),angle).sub(new T.Vector2(end.length()/2,0))
const bell=(u,c,w)=>Math.exp(-Math.pow((u-c)/w,2))
const elevation=u=>.14+1.1*(1-T.MathUtils.smoothstep(u,.135,.154))+.24*(1-u)
const width=u=>riverHalf(u)+1.22*bell(u,.62,.067)+.56*T.MathUtils.smoothstep(u,.84,1)
function at(i,offset,y){
  const p=points[i],d=points[Math.min(samples,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize()
  return new T.Vector3(p.x-d.y*offset,elevation(i/samples)+y,p.y+d.x*offset)
}
const scene=new T.Scene();scene.background=new T.Color('#eee6d7')
scene.add(new T.HemisphereLight(0xfff8e6,0xe4caa0,1.8))
const sun=new T.DirectionalLight(0xfff2d4,2);sun.position.set(-9,16,8);scene.add(sun)
const water=[]
function strip(i0,i1,rowSpec,waterSurface=false){
 const pos=[],colors=[],idx=[]
 for(let i=i0;i<=i1;i++){
  const rows=rowSpec(i); for(let j=0;j<rows.length;j++){
   const [offset,y,c]=rows[j];pos.push(...at(i,offset,y).toArray());colors.push(...new T.Color(c).toArray())
   if(i>i0&&j){const a=(i-i0)*rows.length+j,b=a-rows.length;idx.push(b-1,b,a,a,b-1,a-1)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals()
 const mat=waterSurface?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 scene.add(new T.Mesh(g,mat));if(waterSurface)water.push(g)
}
strip(0,samples,i=>[-1,-.78,-.38,0,.38,.78,1].map(t=>[width(i/samples)*t,0,'white']),true)
for(const sign of [-1,1])strip(0,samples,i=>{
 const w=width(i/samples),outer=w+.78+.23*Math.sin(i*.1+sign)
 return [[w,-.045,'#b4ae8b'],[w+.08,.035,'#cdbf94'],[w+.22,.068,'#a3b57b'],[outer,.095,'#a0b67a'],[outer,-.18,'#ad9171']].map(([d,h,c])=>[d*sign,h,c])
})
function oval(p,scale,color,shape){
 const m=new T.Mesh(shape,new T.MeshLambertMaterial({color,flatShading:true}));m.position.copy(p);m.scale.set(...scale);scene.add(m);return m
}
const blob=new T.IcosahedronGeometry(1,1), stem=new T.CylinderGeometry(.68,1,1,7)
for(let i=2;i<samples-1;i+=3){
 const sign=i%2?1:-1, w=width(i/samples),s=.06+.055*(.5+.5*Math.sin(i))
 oval(at(i,(w-.014)*sign,.03),[s*1.7,s*.72,s],'#aaa493',blob)
 if(i%4===0 || i%7===0){
  const p=at(i,(w+.56)*sign,.08), size=.7+.27*Math.sin(i*2)
  oval(p.clone().add(new T.Vector3(0,.24*size,0)),[.075*size,.48*size,.075*size],'#986a49',stem)
  for(const [dx,dy,dz,r] of [[0,.71,0,.39],[-.15,.59,.09,.27],[.17,.58,-.07,.26]])oval(p.clone().add(new T.Vector3(dx,dy,dz).multiplyScalar(size)),[r*size,r*size,r*size],i%3?'#94ad60':'#adbe73',blob)
 } else if(i%3===2){
  for(let j=0;j<3;j++){const m=oval(at(i,(w+.09+j*.033)*sign,.13),[.023,.23+j*.045,.023],'#809454',stem);m.rotation.z=(j-1)*.24}
 }
}
// Small broken strokes indicate direction, with a denser cluster at the waterfall foot.
const foam=new T.MeshBasicMaterial({color:'#e4f0df',transparent:true,opacity:.64})
for(let i=3;i<samples;i+=3){
 const m=new T.Mesh(blob,foam);m.position.copy(at(i,width(i/samples)*Math.sin(i*2)*.54,.017));m.scale.set(.064+(i%5)*.022,.008,.013);scene.add(m)
}
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1.5)
function shot(target,span,w,h){
 renderer.setSize(w,h,false);const half=span/2,cy=half*h/w
 const cam=new T.OrthographicCamera(-half,half,cy,-cy,.1,110);cam.position.copy(target).add(new T.Vector3(-.4,22,15));cam.lookAt(target);renderer.render(scene,cam)
 const img=new Image();img.src=renderer.domElement.toDataURL();return img
}
const palettes=[
 ['A · Sky blue',['#abdacf','#85c5d1','#62a6c3']],
 ['B · River turquoise',['#b6d9bd','#82c5bb','#529ea5']],
 ['C · Willow green',['#cbd5a8','#9abfa1','#74a796']]
]
for(const [title,pal] of palettes){
 for(const g of water){const c=g.attributes.color;for(let i=0;i<c.count;i++){const band=Math.abs(i%7-3);const rgb=new T.Color(pal[band===3?0:band===2?1:2]);c.setXYZ(i,rgb.r,rgb.g,rgb.b)}c.needsUpdate=true}
 const section=document.createElement('section'),heading=document.createElement('h2'),row=document.createElement('div');heading.textContent=title;row.className='row'
 const middle=points[Math.round(samples*.35)]
 row.append(shot(new T.Vector3(0,.28,-.05),end.length()+3.4,1020,204),shot(new T.Vector3(middle.x,.38,middle.y),5.3,408,204))
 section.append(heading,row);document.querySelector('main').append(section)
}
renderer.dispose();document.body.dataset.ready='true'
