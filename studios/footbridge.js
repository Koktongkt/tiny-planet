/* global document, window */
import * as T from 'three'
import { BRIDGES, R, height, streamNear } from '../src/world.js'
import { visualGround, WATER_DROP } from '../src/world/shore.js'
import { grassColour, bankOffset } from '../src/world/groundGeo.js'
import { trailGeometry, footbridgeGeometry } from '../src/riverProps.jsx'

const b = BRIDGES[0], origin = b.c.clone().multiplyScalar(R + height(b.c))
const frame = new T.Matrix4().makeBasis(b.side, b.c, b.tan).setPosition(origin)
const local = frame.clone().invert(), X = .92, Z = 1.48
const scene = new T.Scene()
scene.background = new T.Color('#f5f0e5')
const renderer = new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true})
renderer.setSize(1350,880)
renderer.localClippingEnabled = true
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
document.body.append(renderer.domElement)
function mesh(g, mat) {
  const o = new T.Mesh(g,mat)
  o.castShadow = o.receiveShadow = true
  scene.add(o)
  return o
}
const paint = () => new T.MeshStandardMaterial({vertexColors:true, roughness:.95,side:T.DoubleSide})
const mat = color => new T.MeshStandardMaterial({color,roughness:.95,side:T.DoubleSide})
const vector = (x,z) => b.c.clone().addScaledVector(b.side,x/R).addScaledVector(b.tan,z/R).normalize()
function point(x,z,kind) {
  const n = vector(x,z), sn = streamNear(n), gap = sn.d-sn.half
  const h = kind === 'water' ? height(n)-WATER_DROP-.012 : visualGround(n)+bankOffset(gap,false)
  return n.multiplyScalar(R+h).applyMatrix4(local)
}
function grid(kind) {
  const pos=[], colors=[], indices=[], nx=92, nz=148, color=new T.Color()
  const mid=new T.Color('#418f84'), shallow=new T.Color('#96c3a1'), clay=new T.Color('#bf996d')
  for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++){
    const x=(2*i/nx-1)*X, z=(2*j/nz-1)*Z, n=vector(x,z), sn=streamNear(n)
    const gap=sn.d-sn.half
    const p=point(x,z,kind)
    if(kind==='water' && gap>0) p.y-=Math.min(.32,gap*4)
    pos.push(...p.toArray())
    if(kind==='water') color.copy(mid).lerp(shallow,T.MathUtils.smoothstep(gap,-.2,.01))
    else grassColour(n,color,height(n)).lerp(clay,1-T.MathUtils.smoothstep(gap,-.02,.055))
    colors.push(...color.toArray())
    if(i&&j){const k=j*(nx+1)+i;indices.push(k-nx-2,k-1,k,k-nx-2,k,k-nx-1)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals()
  mesh(g,paint())
}
grid('ground');grid('water')
const trail=trailGeometry().toNonIndexed().applyMatrix4(local), xyz=trail.attributes.position, rgb=trail.attributes.color
const pos=[],col=[]
for(let i=0;i<xyz.count;i+=3){
  if([i,i+1,i+2].some(k=>Math.abs(xyz.getX(k))>X+.25 || Math.abs(xyz.getZ(k))>Z+.25))continue
  for(let k=i;k<i+3;k++){pos.push(xyz.getX(k),xyz.getY(k),xyz.getZ(k));col.push(rgb.getX(k),rgb.getY(k),rgb.getZ(k))}
}
const ribbon=new T.BufferGeometry()
ribbon.setAttribute('position',new T.Float32BufferAttribute(pos,3));ribbon.setAttribute('color',new T.Float32BufferAttribute(col,3));ribbon.computeVertexNormals()
const pathMaterial=paint()
pathMaterial.clippingPlanes=[[1,0,X],[-1,0,X],[0,1,Z],[0,-1,Z]].map(([x,z,span])=>
  new T.Plane(new T.Vector3(x,span/R,z),span*origin.length()/R).normalize())
mesh(ribbon,pathMaterial)
mesh(footbridgeGeometry(b),paint())
// Give the cutaway vertical faces along the sampled terrain boundary.
const rim=[]
for(let i=0;i<100;i++)rim.push([-X+2*X*i/100,-Z])
for(let i=0;i<140;i++)rim.push([X,-Z+2*Z*i/140])
for(let i=0;i<100;i++)rim.push([X-2*X*i/100,Z])
for(let i=0;i<140;i++)rim.push([-X,Z-2*Z*i/140])
const wall=[]
for(let i=0;i<rim.length;i++){
  const a=point(...rim[i],'ground'),c=point(...rim[(i+1)%rim.length],'ground')
  const d=a.clone(), e=c.clone();d.y=e.y=-.46
  for(const v of [a,c,e,a,e,d])wall.push(...v.toArray())
}
const faces=new T.BufferGeometry();faces.setAttribute('position',new T.Float32BufferAttribute(wall,3));faces.computeVertexNormals();mesh(faces,mat('#ae8963'))
const floor=mesh(new T.PlaneGeometry(200,200),mat('#f5f0e5'));floor.castShadow=false;floor.rotation.x=-Math.PI/2;floor.position.y=-.464
scene.add(new T.HemisphereLight(0xfffaef,0xffe6ca,1.65))
const sun=new T.DirectionalLight(0xffefd3,2.4);sun.position.set(-2,4,-2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-2.7,right:2.7,top:2.7,bottom:-2.7,near:.1,far:12});sun.shadow.normalBias=.001;scene.add(sun)
function render(top=false){
 const w=top?3.85:4.08,h=w*880/1350,cam=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,30)
 cam.position.set(...(top?[3,6,1.25]:[3.7,2.8,2.15]));cam.lookAt(0,-.09,0);renderer.render(scene,cam)
}
window.renderBridge=render;render();document.body.dataset.ready='true'
