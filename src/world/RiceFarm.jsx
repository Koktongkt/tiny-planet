import {paddyInspections,bankNoise,bankRadius} from './paddyInspections.js'
import {NPCS} from '../talk/state.js'
import {farmPoint, hutNormal, hutForward} from './farmHut.js'
// World-space planting follows the spherical terrace steps. The mill wheel rotates in its own local frame.
import React, { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mulberry32 } from './scatter.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { R, height, wind, FARM_TRAIL, PADDIES, place, pathDir, BRIDGES } from '../world.js'
import { trailTexture } from './trailTexture.js'
import { buildHouse } from '../props/houses/buildHouse.js'
import { HOUSE_STYLES } from '../props/houses/styles.js'
import { scarecrowSite, scarecrowFacing, FARM_TURN_OFF, HUT_TRAIL, nearHutTrail, hubAboveWater, millFrame, millOrigin, wheelCentre } from './millLayout.js'
import { WATER_DROP } from './shoreSetting.js'
import { WATERFALL } from './zoneLayout.js'
import { compose, makeProp, mkOutline } from '../props/kit.js'
import '../props/items/exterior.js'
import { INK, Instanced, toon } from '../common.jsx'

import { riverDir, riverLeft, RIVER_LEN } from './river.js'
import { visualGround } from './shore.js'
import { bankOffset, grassColour } from './groundGeo.js'
import { ridgeHut } from './ridgeHut.js'
import { plantGeo, plantMaterial, plantOutline, PLANT_KIND, PLANT_PALETTE } from '../art/vegetation/kit.js'
import { SWAY } from './vegLayer.js'

const bankOutline = mkOutline(.006, INK)


const timber = '#795438', trim = '#ad8052'
const material = toon('#ffffff',{vertexColors:true,side:THREE.DoubleSide})

function batch() {
  const parts = []
  function add(g, colour) {
    const flat = g.index ? g.toNonIndexed() : g
    const tint = new THREE.Color(colour), count = flat.attributes.position.count
    const colours = new Float32Array(count * 3)
    for (let i=0;i<count;i++) tint.toArray(colours,3*i)
    flat.setAttribute('color',new THREE.BufferAttribute(colours,3))
    flat.deleteAttribute('uv')
    parts.push(flat)
  }
  function box(x,y,z,w,h,d,col,rot=0) {
    add(new THREE.BoxGeometry(w,h,d).rotateZ(rot).translate(x,y,z),col)
  }
  function gradedQuad(a,b,c,d,colourA,colourB) {
    const g=new THREE.BufferGeometry().setFromPoints([a,b,c,a,c,d])
    g.computeVertexNormals()
    add(g,colourA)
    const colours=g.attributes.color, tint=new THREE.Color(colourB)
    for(const index of [2,4,5]) colours.setXYZ(index,tint.r,tint.g,tint.b)
  }
  function face(points,col) {
    const g=new THREE.BufferGeometry().setFromPoints(points)
    g.computeVertexNormals()
    add(g,col)
  }
  return {add,box,face,gradedQuad,finish:()=>mergeGeometries(parts)}
}

function ground(n,lift=0) { return n.clone().multiplyScalar(R+height(n)+lift) }
// Inverse of the tangent-plane projection used for the walkable paddy floors.

