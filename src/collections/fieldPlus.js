import {R,around,height,dir,ZONES} from '../world.js'
import {bankPoint} from '../world/paddyChores.js'
import {pt} from '../beefarm/layout.js'
import {millYard} from '../world/meadowLayout.js'
import {woodAt} from '../world/forestLayout.js'
import {grovePoint} from '../world/birchGrove.js'
import {KX} from '../world/dunes.js'

import { plan, extraDays } from './fieldConditions.js'
export { sources, plan, rareDays, spring, inWindow, bonus, harvestBonuses } from './fieldConditions.js'

const row=(z,i,centres)=>{
 switch(z){
 case 'forest':return woodAt(...[[-1.8,.8],[2.5,-1.1],[-3,.4],[1.4,-2.1],[-2.4,1.2],[.2,1.35],[2.8,1.8]][i])
 case 'meadow':return millYard(...[[1.1,.24],[1.6,.54],[2.3,.23],[1.8,.14],[-1.3,.5],[.9,-1.8],[.25,-1.9],[-1.6,-.65],[-2.2,-.7],[2,-1.5],[.1,1.8],[-.5,1.7],[-2,2.3]][i]).n
 case 'grove':return grovePoint(...[[.62,.72],[.95,-.75],[-.15,.95],[.1,-.85],[-.75,1.65],[1.6,1.35],[-1.25,.62],[0,2.1],[1.3,.75]][i])
 case 'farm':return pt(...[[-.24,-1.87],[-1.12,-.81],[.78,-.89]][i])
 case 'terraces':return bankPoint(i%4,i<4?-.04:3.34,1.37)
 case 'lake':return around(centres.lake,ZONES.lake.r+.014,.34+i*.69)
 case 'coast':{const [lon,dx,y]=[[-1.62,-.45,.25],[-1.62,-1,.12],[-1.62,.55,1.25],[-1.62,2.75,.2],[.02,1,.1],[.02,1.75,.15],[2.72,.15,.85],[2.72,.9,.15]][i];return dir(-.804+y/R,lon+dx/KX)}
 case 'harbour':return dir(i%2?-.845:-.824,(i%2?2.156:1.027)+.04*(Math.floor(i/2)-2.5))
 default:return around(centres.cliff,ZONES.cliff.r+.04,i*2.05)
 }
}
export function extraSpots(centres){
 return Object.entries(plan).flatMap(([zone,items])=>items.split(' ').map((item,i)=>{
  const n=row(zone,i,centres),pos=n.clone().multiplyScalar(R+height(n))
  return {id:'plus-'+item+'-'+i,item,n,pos,stand:n,standPos:pos,spin:i*2.4+.51,s:1,zone,extra:true,days:extraDays(item)}
 }))
}
