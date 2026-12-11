import React, { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { Character, spec } from '../../GhibliPerson.jsx'
import { NATSU, batch, skirtSurface, sock } from './ChibiNatsu.jsx'
import { makeHeadSDF, makeFace } from './castFace.jsx'
import { helmetGeo, part, tagAW, mergeHair, makeHairMat, makeHairInk, sm } from './castHair.js'

import {FamilyProps,YuiGround,yuiPose,yuiLife} from './YuiActions.jsx'

const green = '#788b4d', ivory = '#fff3d9', skin = '#f4c297'
const chestnut = '#894b24'
// The head keeps its own silhouette where it overlaps the ears.
const baseBody = { ...NATSU.body, head:1.47, headS:[.99,1,1], armA:.48, headUp:.010,
  hand:.76, handL:.82, headStrict:.036, cheek:[.004,-.0235,.018,.044,.030,.033,.011,0],
  lumps:[[-.040,.022,.031,.015,.026,.015],[-.049,.023,.017,.009,.018,.012],[-.033,.023,.016,.017,.023,.012,.028]],
  midface:[
    ...NATSU.body.midface.map(([y,z,...shape])=>[y+.0035,z-.001,...shape]),
    // A small, centred tip blends into the existing profile just above the mouth.
    [-.0292,.0538,.0055,.0044,.0068,.0012],
  ],
  headInkScale:.38 }
const faceWidth=.92
const [cx,cy,cz,rx,...jaw]=baseBody.cheek
const body={...baseBody, headS:[baseBody.headS[0]*faceWidth,1,1],
  cheek:[cx*faceWidth,cy,cz,rx*faceWidth,...jaw],
  lumps:baseBody.lumps.map(([y,z,xr,yr,zr,k,x=0])=>[y,z,xr*faceWidth,yr,zr,k,x*faceWidth])}
const headDistance=makeHeadSDF(baseBody)
const S = spec(body)
const face = makeFace({kind:'yui', shape:body, fy0:-.068, eyeS:1.09, blush:.85,
  featOff:{blushColor:'#f49e73',eyeDx:.0009, eyeDy:.0021, browDy:.003, brow:{color:'#714124'}, mouth:.0068, mouthW:1.62, nose:.0042, button:true, glint:.65, hl2:.36, linerWing:true, softDoubleLid:true, linerDown:.10, iris:{edge:"#442c23",top:"#50321f",mid:"#94653b",glow:"#bd9259",pupil:"#312018"}}})
const sphere = new THREE.SphereGeometry(1, 24, 16)
function oval(x,y,z,w,h,d,tilt=0) {
  return sphere.clone().scale(w,h,d).rotateZ(tilt).translate(x,y,z)
}
// The scalp follows the hairline underneath the overlapping fringe.
const shell = helmetGeo({headSDF:headDistance, RH:[.074,.077,.070], HC:[0,.004,-.004],
  locks:[], baseY:a=>.042-.058*sm(.66,1.42,a)-.034*sm(1.65,2.45,a),
  grooves:false, tuck:0, fl:0, flBack:0, hang:.94, pole:1, lip:.0013, NT:28})

// Each lock is a closed, curved ribbon. The front arches outward, while
// the underside turns back at the tip and meets the scalp at the root.
function fringeLock(left,right,tip,tipAz,sweep,layer){
  const pos=[],tones=[],idx=[],rows=36,sides=40
  const middle=(left+right)/2, half=(right-left)/2
  for(let j=0;j<=rows;j++){
    const t=j/rows, taper=sm(.63,1,t)
    const center=middle+sweep*(1-t)**1.45+(tipAz-middle)*sm(.30,.91,t)+.045*taper*(1-sm(.70,1,Math.abs(tipAz)))
    const width=half*(1+.12*(1-sm(.35,.75,t)))*(1-.955*taper)
    // The leading locks emerge below the crown and inboard of the temple volume.
    const temple=sm(.73,1.02,Math.abs(tipAz))
    for(let i=0;i<sides;i++){
      const ring=2*Math.PI*i/sides,u=Math.cos(ring),depth=Math.sin(ring)
      const rootTheta=.30+.12*Math.min(1.4,Math.abs(middle+u*half))
      const theta=rootTheta+(Math.acos((tip-.004)/.074)-rootTheta)*t
      const az=center+width*u
      const lift=(.0016+layer*.00052)*sm(.15,.68,t)
      const thickness=(.00065+.00125*Math.sin(Math.PI*t))*(1-.94*taper)
      const radius=.071-.0035*(1-sm(.02,.55,t))+lift+thickness*depth-.010*temple*taper
      const x=Math.sin(az)*radius*Math.sin(theta)
      const y=.004+(.075-.0035*(1-sm(.02,.55,t))+lift*.76+thickness*.78*depth)*Math.cos(theta)
      const z=-.004+Math.cos(az)*radius*Math.sin(theta)
      // At the roots, follow the crown and emerge along a single sweeping arc.
      const crownEdge=.60+.24*(1-Math.cos(az))
      const crownWeight=.76*(1-sm(crownEdge+.06,crownEdge+.36,theta))
      const crownBulge=.026*(1-sm(.2,1.2,Math.abs(az)))*sm(.55,1.3,theta)
      const crownRadius=1+crownBulge+.14*(theta-crownEdge)+.003*depth
      const crownX=.074*crownRadius*Math.sin(theta)*Math.sin(az)
      const crownY=.004+.077*crownRadius*Math.cos(theta)
      const crownZ=-.004+.070*crownRadius*Math.sin(theta)*Math.cos(az)
      pos.push(THREE.MathUtils.lerp(x,crownX,crownWeight),THREE.MathUtils.lerp(y,crownY,crownWeight),THREE.MathUtils.lerp(z,crownZ,crownWeight))
      // A warm edge along the overlap carries the sweep down from the crown.
      const border=sm(.76,.98,Math.abs(u))*sm(.06,.46,t)
      const sheen=Math.max(0,depth)**4*Math.exp(-((t-.41)**2)/.025)
      tones.push(.45*border-.95*sheen)
      if(j){const k=j*sides+i,n=j*sides+(i+1)%sides;idx.push(k-sides,k,n,n,n-sides,k-sides)}
    }
  }
  for(let i=1;i<sides-1;i++)idx.push(0,i,i+1,rows*sides,rows*sides+i+1,rows*sides+i)
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  g.setAttribute('aSkin',new THREE.Float32BufferAttribute(tones,1))
  g.setIndex(idx)
  g.computeVertexNormals()
  // Winding on the forward surface is outward on both temples.
  const k=(rows/2*sides+sides/4), n=new THREE.Vector3().fromBufferAttribute(g.attributes.normal,k)
  if(n.dot(new THREE.Vector3().fromBufferAttribute(g.attributes.position,k))<0){
    for(let i=0;i<idx.length;i+=3) [idx[i],idx[i+1]]=[idx[i+1],idx[i]]
    g.setIndex(idx);g.computeVertexNormals()
  }
  return tagAW(g,()=>[0,0])
}
const fringe=mergeHair([
  fringeLock(-1.31,-.84,-.035,-1.035,.47,0),
  fringeLock(.87,1.31,-.035,1.035,-.49,0),
  fringeLock(-1.12,-.28,-.0005,-.95,.47,1),
  fringeLock(-.59,-.02,.011,-.15,.26,2),
  fringeLock(-.29,.40,.007,.23,-.19,3),
  fringeLock(.28,1.13,-.0035,.99,-.49,1),
])
// Comb both back sections toward the low plaits, with a shallow centre part from crown to nape.
const scalp=shell.attributes.position, tones=shell.attributes.aSkin
for(let i=0;i<scalp.count;i++){
  const x=scalp.getX(i), y=scalp.getY(i), z=scalp.getZ(i)
  // Keep the exposed crown readable as swept hair where the bangs emerge.
  const az=Math.atan2(x,z+.004), strand=Math.cos(8*az+1.9*sm(.076,.013,y))
  if(z>0) tones.setX(i,Math.max(tones.getX(i),.27*sm(.92,1,strand)*sm(.078,.043,y)))
  const rear=sm(-.004,-.032,z)
  if(rear===0) continue
  const middle=Math.exp(-(x*x)/.000009)
  const sweep=Math.cos(100*(y+.85*Math.abs(x))+.45)
  const channel=rear*(middle+.48*Math.max(0,sweep)**16)
  scalp.setZ(i,z+.003*channel)
  tones.setX(i,Math.min(.42,tones.getX(i)+.38*channel))
}
shell.computeVertexNormals()
const parts = [shell], ribbons = []
for (const side of [-1,1]) {
  // Interlacing tapered lobes follow the plait from behind the ear to the bow.
  for (let i=0;i<7;i++) {
    const u=i/6, dir=i%2?1:-1
    parts.push(part(sphere,[side*(.049+.027*u+dir*.0027),-.033-.060*u,-.030+.026*u],
      [.0135-u*.004,.015-u*.003,.011-u*.002],[.25,0,side*dir*.53]))
  }
  const x=side*.077, y=-.096
  parts.push(part(sphere,[x+side*.002,y-.014,-.001],[.008,.016,.007],[.12,0,-side*.19]))
  for (const wing of [-1,1]) {
    const loop=sphere.clone(), v=loop.attributes.position
    for(let i=0;i<v.count;i++){
      const u=(v.getX(i)+1)*.5, spread=.002+.008*u
      v.setXYZ(i,x+wing*(.002+.018*u),y+.002*u+v.getY(i)*spread,.008+v.getZ(i)*.004)
    }
    // A mirrored mesh needs a mirrored winding for its outer face.
    if(wing<0){ const indices=loop.index.array
      for(let i=0;i<indices.length;i+=3) [indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]]
    }
    loop.computeVertexNormals()
    ribbons.push([loop,'#65843b',false])
  }
  ribbons.push([oval(x,y,.009,.0045,.005,.0035),'#7e984c',false])
}
// A shallow forward-facing dish sits behind the jaw on each side.
const earGeometry=sphere.clone()
const earColors=[]
const earCenter=new THREE.Vector3(.053,-.023,-.001)
const earScale=new THREE.Vector3(.011,.013,.0078)
const earRotation=new THREE.Euler(0,.47,-.14)
const contactInk=new THREE.Color('#50342a')
const rim=new THREE.Color(skin), fold=new THREE.Color('#d59670')
const ep=earGeometry.attributes.position
for(let i=0;i<ep.count;i++){
  const x=ep.getX(i), y=ep.getY(i), z=ep.getZ(i)
  const bowl=Math.exp(-((x-.13)**2/.20+(y-.12)**2/.34))*sm(.15,.8,z)
  ep.setZ(i,z-.24*bowl)
  const world=new THREE.Vector3(x,y,ep.getZ(i)).multiply(earScale).applyEuler(earRotation).add(earCenter)
  const distance=headDistance(world.x,world.y,world.z)
  const contact=1-sm(.0001,.0015,distance)
  earColors.push(...rim.clone().lerp(fold,.80*bowl).lerp(contactInk,contact).toArray())
}
earGeometry.setAttribute('color',new THREE.Float32BufferAttribute(earColors,3))
earGeometry.computeVertexNormals()
const earMaterial=new THREE.MeshBasicMaterial({vertexColors:true})
const earEdge=new THREE.MeshBasicMaterial({color:'#533529',side:THREE.BackSide})
function Ears(){
  return [-1,1].map(side=><group key={side} position={[side*earCenter.x,earCenter.y,earCenter.z]} scale={[side,1,1]}><group rotation={earRotation} scale={earScale}>
    <mesh geometry={earGeometry} material={earMaterial}/>
    <mesh geometry={earGeometry} material={earEdge} scale={[1.075,1.055,1.07]}/>
  </group></group>)
}
const hair = mergeHair(parts.map(p=>tagAW(p,()=>[0,0])))
const offsets = new Float32Array(12)
const brown = makeHairMat(skin,chestnut,'#ac693b',offsets,undefined,false,16)
const fringeMat=makeHairMat(skin,chestnut,'#af6939',offsets,undefined,true)
// Ink the intersection with the crown on the fringe surface itself.
fringeMat.fragmentShader=fringeMat.fragmentShader.replace('gl_FragColor = vec4(c, 1.);', `
  vec3 scalp=(vO-vec3(0.,.004,-.004))/vec3(.074,.077,.070);
  float theta=acos(clamp(normalize(scalp).y,-1.,1.));
  float seamAz=abs(atan(scalp.x,scalp.z));
  float bulge=.026*(1.-smoothstep(.2,1.2,seamAz))*smoothstep(.55,1.3,theta);
  float gap=length(scalp)-1.-bulge;
  float pen=max(.001,fwidth(gap));
  float seam=1.-smoothstep(.60*pen,2.55*pen,abs(gap));
  c=mix(c,vec3(.014,.009,.007),.98*seam*smoothstep(.023,.035,vO.y));
  gl_FragColor = vec4(c,1.);`)