function terraceScarecrow() {
  const n=scarecrowSite, forward=scarecrowFacing
  const prop=makeProp('scarecrow',{pal:{shirt:'#657797',cuff:'#a8b6c8',denim:'#757963',denimLight:'#a8aa85',denimDark:'#565e51',ribbon:'#b98348'}})
  const frame=new THREE.Group()
  frame.add(prop)
  frame.position.copy(ground(n,.047))
  frame.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(n.clone().cross(forward),n,forward))
  prop.scale.setScalar(1.12)
  return frame
}
// Riverbank pockets between the plunge pool and the village bridge.
// Pockets are skipped inside the plunge pool's reach (the pool is wider than the river they assume), and only one
// in three keeps a bank stone. Every rng() call still happens, so the pockets that remain keep their shapes.
const pool=WATERFALL?.foot.clone().normalize(), poolReach=WATERFALL ? WATERFALL.poolR*R+.3 : 0
function millRiverBanks(mesh, planting){
  const rng=mulberry32(78511)
  let pocket=0
  for(const side of [-1,1]){
    for(let start=.165+.009*rng(); start<.323; start+=.016+.014*rng()){
      if(side===1 && Math.abs(start-.262)<.021)continue
      const length=.20+.30*rng(), width=.035+.045*rng()
      const drawn=!pool || riverDir(start).angleTo(pool)*R>poolReach, stoned=drawn && pocket++%3===0
      let previous
      for(let j=0;j<=9;j++){
        const t=j/9, u=start+t*length/RIVER_LEN
        if(u>.324)break
        const centre=riverDir(u), outward=riverLeft(u).multiplyScalar(side)
        const frame=(offset,lift)=>{
          const n=centre.clone().addScaledVector(outward,(.46+offset)/R).normalize()
          return n.multiplyScalar(R+visualGround(n)+bankOffset(offset,false)+lift)
        }
        const bell=Math.sin(Math.PI*t), crest=.048+.012*Math.sin(7*t+side)
        const topHeight=.006+bell*(.042+.014*rng())
        const crown=frame(crest+.043,.002), lip=frame(crest-width*bell,topHeight)
        const turf=lip.clone().addScaledVector(centre,-.015*bell)
        const line=turf.clone().addScaledVector(centre,-.007*bell)
        const strip=[crown,lip,turf,line,frame(-.016,-.004)]
        if(previous){
          const top=grassColour(centre,new THREE.Color()).multiplyScalar(.96+.04*rng())
          const tones=[top,'#80974e','#4b4839',j%3?'#ab8159':'#b48c64']
          if(drawn)for(let k=0;k<4;k++)mesh.face([previous[k],strip[k],strip[k+1],previous[k],strip[k+1],previous[k+1]],tones[k])
        }
        previous=strip
        if(j===3 || j===5){
          const root=frame(.10+.09*rng(),.002), n=root.clone().normalize()
          const id=j===3?'vegGrass':rng()<.20?'vegFlower':'vegTallGrass'
          const plant={...place(n,0,rng()*6),pos:root,s:.68+.18*rng(),c:new THREE.Color(id==='vegFlower'?PLANT_PALETTE.flower[0]:'#ffffff')}
          if(drawn)planting[id].push(plant)
        }
        if(j===4 || (j===7 && rng()<.42)){
          const root=frame(.018,.003), q=place(root.clone().normalize(),0,rng()*6).q
          const stone=fieldstone(.09+.10*rng(),.064+.055*rng(),.08+.06*rng(),rng)
          const tone=rng()<.5?'#969887':'#aca698'
          if(stoned && j===4)mesh.add(stone.applyQuaternion(q).translate(...root.toArray()),tone)
        }
      }
    }
  }
  const patches=[[.229,.34,.07],[.244,.29,.085],[.278,.43,.11],
    [.292,.25,.09],[.303,.38,.12],[.319,.28,.08]]
  for(const [start,length,reach] of patches){
    let last
    for(let j=0;j<=12;j++){
      const t=j/12,u=start+t*length/RIVER_LEN,n=riverDir(u),side=riverLeft(u)
      const bulge=Math.sin(Math.PI*t)**.8*(.87+.13*Math.sin(t*11+start*80))
      const level=R+height(n.clone().addScaledVector(side,.53/R).normalize())
      const at=(offset,lift)=>n.clone().addScaledVector(side,(.46+offset)/R).normalize().multiplyScalar(level+lift)
      const edge=at(.055-reach*bulge,.013-.043*bulge)
      const section=[at(.12,.003),at(.057,.034),edge,edge.clone().addScaledVector(n,-.012-.014*bulge)]
      if(last){
        const grass=grassColour(n,new THREE.Color())
        for(let k=0;k<3;k++){
          const tint=k===2?'#79834d':grass.clone().multiplyScalar(k===1?.93:1.)
          mesh.face([last[k],section[k],section[k+1],last[k],section[k+1],last[k+1]],tint)
        }
      }
      last=section
    }
  }
}
function fields() {
  const mesh=batch(),bankFaces=[],outlets=[],spillPositions=[],spillUV=[],rng=mulberry32(7462)
  const planting={vegGrass:[],vegTallGrass:[],vegFlower:[]}
  const quad=(a,b,c,d,col)=>mesh.face([a,b,c,a,c,d],col)
  for(const [k,plot] of PADDIES.entries()) {
    const at=(x,y)=>farmPoint(plot.x+plot.width*x,plot.y+plot.depth*y)
    const outletX=.15
    const opening=(r,t)=> {
      const hasGate=Math.sin(t)<0 ? k>0 : k<PADDIES.length-1
      return hasGate ? 1-THREE.MathUtils.smoothstep(Math.abs(plot.x+plot.width*r*Math.cos(t)-outletX),.035,.072) : 0
    }
    const ring=(r,t,lift)=>{
      const variation=bankNoise(k,t)
      const radius=bankRadius(k,t,r)
      const crest=THREE.MathUtils.smoothstep(r,.984,1.045)*(1-THREE.MathUtils.smoothstep(r,1.084,1.18))
      const rimLift=lift+.022*variation*crest
      return ground(at(radius*Math.cos(t),radius*Math.sin(t)),rimLift-opening(radius,t)*Math.max(0,rimLift-.044))
    }
    const profile=[
      [.58,.044,'#86c6c1'], [.88,.044,'#9ad1bd'], [.984,.044,'#b3d6af'],
      [1,.052,'#9fa86a'], [1.018,.077,'#adbd6e'], [1.052,.087,'#b6c875'],
      [1.084,.060,'#acc46a'], [1.13,.023,'#9cb965'], [1.18,-.008,'#a2c265'],
    ]
    const gauge=paddyInspections[k-1]
    if(gauge){
      const {pos,q}=place(gauge.marker,.044)
      const mark=(width,h,y,colour)=>mesh.add(new THREE.BoxGeometry(width,h,width)
        .translate(0,y,0).applyQuaternion(q).translate(pos.x,pos.y,pos.z),colour)
      mark(.017,.17,.052,'#986b41')
      for(const y of [.006,.041,.076,.111])mark(.019,.006,y,'#f3dfac')
    }
    const turfRng=mulberry32(621+k)
    for(let i=0;i<96;i++) {
      const a=i*Math.PI/48,b=(i+1)*Math.PI/48
      const middle=(a+b)*.5
      const erosion=.54+.46*THREE.MathUtils.smoothstep(bankNoise(k,middle+.45),-.25,.65)
      mesh.face([ground(at(0,0),.044),ring(.58,a,.044),ring(.58,b,.044)],profile[0][2])
      for(let j=1;j<profile.length;j++){
        const [ri,hi,ci]=profile[j-1], [ro,ho,co]=profile[j]
        const soilInner=new THREE.Color(ci),soilOuter=new THREE.Color(co)
        if(j===6 || j===7) {
          soilInner.lerp(new THREE.Color(j===6?'#abbb69':'#b98958'),erosion)
          soilOuter.lerp(new THREE.Color(j===6?'#b98958':'#b79c6b'),erosion)
        }
        const p=ring(ri,b,hi), q=ring(ri,a,hi), r=ring(ro,a,ho), s=ring(ro,b,ho)
        mesh.gradedQuad(p,q,r,s,soilInner,soilOuter)
        if(j>=3) bankFaces.push(p,q,r,p,r,s)
      }
      // The waterline band stays legible from above, where the silhouette hull is edge-on.
      const inkRadius=t=>.998-.019*Math.sin(t)**2
      quad(ring(inkRadius(a),a,.047),ring(inkRadius(b),b,.047),ring(1,b,.053),ring(1,a,.053),INK)
      // Short dark undercuts describe the edge of the turf on exposed faces.
      if(erosion>.84 && bankNoise(k,middle*2+.4)>.1) {
        mesh.face([ring(1.057,a,.086),ring(1.061,middle,.084),ring(1.057,b,.086)],INK)
      }
      if(turfRng()<.10){
        const root=ring(1.052,middle,.085)
        const frame=place(root.clone().normalize(),0,turfRng()*Math.PI*2)
        planting.vegGrass.push({...frame,pos:root,s:.65+.25*turfRng(),c:new THREE.Color('white')})
      }
    }
    for(const t of [.35,2.48,3.63,4.20+.17*k,5.36]) {
      for(let j=0;j<3;j++){
        const n=at(1.105*Math.cos(t+j*.073),1.105*Math.sin(t+j*.073)), frame=place(n,.054)
        const rock=fieldstone(.062+rng()*.051,.048+rng()*.024,.054+rng()*.026,rng)
        rock.applyQuaternion(frame.q).translate(...frame.pos.toArray())
        if(opening(1.105,t+j*.073)>.01) continue
        mesh.add(rock,['#b1a482','#baa983','#a99d77'][j])
      }
    }
    // Partly buried gravel follows the meadow slope down toward the river.
    for(let j=0;j<6;j++){
      const edgeAngle=2.77+.42*turfRng(), reach=1.12+.13*turfRng()
      const n=at(reach*Math.cos(edgeAngle),reach*Math.sin(edgeAngle))
      const frame=place(n,.008)
      const stone=fieldstone(.035+.05*turfRng(),.035,.042+.03*turfRng(),turfRng)
      stone.applyQuaternion(frame.q).translate(...frame.pos.toArray())
      mesh.add(stone,j%2?'#aca58e':'#bdb498')
    }
    // Broken sky glints occupy the open lanes between planted rows.
    for(let i=0;i<7;i++) {
      const cy=(i%4-1.5)*.32, cx=.48*Math.sin(i*2.9+k), width=.075+.08*turfRng()
      const glint=(x,y)=>ground(at(cx+x,cy+y),.047)
      mesh.face([glint(-width,0),glint(-width*.35,-.016),glint(width,.006),
        glint(-width,0),glint(width,.006),glint(width*.15,.015)],i%2?'#b4ddd0':'#c3e2d3')
    }
    // Small groups leave most of the dry verge open.
    for(const [group,t] of [2.75+.12*k,4.02+.17*k,5.73-.13*k,.65+.13*k].entries()){
      for(let j=0;j<3;j++){
        const angle=t+(j-1)*.081+.035*(turfRng()-.5), spread=1.19+.09*turfRng()
        const n=at(spread*Math.cos(angle),spread*Math.sin(angle))
        const id=j===1 && group!==1?'vegFlower':j===2?'vegTallGrass':'vegGrass'
        const tint=id==='vegFlower'?PLANT_PALETTE.flower[(k+group)%3]:'#ffffff'
        planting[id].push({...place(n,.006,turfRng()*Math.PI*2),s:.76+.23*turfRng(),c:new THREE.Color(tint)})
      }
    }
    // Straight planted rows end inside the closed shoreline, with a clear margin of water.
    for(let row=0;row<5;row++){
      const y=(row-2)*.32, span=.87*Math.sqrt(1-y*y)
      const count=Math.max(3,Math.round(span*plot.width*24))
      for(let j=0;j<count;j++){
        const x=((j+.5)/count*2-1)*span
        const n=at(x,y),{pos,q}=place(n,.044)
        const v=(x,y,z)=>new THREE.Vector3(x,y,z).applyQuaternion(q).add(pos)
        const size=.85+.32*rng()
        // The mature rows carry bowed golden panicles where the farmers gather rice.
        if((k===1 || k===2) && row===3){
          const stalk=v(0,.14,0), tip=v(.035,.12,0)
          mesh.face([v(-.003,0,0),v(.003,0,0),stalk,stalk,v(.020,.149,.004),tip], '#cfad59')
          mesh.face([stalk,v(.020,.139,-.005),tip], '#e6c56e')
        }
        for(let l=0;l<5;l++) {
          const angle=l*2.4+j, dx=Math.cos(angle),dz=Math.sin(angle)
          const h=size*(.085+.04*rng()),reach=size*(.027+.025*rng())
          const root=v(0,0,0), knee=v(dx*.011,h*.70,dz*.011)
          const left=v(dx*.013-dz*.009,h*.62,dz*.013+dx*.009)
          const right=v(dx*.013+dz*.009,h*.62,dz*.013-dx*.009)
          const tip=v(dx*reach,h,dz*reach)
          mesh.face([root,left,knee,knee,left,tip],l%2?'#799c44':'#92af4c')
          mesh.face([root,knee,right,right,knee,tip],l%2?'#b4c962':'#c8d374')
        }
      }
    }
    if(k===0) continue
    const lower=PADDIES[k-1]
    const shoreY=(p,sign)=>p.y+sign*p.depth*Math.sqrt(1-((outletX-p.x)/p.width)**2)
    const sourceY=shoreY(plot,-1), lowerBank=shoreY(lower,1), targetY=lowerBank-.035
    outlets.push(place(farmPoint(outletX,targetY),.049))
    // Follow both berms, spilling over the lip and into the receiving pool.
    const rows=[[sourceY+.018,.046,.020],[sourceY,.080,.022],[sourceY-.010,.095,.022],
      [lowerBank+.014,.089,.025],[lowerBank,.073,.026],[targetY,.047,.029]]
    const lipHeight=height(farmPoint(outletX,sourceY))+.095
    const poolHeight=height(farmPoint(outletX,targetY))+.047
    let previous
    for(const [row,[y,lift,half]] of rows.entries()){
      const fall=THREE.MathUtils.clamp((sourceY-.010-y)/(sourceY-.010-targetY),0,1)
      const pair=[-half,half].map(dx=>{
        const n=farmPoint(outletX+dx,y), bed=height(n)+lift
        const level=row>1 ? Math.max(bed,THREE.MathUtils.lerp(lipHeight,poolHeight,fall*fall)) : bed
        return n.multiplyScalar(R+level)
      })
      if(previous){
        for(const [points,col,v] of [[previous,0,row-1],[previous,1,row-1],[pair,1,row],
          [previous,0,row-1],[pair,1,row],[pair,0,row]]){
          spillPositions.push(...points[col].toArray())
          spillUV.push(col,v/(rows.length-1))
        }
      }
      previous=pair
    }
    const gate=place(farmPoint(outletX,sourceY),.078)
    const across=farmPoint(outletX+.015,sourceY).sub(gate.n).projectOnPlane(gate.n).normalize()
    gate.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across,gate.n,across.clone().cross(gate.n)))
    const gateBox=(x,y,z,w,h,d,col)=>mesh.add(new THREE.BoxGeometry(w,h,d).translate(x,y,z).applyQuaternion(gate.q).translate(...gate.pos.toArray()),col)
    for(const x of [-.07,.07]) gateBox(x,.05,0,.022,.16,.026,timber)
    gateBox(0,.12,0,.18,.026,.043,trim)
    for(let plank=0;plank<2;plank++)gateBox(0,.05+plank*.03,0,.13,.027,.019,'#966d46')
    gateBox(0,.098,0,.024,.105,.023,trim)
    gateBox(0,.15,0,.069,.014,.018,'#64513d')
  }
  millRiverBanks(mesh,planting)
  // The verge groups and bank tufts stay off the hut trail (.15 either side of its centreline).
  for(const id in planting)planting[id]=planting[id].filter(item=>!nearHutTrail(item.pos,.21))
  const banks=new THREE.BufferGeometry().setFromPoints(bankFaces)
  banks.computeVertexNormals()
  const spills=new THREE.BufferGeometry()
  spills.setAttribute('position',new THREE.Float32BufferAttribute(spillPositions,3))
  spills.setAttribute('uv',new THREE.Float32BufferAttribute(spillUV,2))
  spills.computeVertexNormals()
  return { body:mesh.finish(), banks, outlets, planting, spills }
}
function approachPath(trail=false) {
  const positions=[],uv=[],colours=[],indices=[]
  const start = BRIDGES[0].t + (trail ? FARM_TURN_OFF.hut : FARM_TURN_OFF.mill)
  const road=pathDir(start), along=pathDir(start+.001).sub(road).projectOnPlane(road).normalize()
  const inward=road.clone().cross(along).normalize()
  const stepFront=(z)=>new THREE.Vector3(millStyle.door.u,0,z).applyQuaternion(millFrame).add(millOrigin).normalize()
  const stepZ=millStyle.body.d/2+.075+(millStyle.door.steps-1)*.09+.055
  const aim=trail?farmPoint(.10,-1.22):stepFront(stepZ+.32)
  if(inward.dot(aim)<0)inward.negate()
  const mouth=road.clone().addScaledVector(inward,.095/R).normalize()
  const lead=mouth.clone().addScaledVector(inward,.12/R).addScaledVector(along,.075/R).normalize()
  const points=trail
    ? HUT_TRAIL.map(n=>n.clone())
    : new THREE.CatmullRomCurve3([mouth,lead,stepFront(stepZ+.32),stepFront(stepZ+.15),stepFront(stepZ-.035)]).getSpacedPoints(48)
  points.forEach(n=>n.normalize())
  const centreTint=new THREE.Color('#f2d7a1'), vergeTint=centreTint.clone().lerp(new THREE.Color('#bb9d72'),.43)
  const cross=[-1,-.65,0,.65,1], tint=new THREE.Color()
  const halfWidth=.15
  let length=0
  for(let i=0;i<points.length;i++){
    const n=points[i]
    if(i) length+=n.angleTo(points[i-1])*R
    const side=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).cross(n).normalize()
    for(const [j,u] of cross.entries()){
      // Tuck each mouth below the road surface so its cut edge cannot cross the road.
      const lift=.005+.006*THREE.MathUtils.smoothstep(length,.18,.35)+.002*(1-u*u)
      const point=ground(n.clone().addScaledVector(side,u*halfWidth/R).normalize(),lift)
      positions.push(...point.toArray())
      uv.push((u+1)/2,length*1.65)
      tint.copy(centreTint).lerp(vergeTint,THREE.MathUtils.smoothstep(Math.abs(u),.32,.97))
      colours.push(tint.r,tint.g,tint.b)
      if(i && j){const a=(i-1)*cross.length+j-1,b=a+cross.length; indices.push(a,a+1,b,a+1,b+1,b)}
    }
  }
  const path=new THREE.BufferGeometry()
  path.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  path.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  path.setAttribute('color',new THREE.Float32BufferAttribute(colours,3))
  path.setIndex(indices)
  path.computeVertexNormals()
  return path
}

