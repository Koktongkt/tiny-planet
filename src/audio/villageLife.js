import { footfall, FITTED_LAND } from '../world/footfall.js'
import { spatial } from './spatial.js'
import { banks } from './reactionIndex.js'
import { hobbySound } from '../animation/hobby.js'
import { hobbyClips, recordedHobbies } from './hobbyClips.js'

function present(npc){
  return npc.ready!==false&&npc.obj?.visible!==false&&!npc.w?.talking&&npc.st&&npc.n
}
const jobOf=st=>st.shop?.name||st.shop?.action||st.act
export function contact(st){
  const job=jobOf(st),t=st.shop?.t??st.teaTime
  if(st.service||st.company||st.talking)return
  if(st.hobby?.heard)return st.hobby.heard(st.hobby)
  if(st.hobby)return st.move<.12?hobbySound(st.hobby):undefined
  if(st.life?.fid==='notebook'&&st.life.book>.9)return ['write',Math.floor(st.life.fu/1.25)]
  if(st.quayJob&&st.shop?.action&&st.act==='look'&&st.move<=.12){
    const u=st.shop.u
    if(u>.71&&u<.83&&['arrange','pack','sort','rod','ice'].includes(job))return ['crate',0]
    if(job==='weigh'&&u>.36&&u<.46)return ['cup',0]
    if(['wipe','polish'].includes(job)&&u>.25&&u<.68)return ['sweep',Math.floor(u*4)]
  }
  if(st.masaru?.write>.4)return ['write',Math.floor(st.masaru.stroke*3)]
  if(job==='sweep'&&t<5.85)return ['sweep',Math.floor(t*1.45)]
  if(job==='delivery'&&t>=4.64&&t<5.12)return ['crate',0]
  if(job==='restock'&&t%2.65>1.95&&t%2.65<2.35)return ['cup',Math.floor(t/2.65)]
  if(job==='straighten'&&t%1.43>1.03&&t<2.92)return ['cup',Math.floor(t/1.43)]
  if(st.move>.1||st.actW<.35)return
  if(job==='teaPour'){
    if(t>1.45&&t<1.78)return ['pour',0]
    if(t>3.72&&t<4.08)return ['cup',0]
  }
  if(job==='sprinkle'&&st.millCarry==='can'&&st.millTime>.24&&st.millTime<4.1)return ['pour',Math.floor((st.millTime-.24)/1.9)]
  if(job==='knead'&&st.kneadPush>.82)return ['dough',0]
  if(job==='hoe'&&st.farmTime%2.6>1.29&&st.farmTime%2.6<1.66)return ['soil',0]
  if(job==='fishStraighten')return ['crate',0]
  if(job==='plant'&&st.farmTime%5.6>1.88&&st.farmTime%5.6<2.2)return ['soil',0]
}
export function expressionFor(st){
  if(st.company)return 'chat'
  if(st.hobby?.felt)return st.hobby.felt(st.hobby)
  if(st.actW<.4||st.move>.18)return
  if(st.quayJob&&st.act==='look'&&st.shop?.u>.12&&st.shop.u<.85){
    if(st.shop.action==='welcome')return 'hello'
    if(['talk','neighbour','call'].includes(st.shop.action))return 'chat'
  }
  if(st.act==='hop'&&st.greeting)return 'happy'
  if(st.act==='wave'&&(st.friend||st.greeting))return 'hello'
  if(st.act==='laugh'||st.life?.fid==='laugh'||st.masaru?.face==='laugh'&&st.masaru.expression>.5)return 'laugh'
  if(st.act==='chat'||st.act==='play'&&st.friend)return st.act==='play'?'happy':'chat'
}
export function villageLife(ctx,sounds,recordings,radius,sample=sounds.sample,step){
  const previous=new WeakMap(),cool=new Map(),clips=hobbyClips(ctx,sample)
  let pending,next=0,blocked=false,lastStep=-Infinity,walker
  const stride={}
  function tick(L,w){
    const talk=w.__talk,now=ctx.currentTime
    if(!sounds.enabled()||L.inside||L.mode==='orbit'||L.loc==='train'||talk?.open||talk?.desk||w.__fishSt){
      pending=null;blocked=true;walker=null
      return
    }
    let best=0,nearest,close=.47
    function check(npc){
      if(!npc||!present(npc)){if(npc)previous.delete(npc);return}
      const st=npc.st,old=previous.get(npc)
      const distance=spatial(L.n,npc.n,null,radius,2.55).gain
      if(!distance){previous.delete(npc);return}
      if(step && st.pilot && st.move>.4 && !npc.indoors && Number.isFinite(st.phase) && distance>close){
        close=distance;nearest=npc
      }
      const event=contact(st),mark=event?.join(':'),mood=expressionFor(st)
      // Entering range halfway through a gesture must not replay its impact.
      if(!blocked&&old&&mark&&mark!==old.mark){
        const id=event[0],clip=clips.take(id),job=jobOf(st),pose=st.hobby?.pose
        if(clip||!recordedHobbies[id])
          sounds.play(id,npc.n,npc,()=>present(npc)&&jobOf(st)===job&&st.hobby?.pose===pose&&!st.service&&!st.company,clip)
      }
      previous.set(npc,{mark,mood})
      if(blocked||!mood||old?.mood===mood||distance<.22||distance<=best||now<next||now<cool.get(npc.key)||!Object.hasOwn(banks,npc.key))return
      best=distance
      pending={npc,mood,at:now}
    }
    for(const npc of w.__npcs||[])check(npc)
    for(const npc of talk?.locals||[])check(npc)
    check(talk?.keeper)
    // Follow the same foot-plant clock as Footprints. A change of walker,
    // skipped stride or interrupted conversation starts a fresh observation.
    if(walker!==nearest)stride.step=undefined
    walker=nearest
    if(nearest && footfall(stride,nearest.st.phase,FITTED_LAND) && now-lastStep>.24){
      const p=spatial(L.n,nearest.n,L.right,radius,1.35)
      if(p.gain>.06){
        step(nearest.n,p.pan,p.gain)
        lastStep=now
      }
    }
    blocked=false
    if(!pending)return
    const {npc,mood,at}=pending,key=npc.key
    const valid=()=>present(npc)&&expressionFor(npc.st)===mood
    if(now-at>.45||!valid()){pending=null;return}
    const clip=recordings.clip(key,mood)
    if(!clip)return key
    pending=null
    if(sounds.play('social',npc.n,npc,valid,clip)){
      next=now+1.8;cool.set(key,now+9)
    }
  }
  return {tick,reset(){pending=null;blocked=true;walker=null}}
}
