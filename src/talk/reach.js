// How near somebody is for a chat. The harbour's counters keep the player further from Nagi and Mio than an arm's
// reach, so while either is at work the front of the counter counts as well. (Masaru's own rule: npc/masaruCompany.js)
import {Vector3} from 'three'
import {R} from '../world.js'
import {stalls} from '../world/harbourPlan.js'

export const REACH=.62
const LEAN=.15 // they lean over from a little behind the edge, so a customer beside the player comes first
const counters={nagi:stalls[0],mio:stalls[1]}, side=new Vector3()
/** `apart`: how far the player is from the person themselves */
export function talkReach(npc,player,apart){
  const stall=npc.w.vendor&&counters[npc.key]
  if(!stall||!player||!npc.n||npc.n.distanceToSquared(npc.w.plan.day.n)>(.1/R)**2)return apart
  const z=player.dot(stall.fwd)*R
  if(player.dot(stall.n)<.98||z<stall.hd)return apart
  const x=Math.abs(player.dot(side.crossVectors(stall.n,stall.fwd)))*R
  return Math.min(apart,Math.hypot(z-stall.hd+LEAN,Math.max(0,x-stall.hw)))
}