// Built by the same timber, shingle, window and door builders as the square cottages.
const cottage=HOUSE_STYLES['terracotta-lantern']
const millStyle={
  ...cottage,id:'riverside-millhouse',name:'Riverside millhouse',
  body:{...cottage.body,w:.71,d:.65,rise:.35},
  colors:{...cottage.colors,wall:'#eed6ac',roof:'#606d81',roof2:'#758096',roof3:'#505d72',roofEdge:'#435065',door:'#96704b',doorLine:'#664d37'},
  extras:[{type:'lantern',face:'front',u:-.24,y:.36},{type:'barrel',at:[.40,.22]}]
}
// Fracture each corner independently; the freshly chipped upper arrises catch the daylight.
function fieldstone(w,h,d,rng) {
  const cut=()=>.15+.30*rng()
  const outline=[[-1+cut(),-1],[-1,-1+cut()],[-1,1-cut()],[-1+cut(),1],
    [1-cut(),1],[1,1-cut()],[1,-1+cut()],[1-cut(),-1]]
  const positions=[],indices=[]
  for(const [scale,elevation] of [[.88,-.5],[1,-.26],[.98,.25],[.84,.5]]){
    for(const [x,z] of outline){
      positions.push(x*w*.5*(scale+.045*(rng()-.5)),h*(elevation+.13*(rng()-.5)),z*d*.5*(scale+.05*(rng()-.5)))
    }
  }
  for(let ring=0;ring<3;ring++)for(let i=0;i<8;i++){
    const a=8*ring+i,b=8*ring+(i+1)%8
    indices.push(a,b,b+8,a,b+8,a+8)
  }
  for(let i=1;i<7;i++)indices.push(24,24+i,25+i,0,i+1,i)
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  g.setIndex(indices)
  const stone=g.toNonIndexed()
  stone.computeVertexNormals()
  return stone
}
function bearings() {
  const m=batch(), b=m.box, {x,y,z}=wheelCentre
  b(0,-.048,0,.716,.14,.654,'#998b78')
  // One exposed shaft runs across the daylight gap into a bearing on the mill wall.
  const outside=x-.17, wall=-.34
  m.add(new THREE.CylinderGeometry(.026,.026,wall-outside,12).rotateZ(Math.PI/2)
    .translate((outside+wall)/2,y,z),'#675343')
  b(wall,y,z,.08,.145,.15,timber)
  const rng=mulberry32(4271)
  const limestone=['#deddd3','#d5d7d2','#e4e2d8','#c7ccc8','#dddcd7','#d7d4c9']
  for(const ax of [outside,x+.18]){
    // A recessed bed of mortar fills the gaps behind the uneven faces.
    b(ax,y-.257,z,.084,.392,.64,'#92958e')
    for(let course=0;course<4;course++){
      const length=.78-course*.016, count=course%2 ? 5 : 4
      const joints=Array.from({length:count+1},(_,i)=>i===0||i===count?i/count:(i+.6*(rng()-.5))/count)
      for(let i=1;i<=count;i++){
        const lo=joints[i-1],hi=joints[i], along=((lo+hi)/2-.5)*length
        // The shoulders step down from the timber bearing towards the water.
        const crown=course===3 ? .022*(1-Math.min(1,Math.abs(along)/.22)) : 0
        const stone=fieldstone(.138+.015*rng(),.089+crown,(hi-lo)*length-.003,rng)
        stone.rotateY((rng()-.5)*.09).rotateX((rng()-.5)*.052)
        stone.translate(ax+(rng()-.5)*.009,y-.304+course*.079+crown*.5+(rng()-.5)*.009,z+along)
        // Ink only short stretches along exposed bevels; leave the mortar and pale faces visible.
        if((i+course)%3!==0){
          const bevel=(16+(i*3+course)%8)*6, pos=stone.attributes.position
          const point=offset=>new THREE.Vector3().fromBufferAttribute(pos,bevel+offset)
          const topA=point(5),topB=point(2),bottomA=point(0),bottomB=point(1)
          const lift=point(1).sub(point(0)).cross(point(2).sub(point(0))).normalize().multiplyScalar(.00045)
          const start=topA.clone().lerp(topB,.09).add(lift), end=topA.clone().lerp(topB,.91).add(lift)
          const inner=topA.clone().lerp(topB,.51).lerp(bottomA.lerp(bottomB,.51),.14).add(lift)
          m.face([start,end,inner],'#79766a')
        }
        const colour=new THREE.Color(limestone[Math.floor(rng()*limestone.length)])
        m.add(stone,colour.multiplyScalar(course===0 ? .79 : 1))
      }
    }
    b(ax,y-.018,z,.124,.032,.25,trim)
    b(ax,y+.005,z,.092,.062,.085,'#574c42')
  }
  return m.finish()
}
function wheel() {
  const m=batch()
  const ink='#563e32', iron='#665a4d'
  for(const z of [-.061,.061]){
    for(const radius of [.188,.224]) m.add(new THREE.TorusGeometry(radius,.005,5,40).translate(0,0,z),ink)
  }
  for(const z of [-.049,.049]) m.add(new THREE.TorusGeometry(.207,.018,5,32).translate(0,0,z),trim)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    m.add(new THREE.CylinderGeometry(.007,.007,.012,6).rotateX(Math.PI/2).translate(-.204*Math.sin(a),.204*Math.cos(a),.065),iron)
    m.box(-.225*Math.sin(a),.225*Math.cos(a),0,.058,.006,.134,ink,a)
    if(i<6){
      m.box(0,0,0,.029,.417,.036,ink,a)
      m.box(0,0,.006,.020,.403,.038,trim,a)
    }
    m.box(-.217*Math.sin(a),.217*Math.cos(a),0,.058,.023,.128,trim,a)
  }
  m.add(new THREE.CylinderGeometry(.044,.044,.19,10).rotateX(Math.PI/2),timber)
  m.add(new THREE.CylinderGeometry(.031,.031,.21,12).rotateX(Math.PI/2),iron)
  return m.finish()
}
const wheelScale=1.46, paddleRadius=.228*wheelScale, bladePitch=Math.PI/6
const exitAngle=Math.PI+Math.acos(hubAboveWater/paddleRadius)
const contactZ=Math.sqrt(paddleRadius*paddleRadius-hubAboveWater*hubAboveWater)

