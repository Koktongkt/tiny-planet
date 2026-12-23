// One set of tangent planes drives the visible planks and actor contacts.
import {Vector3} from 'three'
import {R} from '../world.js'
import {halts} from './railReview.js'
import {railTerrain,railBehind,railPoint,railTangent,railHeight,padOffset,vergeHeight} from './railway.js'

export const deckRise=.062

function platform({lon,side,access,length}){
  const top=railHeight(lon)+deckRise, boards=[]
  function board(l,x,w,d,y,depth,run,index){
    const n=railPoint(l,x)
    const f=new Vector3().copy(railTangent(l)).projectOnPlane(n).normalize()
    boards.push({l,x,w,d,y,depth,n,f,across:n.clone().cross(f),run,index})
  }
  for(let j=0;j<16;j++)board(railBehind(lon,(j-7.5)*.08),side*padOffset,.34,.078,top,.186,0,j)
  // The shorter runs follow the curve. Keep the existing back path connected.
  for(const run of [-1,1,2]){
    const rear=run===2
    const at=t=>rear ? railBehind(lon,-access) : railBehind(lon,-run*(.64+t))
    const off=t=>side*(padOffset+(rear?.17+t:0))
    let distance=rear?length:.36
    const drop=t=>top-vergeHeight(at(t),off(t))
    if(!rear && drop(distance)>.148)distance=.45
    const count=rear?Math.ceil(length/.094):Math.round(distance/.09)
    const pitch=distance/count, rise=drop(distance)/(count+1)
    for(let j=0;j<count;j++){
      const t=(j+.5)*pitch, y=top-rise*(j+1)
      const depth=Math.max(.055,y-vergeHeight(at(t),off(t))+.038)
      board(at(t),off(t),rear?pitch+.002:.292,rear?.27:pitch+.004,y,depth,run,j)
    }
  }
  return {centre:railPoint(lon,side*padOffset),boards}
}
let layout
export function stationPlatforms(){
  return layout ??= halts.map(platform)
}

export function stationLevel(n){
  if(!railTerrain)return null
  let level=null
  for(const stop of stationPlatforms()){
    if(stop.centre.dot(n)<.989)continue
    for(const b of stop.boards){
      // Radial intersection with the actual flat top. Bridge narrow seams
      // and use the upper surface when two boards overlap at a nosing.
      const r=(R+b.y)/b.n.dot(n)
      if(Math.abs(b.f.dot(n))*r>b.d*.5+.005 || Math.abs(b.across.dot(n))*r>b.w*.5+.005)continue
      level=Math.max(level??-Infinity,r-R)
    }
  }
  return level
}
