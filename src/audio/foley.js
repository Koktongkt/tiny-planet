import { cues } from './foleyIndex.js'
import { spatial } from './spatial.js'

const urls={fauna:new URL('./fauna.mp3',import.meta.url),village:new URL('./village.mp3',import.meta.url)}
// Minimum spacing between individuals, then between calls by the same animal.
const limits={
  bleat:[1.2,6],graze:[2,6],song:[1.5,7],quack:[2,6],croak:[2.4,9],
  monkey:[2,7],squirrel:[3,8],gull:[3,9],peep:[1.1,5],splash:[.45,1.2],wing:[1,3],nut:[1,5]
}
export function nextTake(count,previous,random=Math.random){
  if(count===1)return 0
  if(previous==null)return Math.floor(random()*count)
  return (previous+1+Math.floor(random()*(count-1)))%count
}
export function foley(ctx,buses,radius,enabled){
  const live=new Set(),buffers={},last={},next={},actors=new WeakMap()
  const controller=new AbortController()
  let listener,scale=1,quiet=false,voiceUntil=0
  const ready=Promise.all(Object.entries(urls).map(async([id,url])=>{
    try{
      const res=await fetch(url,{signal:controller.signal})
      if(!res.ok)return
      const buf=await ctx.decodeAudioData(await res.arrayBuffer())
      if(!controller.signal.aborted)buffers[id]=buf
    }catch{ /* Missed events never queue up for later. */ }
  }))
  function stop(v){
    if(!live.delete(v))return
    v.g.gain.setTargetAtTime(0,ctx.currentTime,.006)
    v.s.stop(ctx.currentTime+.025)
  }
  function silence(){for(const v of live)stop(v)}
  function place(n,range){
    if(!listener||listener.inside||listener.mode==='orbit'||listener.loc==='train'||!enabled()||ctx.state!=='running')return
    const p=spatial(listener.n,n,listener.right,radius,range)
    if(p.gain>.035)return p
  }
  function move(v,p){
    if(v.fadeAt!=null&&ctx.currentTime>=v.fadeAt)return
    const gain=v.level*(v.social?1:scale)*p.gain*(quiet ? .38 : 1)
    v.audibility=gain
    v.g.gain.setTargetAtTime(gain,ctx.currentTime,.016)
    v.pan?.pan.setTargetAtTime(p.pan,ctx.currentTime,.04)
  }
  function tick(L,focus,level=1){
    scale=level
    listener=L;quiet=focus
    for(const v of live){
      const p=place(v.n,v.range)
      if(!p||v.social&&quiet||v.active&&!v.active())stop(v)
      else move(v,p)
    }
  }
  function play(id,n,owner,active,clip){
    // A neighbour's gesture has its own clock. Sachi singing must never
    // consume the cooldown, take or speaker channel of a nearby songbird.
    const social=id==='social',wild=clip?!!clip.animal:Object.hasOwn(limits,id),bank=wild?'fauna':'village'
    const key=clip?.level?'moment:'+id:id
    const range=social?2.15:['graze','nut','write','brush','dip','page','tap'].includes(id)?1.35:wild?3.45:2.55
    const t=ctx.currentTime,buffer=clip?.buffer||buffers[bank]
    if(!buffer||!owner||controller.signal.aborted||social&&(quiet||t<voiceUntil))return false
    const p=place(n,range)
    if(!p||t<next[key]||t<actors.get(owner)?.[key])return false
    if(live.size>=4){
      if(!social)return false
      let weakest
      for(const v of live)if(!v.social&&(!weakest||v.audibility<weakest.audibility))weakest=v
      if(!weakest)return false
      stop(weakest)
    }
    const spans=cues[bank][id]
    if(!clip&&!spans)return false
    const take=clip?0:nextTake(spans.length,last[id])
    const [offset,duration]=clip?[clip.offset,clip.duration]:spans[take]
    const s=ctx.createBufferSource(),g=ctx.createGain(),pan=ctx.createStereoPanner?.()
    s.buffer=buffer;s.playbackRate.value=social?1:.956+Math.random()*.088
    g.gain.value=0;s.connect(g)
    if(pan)g.connect(pan)
    ;(pan||g).connect(wild?buses.animals:buses.villagers)
    const v={s,g,pan,n,range,active,social,level:clip?.level ?? (social ? .33 : wild ? .42 : .32)}
    s.onended=()=>{live.delete(v);s.disconnect();g.disconnect();pan?.disconnect()}
    move(v,p)
    if(clip?.fade){
      v.fadeAt=t+duration/s.playbackRate.value-.065
      g.gain.setTargetAtTime(0,v.fadeAt,.012)
    }
    live.add(v);s.start(t,offset,duration)
    if(!clip)last[id]=take
    const [group,individual]=limits[key]||[.28,.38]
    next[key]=t+group
    const cool=actors.get(owner)||{}
    cool[key]=t+individual;actors.set(owner,cool)
    if(social)voiceUntil=t+Math.max(1.55,duration+.35)
    return true
  }
  function sample(name){
    const bank=Object.hasOwn(cues.fauna,name)?'fauna':'village'
    if(!Object.hasOwn(cues[bank],name))return
    const spans=cues[bank][name],buffer=buffers[bank]
    if(!buffer)return
    const [offset,duration]=spans[last[name]=nextTake(spans.length,last[name])]
    return {buffer,offset,duration}
  }
  return {ready,enabled,tick,play,sample,silence,dispose(){controller.abort();silence();listener=null;delete buffers.fauna;delete buffers.village}}
}
