// Where the meadow's small animals live and how each of them likes to spend its time (KT approved the map, 23 December
// 2026). Coordinates are the mill yard's: east and north, world units (world/meadowLayout.js millYard).
import {R} from '../world.js'
import {millYard,inField,pathGrass,HOLLOWS,COUNTRYSIDE} from '../world/meadowLayout.js'
import {insideBlocker,legBlocked,actors} from '../world/blockers.js'

export const PATCH=.8 // how far from home an idle animal wanders
/** shy: how close she may come. rest, run, call: how much it likes to doze, dash about and visit a neighbour. joy: how
 * often a dash ends in a happy leap. */
export const MEADOW_HOMES=[
  {kind:'rabbit',name:'bold',at:[-1.34,-.6],shy:.24,rest:.1,run:.12,call:.3,wait:3.4,joy:.45},
  {kind:'rabbit',name:'shy',at:[-3.1,3.1],shy:.95,rest:.2,run:.05,call:.15,wait:4.4},
  {kind:'rabbit',name:'sleepy',at:[-2.7,-3.2],shy:.34,rest:.62,run:.02,call:.1,wait:6.5},
  {kind:'rabbit',name:'curious',at:[3.9,.3],shy:.3,rest:.08,run:.1,call:.25,wait:3,follow:true},
  {kind:'rabbit',name:'racer',at:[1.1,-2.5],shy:.5,rest:.05,run:.5,call:.35,wait:2.6,joy:.2},
  {kind:'bird',name:'mill pair',at:[2,1.75],mate:6,wait:5},
  {kind:'bird',name:'mill pair',at:[2.25,1.6],mate:5,wait:7},
  {kind:'bird',name:'flower pair',at:[-2.6,1.35],mate:8,wait:6},
  {kind:'bird',name:'flower pair',at:[-2.35,1.5],mate:7,wait:4.6},
  {kind:'bird',name:'ridge loner',at:[-3.45,1.72],perch:'ridgeHay',wait:8},
  {kind:'bird',name:'kite loner',at:[5.3,1.75],perch:'millHay',wait:6.4},
]
// where a bird lands on a pile of hay (countryside.js): the top of the mill's third bale, or of one bale in a pair
const TOPS={millHay:[0,.6],ridgeHay:[.174,.319]} // across the pile, up
export const perchOf=what=>{
  const b=COUNTRYSIDE.find(c=>c.what===what);if(!b)return
  const [x,lift]=TOPS[what]
  return {n:b.n.clone().addScaledVector(b.n.clone().cross(b.fwd),x/R).normalize(),lift}
}
/** may a small animal stand here? off solids, mown paths, the resting hollows and other animals */
export const goodSpot=(n,a,grow=.077)=>inField(n,-.03)&&pathGrass(n)>.72&&!insideBlocker(n,{who:'pet',grow})&&
  HOLLOWS.every(h=>h.distanceTo(n)*R>.34)&&actors.available(n,a.r+.02,a)
export const clearLeg=(from,to)=>!legBlocked(from,to,{who:'pet',grow:.085})
export const homeOf=({at:[x,y]})=>millYard(x,y)
/** the closest free animal of a kind within reach, or null: nothing is ever called across the whole field */
export function nearest(list,rabbit,n,reach,free=()=>true){
  let best=null,dist=reach
  for(const a of list){const d=a.rabbit===rabbit&&free(a)?a.n.distanceTo(n)*R:9;if(d<dist){best=a;dist=d}}
  return best
}
