// Social actions only use the person already in conversation. No route changes.
import {addHearts,plainGift,PREFS} from './friendship.js'
import {planKey,goals,giftQuests} from '../collections/fieldLessons.js'
import {FISH_IDS} from '../game/fishTable.js'
import {TOOLS} from '../game/items.js'
import plans from '../collections/islandPlan.json' with {type:'json'}
import {canDeliver} from './errands.js'
import {gossipToday} from '../stories/things/after.js'

const menu=new Map(plans.filter(p=>['Meals & snacks','Drinks'].includes(p.category)).map(p=>[p.id,p]))
const equipment=new Set([...TOOLS,...plans.filter(p=>p.category==='Tools & equipment'&&p.id!=='basket').map(p=>p.id)])
const tutors={vase:'Professor Hoshino',lens:'Professor Hoshino',case:'Professor Hoshino',tile:'Professor Hoshino',bell:'Professor Hoshino',teaset:'Professor Hoshino',mask:'Professor Hoshino',arch:'Professor Hoshino',album:'Sota',post:'Mr. Tanabe',lookout:'Mina'}
export const giftAllowed=id=>!equipment.has(id)&&!equipment.has(planKey(id))
export function giftLesson(book,person,id,day){
  const item=planKey(id)
  book.gift(person,item)
  for(const r of plans)if(r.quest?.[0]===person&&giftQuests[r.id]===item)book.progress(r.id,day)
}
export function teaching(book,person){
  return plans.filter(p=>p.gift?.[0]===person||p.quest?.[0]===person||tutors[p.id]===person)
    .map(p=>({id:p.id,name:p.name,known:book.known.has(p.id),item:p.gift?.[1]||giftQuests[p.id]||p.study?.[0],
      study:p.study?.[0],hint:p.quest?.[1]||p.study?.[1],count:book.count(p.id),total:goals[p.id]}))
}
export function nearby(actor,player){
  if(!actor?.ready||!actor.w||actor.pendingModel||actor.w.busy||actor.w.event||!player)return false
  if(typeof actor.distance==='function')return actor.distance(player)<.68
  if(!actor.obj?.visible||!player.wPos)return false
  return actor.obj.getWorldPosition(player.wPos.clone()).distanceTo(player.wPos)<.72
}
export function options(s,npc,person,book){
  const open=Object.keys(s.inv).filter(id=>s.inv[id]>0&&!s.satchel.favourites.includes(id))
  return {
    lessons:teaching(book,person).map(r=>({...r,held:open.find(id=>planKey(id)===r.item)})),
    meals:open.filter(id=>menu.has(planKey(id))),
    requests:s.errands.list.filter(e=>!e.done&&!e.mention&&e.day===s.day&&e.npcId===npc)
      .map(e=>({...e,ready:canDeliver(e,s.inv)&&e.wants.every(w=>open.includes(w.itemId))})),
    shared:s.taken['meal:'+npc]===s.day, fished:s.taken['cast:'+npc]===s.day
  }
}
/** what she can do about a lesson right now: 'study', 'give', or nothing yet (its hint says what to bring) */
export function lessonStep(s,npc,r){
  if(r.known)return null
  if(r.study)return s.inv[r.study]>0||s.museum.donated[r.study]!=null?'study':null
  return r.held&&!s.friends.list[npc]?.giftedToday&&giftAllowed(r.held)?'give':null
}
// The round buttons beside the talk box (docs/characters/village-talk.md), in order. One shows only when it leads
// somewhere: `ready` marks the ones she has everything for. canFish: she stands by open water with her rod.
export function things(s,npc,person,book,{canFish=false}={}){
  const {lessons,meals,requests,shared,fished}=options(s,npc,person,book),left=lessons.filter(r=>!r.known)
  const list=[
    !s.friends.list[npc]?.giftedToday&&['gift','Gift','gift'],
    !shared&&meals.length>0&&['meal','Eat together',meals[0]],
    left.length>0&&['learn','Learn','recipes',left.some(r=>lessonStep(s,npc,r))],
    requests.length>0&&['favour','Favour',requests[0].wants[0].itemId,requests.some(r=>r.accepted&&r.ready)],
    canFish&&!fished&&['angler','fisherman'].includes(npc)&&['fish','Fish together','rod'],
    npc==='scholar'&&['museum','Museum','vase'],
    npc==='masaru'&&s.stories?.gloves?.done!=null&&['wares','Shelf','shelf'],
    npc==='old lady'&&gossipToday(s,PREFS)&&['gossip','Gossip','talk',true],
    npc==='dock boy'&&s.stories?.sock?.done!=null&&['race','Race','path'],
    npc==='miller girl'&&s.stories?.ribbons?.done!=null&&['tomorrow','Tomorrow?','nap'],
  ]
  return list.filter(Boolean).map(([id,label,art,ready=false])=>({id,label,art,ready}))
}
export function shareMeal(s,npc,id,book){
  if(!menu.has(planKey(id))||s.taken['meal:'+npc]===s.day||!(s.inv[id]>0)||s.satchel.favourites.includes(id))return false
  if(!--s.inv[id])delete s.inv[id]
  s.taken['meal:'+npc]=s.day
  addHearts(s.friends,npc,.5,s.day)
  if(['teacup','pine_tea','matcha','wildcup','iced','yuzucup','springcup'].includes(plainGift(id)))book.progress('springcup',npc)
  return true
}
export function finishOuting(s,npc,fishId){
  if(!FISH_IDS.includes(fishId)||!['angler','fisherman'].includes(npc)||s.taken['cast:'+npc]===s.day)return false
  s.taken['cast:'+npc]=s.day
  addHearts(s.friends,npc,.5,s.day)
  return true
}