const ink = makeHairInk(offsets)
ink.uniforms.uT.value *= .36
// The crown seam already inks the roots. Reserve the expanded hull for the tips.
const fringeInk=ink.clone()
fringeInk.vertexShader=fringeInk.vertexShader.replace('n*uT*sil','n*uT*(1.-smoothstep(.021,.034,position.y))*sil')
const bow = batch(ribbons)
function Hair({set}) {
  return <group ref={set('hair')} scale={[faceWidth,1,1]}><mesh geometry={hair} material={brown}/><mesh geometry={hair} material={ink}/><mesh name="yui-fringe" geometry={fringe} material={fringeMat}/><mesh geometry={fringe} material={fringeInk}/><Ears/><primitive object={bow.clone()}/></group>
}
const cfg = {name:'Yui', age:'kid', body, walk:{...NATSU.walk,idle:undefined}, hair:{style:'chibi',c:chestnut},
  outfit:{...NATSU.outfit, skin, top:green, bottom:green, shoe:'#ad5037'},
  ext:{act:yuiPose,life:(B,st,dt,t,refs,mem)=>yuiLife(B,st,dt,t,refs,mem,S),HandR:FamilyProps,Face:face,Hair,sleeveGeo:NATSU.ext.sleeveGeo}}
// Broad panels turn in at each pleat, leaving a narrow crease visible from the orbit camera.
function skirt() {
  const g=skirtSurface(0,1,0,18,8), p=g.attributes.position
  for (let i=0;i<p.count;i++) {
    const x=p.getX(i), z=p.getZ(i)-.004, a=Math.atan2(x,z/.86)
    const t=Math.min(1,Math.max(0,(S.bellyY+.006-p.getY(i))/(S.bellyY-S.knY-.004)))
    const fold=.009*t**.7*(.2-Math.max(0,Math.cos(a*8+.65))**10)
    p.setXYZ(i,x+fold*Math.sin(a),p.getY(i),z+.004+fold*Math.cos(a)*.86)
  }
  g.computeVertexNormals()
  const result=batch([[g,green]])
  const mesh=result.children[0].geometry, pos=mesh.attributes.position, color=mesh.attributes.color
  for(let i=0;i<pos.count;i++){
    const a=Math.atan2(pos.getX(i),(pos.getZ(i)-.004)/.86)
    const crease=Math.max(0,Math.cos(a*8+.65))**22
    const waist=1-sm(.0005,.0028,Math.abs(pos.getY(i)-S.bellyY-.006))
    const shade=1-.30*crease-.20*waist
    color.setXYZ(i,color.getX(i)*shade,color.getY(i)*shade,color.getZ(i)*shade)
  }
  return result
}
function shoe(side) {
  // The rounded toe rises in front of the sock. The arched band runs
  // around the instep and meets the quarter on each side.
  // Cross sections form a continuous leather upper, from the heel to a domed toe.
  const sections=[[-.025,.003,.006],[-.022,.015,.018],[-.015,.021,.022],
    [-.004,.023,.021],[.012,.024,.018],[.024,.025,.019],[.034,.025,.0195],
    [.042,.022,.0175],[.049,.015,.013],[.052,.002,.006]]
  const pos=[], index=[], ring=36
  for(const [row,[z,width,height]] of sections.entries()){
    for(let j=0;j<ring;j++){
      const a=2*Math.PI*j/ring
      pos.push(width*Math.cos(a),-.006+height*(1+Math.sin(a))*.68,z)
      if(row){
        const k=row*ring+j,n=row*ring+(j+1)%ring
        index.push(k-ring,n-ring,n,k-ring,n,k)
      }
    }
  }
  for (const row of [0,sections.length-1]){
    const [z,,height]=sections[row], center=pos.length/3
    pos.push(0,-.006+height*.68,z)
    for(let j=0;j<ring;j++){
      const a=row*ring+j,b=row*ring+(j+1)%ring
      if(row===0) index.push(center,b,a)
      else index.push(center,a,b)
    }
  }
  const upper=new THREE.BufferGeometry()
  upper.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  upper.setIndex(index)
  upper.computeVertexNormals()
  const sole=oval(0,-.007,.013,.025,.005,.039)
  const vamp=sphere.clone().scale(.018,.010,.018).rotateX(.5).translate(0,.0175,.014)
  const arc=new THREE.CatmullRomCurve3([[-.023,.010,.022],[-.019,.024,.018],
    [-.010,.028,.017],[0,.0295,.017],[.010,.028,.017],[.019,.024,.018],[.023,.010,.022]]
    .map(([x,y,z])=>new THREE.Vector3(x,y,z)))
  const strap=new THREE.TubeGeometry(arc,26,.0029,10,false)
  const g=batch([[sole,'#703728',false],[upper,'#b94a33',false],
    [vamp,'#fff0d6',false],[strap,'#9c3526',false],
    [oval(side*.022,.020,.022,.003,.003,.003),'#da9f67',false]])
  g.position.y=body.footY-body.anY
  return g
}
function fingers(side,k) {
  const entries=[[oval(0,-.005,.004,.012,.013,.008,0),skin,false]]
  for(const [i,length] of [.016,.018,.0168,.013].entries()){
    const x=(i-1.5)*.0054
    entries.push([oval(side*x,-.010-length*.38,.001-.001*i,.00365,length*.66,.0038,side*(.025*i-.055)),'#c58b6f',false])
    entries.push([oval(side*x,-.009-length*.38,.003-.001*i,
      .00335,length*.66,.0038,side*(.025*i-.055)),skin,false])
  }
  entries.push([oval(-side*.010,-.002,.007,.0046,.010,.0045,-side*.47),skin,false])
  const hand=batch(entries)
  hand.position.copy(S['hd'+k]).sub(S['el'+k])
  hand.rotation.z=side*.22
  return hand
}
function collar() {
  const entries = []
  for (const side of [-1,1]) {
    entries.push([sphere.clone().scale(.018,.005,.022).rotateX(.57).rotateZ(-side*.16)
      .translate(side*.015,S.neckY-.004,.024),ivory,false])
  }
  entries.push([sphere.clone().scale(.030,.004,.014).rotateX(-.33).translate(0,S.neckY+.002,-.018),ivory,false])
  entries.push([new THREE.TorusGeometry(.026,.0038,8,48).rotateX(Math.PI/2+.24)
    .translate(0,S.neckY,.007),ivory,false])
  return batch(entries)
}
export default function ChibiYui({st, scale=1.078, res=84}) {
  const root=useRef()
  useLayoutEffect(()=>{
    const attached=[]
    function add(name,g,absolute=false) {
      const bone=root.current.getObjectByName(name)
      if(absolute) g.position.y-=bone.userData.rest.y
      bone.add(g)
      attached.push(g)
    }
    add('hips',skirt(),true)
    add('chest',collar(),true)
    for(const side of [-1,1]){
      const k=side<0?'L':'R'
      add('sh'+k+'n',sock(side))
      add('ft'+k,shoe(side))
      add('fo'+k,fingers(side,k))
    }
    return ()=>attached.forEach(g=>{g.removeFromParent();g.traverse(o=>o.geometry?.dispose())})
  },[])
  return <group ref={root}><Character cfg={cfg} st={st} scale={scale} res={res}/><YuiGround st={st}/></group>
}
