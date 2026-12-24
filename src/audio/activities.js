// One mono sprite, owned by the gesture-unlocked audio graph. Slices have 100ms of guard silence.
const lengths={leaf:640,stone:625,twig:300,wool:910,water:650,mallet:550,mill:850,sizzle:1040,bowl:520,cast:500,reel:460,pour:1140,grass:810}
export const clips=new Map()
let cursor=0
for(const [name,ms] of Object.entries(lengths)){
  clips.set(name,{offset:cursor/1000,duration:ms/1000})
  cursor+=ms+100
}
export function activityBank(ctx,bus,enabled,load=async signal=>{
  const response=await fetch(new URL('./activities.mp3',import.meta.url),{signal})
  if(!response.ok)throw Error('Activity sound bank unavailable')
  return ctx.decodeAudioData(await response.arrayBuffer())
}){
  const controller=new AbortController(),voices=new Set(),recent=new Map()
  let buffer=null,disposed=false
  const ready=load(controller.signal).then(decoded=>{if(!disposed)buffer=decoded}).catch(()=>{})
  function play(name,level=1){
    const clip=clips.get(name)
    if(!clip||!buffer||disposed||!enabled()||ctx.state!=='running'||voices.size>=4)return false
    const now=ctx.currentTime
    if(now-(recent.get(name)??-1)<(name==='reel'?.46:.105))return false
    recent.set(name,now)
    const node=ctx.createBufferSource(),gain=ctx.createGain()
    node.buffer=buffer
    gain.gain.value=.26*level
    node.connect(gain);gain.connect(bus)
    const cleanup=()=>{node.disconnect();gain.disconnect();voices.delete(node);node.onended=null}
    node.onended=cleanup
    voices.add(node)
    node.start(now,clip.offset,clip.duration)
    return true
  }
  function silence(){
    for(const node of voices){node.stop();node.onended?.()}
    recent.clear()
  }
  return {play,ready,silence,dispose(){disposed=true;controller.abort();silence();buffer=null}}
}
