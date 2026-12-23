import {Vector3,Matrix4} from 'three'
import {slideDoors} from '../art/train/heritage.js'
import {G,count,take,emit} from '../game/store.js'
import {R,height} from '../world.js'
import {stationLevel} from './stationFloor.js'
import {halts} from './railReview.js'
import {railPoint,railBehind,railTangent,railHeight,railTour,lonAtArc,reviewScale} from './railway.js'
import {journey} from './passenger.js'

const wallet={rides:()=>G.s.train.rides,coins:()=>count('coin'),pay(cost){
  if(cost)take('coin',cost)
  G.s.train.rides++
  emit()
}}
const platforms=halts.map(({lon,side,access})=>{
  const sign=access===0?1:-1
  const wait=railPoint(railBehind(lon,-side*sign*.26),side*.354)
  const f=new Vector3().copy(railTangent(lon))
  const outward=railPoint(lon,side*.4).projectOnPlane(railPoint(lon,0)).normalize()
  const companion=railPoint(railBehind(lon,-side*sign*.49),side*.41)
  return {wait,companion,f,outward,sign}
})

export const stopIds=['village','lake','harbour','forest','meadow']
export const platformPosition=id=>platforms[stopIds.indexOf(id)]?.wait.clone()
export function atPlatform(n,index){
  return !!n && !!platforms[index] && n.distanceToSquared(platforms[index].wait)*R*R<.43**2 && stationLevel(n)!==null
}
export function createPreview(start){
  const j=journey(railTour,start,wallet)
  const right=new Vector3(),basis=new Matrix4()
  const view=new Array(8)
  const tick=j.advance
  j.companion=()=>platforms[j.station].companion
  j.near=false
  j.advance=dt=>{tick(dt);j.refresh?.()}
  j.doors=car=>slideDoors(car,halts[j.stop]?.side??0,j.door)
  const board=j.board
  j.board=()=>j.near && board()
  const fade=platformFade()
  j.dispose=fade.dispose
  j.place=(P,obj)=>{
    const {wait,outward,f,sign}=platforms[j.station]
    const leaving=j.mode==='alighting'
    fade.apply(obj,j.visibility)
    if(j.mode==='platform' && j.initialised && !j.landing){
      if(!j.live || j.menu)j.near=atPlatform(P.n,j.station)
      return false
    }
    j.landing=leaving
    j.initialised=true
    P.target=null;P.vy=0;P.gs=0;P.v=0;P.move=0;P.stepK=0
    if(j.mode==='boarding')return true
    if(j.mode==='riding'){
      P.n.copy(railPoint(railBehind(lonAtArc(railTour.position(j.time)),.88*reviewScale.length),0))
      P.h=0
      return true
    }
    P.n.copy(wait)
    const y=stationLevel(wait)??railHeight(halts[j.station].lon)+.062
    P.h=y-height(wait)
    const direction=leaving || j.arrived ? 1 : -1
    P.fwd.copy(outward).multiplyScalar(direction)
    P.fwd.addScaledVector(f,direction*halts[j.station].side*sign*1.45).projectOnPlane(wait).normalize()
    P.face.copy(P.fwd)
    obj.position.copy(wait).multiplyScalar(R+y+.005)
    obj.quaternion.setFromRotationMatrix(basis.makeBasis(right.crossVectors(wait,P.fwd),wait,P.fwd))
    j.near=true
    return true
  }
  j.camera=()=>{
    const i=j.mode==='riding'?j.leg:j.station
    if(j.mode!=='riding'||j.stop>=0)return platformViews[i]
    // Keep the whole train in view on approach and across the lake outlet.
    if(i===1)return j.progress<.24?lake:j.progress<.49?bend:j.progress<.81?bridge:port
    view[0]=lonAtArc(railTour.position(j.time))
    view[1]=.6;view[2]=-3.15;view[3]=2.2;view[4]=1.55;view[5]=0;view[6]=.23;view[7]=47
    return view
  }
  return j
}
const platformViews=halts.map(({lon,side,access})=>[lon,side*(access===0?-1.65:1.65),side*1.15,1.03,0,side*.23,.32,37])
// Look past the end of each shelter so the posts never hide the threshold.
platformViews[1]=[halts[1].lon,-.85,1.75,.81,0,.26,.34,39]
platformViews[2]=[halts[2].lon,.5,1.52,.68,.12,.33,.27,41]
const lake=[.785,-.5,-3.1,1.45,.56,0,.3,45]
const bend=[1.08,-.3,-2.54,2.83,.33,0,.23,45]
const bridge=[1.51,-.21,-3.14,1.55,.08,0,.14,45]
const port=[1.91,-.25,-3.42,2.35,.45,0,.12,46]

// Share one screen-space mask across the body, outlines and contact shadow.
// Keep the originals untouched, including materials shared with villagers.
function platformFade(){
  const opacity={value:1},copies=new Map(),originals=new Map()
  function mask(base){
    if(copies.has(base))return copies.get(base)
    const mat=base.clone()
    if(base.isShaderMaterial)mat.uniforms={...base.uniforms}
    mat.onBeforeCompile=(shader,renderer)=>{
      base.onBeforeCompile.call(mat,shader,renderer)
      shader.uniforms.uRailVisibility=opacity
      shader.fragmentShader='uniform float uRailVisibility;\n'+shader.fragmentShader.replace(/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/,m=>m+`
        float threshold=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
        if(threshold>=uRailVisibility)discard;
      `)
    }
    mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-rail-fade'
    copies.set(base,mat)
    return mat
  }
  function restore(){
    for(const [mesh,base] of originals)mesh.material=base
    originals.clear()
  }
  return {
    apply(obj,value){
      obj.visible=value>0
      opacity.value=value
      if(value===0||value===1){if(originals.size)restore();return}
      if(originals.size)return
      obj.traverse(mesh=>{
        if(!mesh.material)return
        originals.set(mesh,mesh.material)
        mesh.material=Array.isArray(mesh.material)?mesh.material.map(mask):mask(mesh.material)
      })
    },
    dispose(){restore();for(const mat of copies.values())mat.dispose();copies.clear()}
  }
}
