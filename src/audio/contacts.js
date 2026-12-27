import {spans} from './contactIndex.js'
import {nextTake} from './foley.js'

// One decoded bank for the new ground and hand contacts. The two consumers
// route slices to different controls and own their own playback lifetimes.
export function contactBank(ctx,load=async signal=>{
  const r=await fetch(new URL('./contacts.mp3',import.meta.url),{signal})
  if(!r.ok)throw Error('Contact audio unavailable')
  return ctx.decodeAudioData(await r.arrayBuffer())
}){
  const controller=new AbortController(),last={}
  let buffer
  const ready=load(controller.signal).then(b=>{if(!controller.signal.aborted)buffer=b}).catch(()=>{})
  function take(name){
    const list=spans[name]
    if(!buffer||!list)return
    const index=last[name]=nextTake(list.length,last[name])
    const [offset,duration]=list[index]
    return {buffer,offset,duration}
  }
  return {take,ready,dispose(){controller.abort();buffer=null}}
}