// A short crescent drawn on the water, opening upstream. Copies expand and fade by thinning.
function wakeArc() {
  const g=new THREE.BufferGeometry(), pos=[], idx=[]
  for(let i=0;i<=16;i++){
    const t=i/16, angle=(t-.5)*2.65
    for(const radius of [1,1-.10*Math.sin(Math.PI*t)])pos.push(radius*Math.sin(angle),0,radius*Math.cos(angle))
    if(i) { const j=i*2;idx.push(j-2,j-1,j,j,j-1,j+1) }
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
  return g
}

// Two tapered shoulders trail each blade. A gap across the crest lets the bed show through.
function paddleCrest(){
  const positions=[],indices=[]
  for(const [start,end] of [[-1,-.29],[-.12,.85]]){
    const first=positions.length/3
    for(let i=0;i<=12;i++){
      const t=i/12,x=start+(end-start)*t
      const z=.85-.88*x*x+.18*x+.08*Math.sin(x*5.)
      const width=.23*Math.sin(Math.PI*t)
      positions.push(x,0,z,x,0,z-width)
      if(i){const a=first+2*i;indices.push(a-2,a-1,a,a,a-1,a+1)}
    }
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  return geometry
}

function PaddleWater({rotor}) {
  const drops=useRef(), ripples=useRef()
  const fx=useMemo(()=>{
    const scratch=new THREE.Object3D()
    const sample=wheelCentre.clone().add(new THREE.Vector3(0,-hubAboveWater,.65)).applyQuaternion(millFrame).add(millOrigin)
    const slope=(R+height(sample.clone().normalize())-WATER_DROP-.012-sample.length())/.65
    const reflection=toon('#a4ccc4',{side:THREE.DoubleSide,transparent:true,opacity:.68,depthWrite:false})
    return {scratch,slope,arc:paddleCrest(),reflection,drop:new THREE.IcosahedronGeometry(1,0),foam:toon('#d0f1e9',{side:THREE.DoubleSide})}
  },[])
  useFrame((_,dt)=>{
    if(!rotor.current || !drops.current || !ripples.current)return
    const angle=rotor.current.rotation.z=(rotor.current.rotation.z+Math.min(dt,.1)*.63)%(Math.PI*2)
    const beat=THREE.MathUtils.euclideanModulo((angle-exitAngle)/bladePitch,1)
    const entryBeat=THREE.MathUtils.euclideanModulo((angle-(2*Math.PI-exitAngle))/bladePitch,1)
    const o=fx.scratch
    for(let i=0;i<8;i++){
      const phase=i<4?entryBeat:beat
      const t=THREE.MathUtils.clamp((phase-(i%3)*.035)/.72,0,1)
      const spread=((i*7)%11-5)/5
      const z=(i<4?-contactZ:contactZ)+t*(.085+.04*(i%3))
      o.position.set(spread*(.06+.038*t),fx.slope*z+(.065+.016*(i%4))*4*t*(1-t),z)
      const size=.011*Math.sin(Math.PI*t)
      o.scale.set(size,size*1.45,size);o.updateMatrix();drops.current.setMatrixAt(i,o.matrix)
    }
    for(let i=0;i<3;i++){
      const t=(beat+i)/3, z=contactZ+.44*t
      o.rotation.y=.12*Math.sin(t*3.)+.10*Math.sin(z*12.)
      o.position.set(.023*Math.sin(t*4.),.009+fx.slope*z,z)
      o.scale.set(.086+.083*t,1,(.03+.024*t)*Math.sin(Math.PI*t))
      o.updateMatrix();ripples.current.setMatrixAt(i,o.matrix)
    }
    for(let i=0;i<4;i++){
      const side=i<2?-1:1, t=(wind.time.value*.48+(i%2)*.5)%1
      const z=.39+.17*t
      o.position.set(side*(.18+.025*Math.sin(t*Math.PI*2)),.009+fx.slope*z,z)
      o.rotation.y=side*(.7+t*2.1)
      const fade=Math.sin(Math.PI*t)
      o.scale.set(.042*fade,1,.026*fade);o.updateMatrix();ripples.current.setMatrixAt(i+3,o.matrix)
    }
    o.rotation.y=0
    drops.current.instanceMatrix.needsUpdate=true;ripples.current.instanceMatrix.needsUpdate=true
  })
  return <group position={[wheelCentre.x,wheelCentre.y-hubAboveWater,wheelCentre.z]}>
    <instancedMesh ref={drops} args={[fx.drop,fx.foam,8]} frustumCulled={false}/>
    <instancedMesh ref={ripples} args={[fx.arc,fx.reflection,7]} frustumCulled={false}/>
  </group>
}
function GateFlow({geometry}) {
  const material=useMemo(()=>{
    const mat=toon('#9bd0c4',{side:THREE.DoubleSide})
    mat.onBeforeCompile=shader=>{
      shader.uniforms.gateTime=wind.time
      shader.vertexShader='varying vec2 gateUV;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n gateUV=uv;')
      shader.fragmentShader='varying vec2 gateUV; uniform float gateTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float pulse=smoothstep(.75,.99,sin(8.*gateUV.y-3.8*gateTime+.65*sin(5.*gateUV.x)));
        diffuseColor.rgb+=vec3(.19,.19,.16)*pulse*sin(3.14159*gateUV.x);`)
    }
    return mat
  },[])
  return <mesh geometry={geometry} material={material}/>
}
function PaddyRipples({outlets}) {
  const rings=useRef()
  const fx=useMemo(()=>({arc:wakeArc(),colour:toon('#c8e8de',{side:THREE.DoubleSide}),pose:new THREE.Object3D()}),[])
  useFrame(({clock})=>{
    for(const [i,frame] of outlets.entries())for(let j=0;j<2;j++){
      const phase=(clock.elapsedTime*.55+j*.5+i*.17)%1, pose=fx.pose
      pose.position.copy(frame.pos)
      pose.quaternion.copy(frame.q)
      pose.scale.set(.038+.12*phase,1,.022+.077*phase)
      pose.updateMatrix()
      rings.current.setMatrixAt(i*2+j,pose.matrix)
    }
    rings.current.instanceMatrix.needsUpdate=true
  })
  return <instancedMesh ref={rings} args={[fx.arc,fx.colour,outlets.length*2]} frustumCulled={false}/>
}
function FieldPlants({id,items}){
  const art=useMemo(()=>{
    const kind=PLANT_KIND[id], sway=SWAY[id], close=plantGeo(id,0)
    return {geo:close.body,lo:plantGeo(id,1).body,lo2:plantGeo(id,2).body,
      mat:plantMaterial(sway,id==='vegFlower',kind),hull:{geo:close.outline,mat:plantOutline(sway,kind)}}
  },[id])
  return <Instanced items={items} {...art} minCluster={1}/>
}
function pathHut(){
  const n=hutNormal, forward=hutForward
  const hut=ridgeHut()
  hut.scale.x=1.3
  hut.position.copy(ground(n,.012))
  hut.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(n.clone().cross(forward),n,forward))
  // Seat each post independently on the uneven ridge below the level deck.
  hut.updateMatrixWorld(true)
  const feet=compose(k=>{
    for(const x of [-.387,.387]) for(const z of [-.244,.244]){
      const corner=hut.localToWorld(new THREE.Vector3(x,0,z))
      const base=hut.worldToLocal(ground(corner.normalize(),-.022)).y
      if(base>=0) continue
      k.box([.050,-base+.012,.050],[x,base*.5,z],'post',{r:.004,seg:1})
      k.box([.10,.053,.09],[x,base+.026,z],'stone',{r:.014,seg:1})
    }
  },{post:'#875b3b',stone:'#b5ad96'})
  hut.add(feet)
  return hut
}
export function RiceFarm() {
  const geometry=useMemo(()=>({fields:fields(),hut:pathHut(),scarecrow:terraceScarecrow(),path:mergeGeometries([approachPath(),approachPath(true)]),house:buildHouse(millStyle),bearings:bearings(),wheel:wheel()}),[])
  const pathMaterial=useMemo(()=>toon('#ffffff',{vertexColors:true,map:trailTexture(),alphaTest:.48,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),[])
  const rotor=useRef()
  useFrame((_,dt)=>{
    const farmer=NPCS.find(n=>n.key==='farmer')
    const t=farmer?.st.act==='repairScarecrow'?farmer.st.farmTime:0
    const tug=THREE.MathUtils.smoothstep(t,2.2,3)*(1-THREE.MathUtils.smoothstep(t,3.4,4))
    const post=geometry.scarecrow.children[0]
    post.rotation.z=THREE.MathUtils.damp(post.rotation.z,.095*tug,10,dt)
  })
  return <><primitive object={geometry.hut}/>
    {Object.entries(geometry.fields.planting).map(([id,items])=><FieldPlants key={id} id={id} items={items}/>)}
    <primitive object={geometry.scarecrow}/><mesh geometry={geometry.fields.body} material={material}/>
    <mesh geometry={geometry.fields.banks} material={bankOutline}/>
    <GateFlow geometry={geometry.fields.spills}/>
    <PaddyRipples outlets={geometry.fields.outlets}/>
    <mesh geometry={geometry.path} material={pathMaterial}/>
    <group position={millOrigin} quaternion={millFrame}>
      <primitive object={geometry.house}/>
      <mesh geometry={geometry.bearings} material={material}/>
      <group position={wheelCentre} rotation={[0,-Math.PI/2,0]}><mesh ref={rotor} name="Mill waterwheel" scale={wheelScale} geometry={geometry.wheel} material={material}/></group>
      <PaddleWater rotor={rotor}/>
    </group></>
}
