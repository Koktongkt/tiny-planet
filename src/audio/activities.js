// One mono sprite, owned by the gesture-unlocked audio graph. Slices have 100ms of guard silence.
const lengths={leaf:640,stone:625,twig:300,wool:910,water:650,mallet:550,mill:850,sizzle:1040,bowl:520,cast:500,reel:460,pour:1140,grass:810}
export const clips=new Map()
let cursor=0
for(const [name,ms] of Object.entries(lengths)){
  clips.set(name,{offset:cursor/1000,duration:ms/1000})
  cursor+=ms+100
}
// Alternate materials can always fall back to the original bank offline.
const details={
  log:'mallet',tray:'bowl',saw:'mallet',cloth:'wool',grind:'mill',metal:'bowl',bead:'stone',
  snip:'twig',fruit:'twig',drops:'pour',pluck:'reel',click:'reel',split:'twig',
}
export const fallback={...details,chop:'mallet',stir:'bowl',forge:'stone',sew:'wool',dough:'wool',soil:'grass',
  display:'bowl',paper:'leaf',gravel:'mill',wet:'water',sand:'grass'}
export function activityBank(ctx,bus,enabled,load=async signal=>{
  const response=await fetch(new URL('./activities.mp3',import.meta.url),{signal})
  if(!response.ok)throw Error('Activity sound bank unavailable')
  return ctx.decodeAudioData(await response.arrayBuffer())
},sample=()=>null){
  const controller=new AbortController(),voices=new Set(),recent=new Map()
  let buffer=null,disposed=false
  const ready=load(controller.signal).then(decoded=>{if(!disposed)buffer=decoded}).catch(()=>{})
  function take(name){
    const clip=clips.get(name)
    if(buffer&&clip)return {buffer,...clip}
  }
  function play(name,level=1,owner){
    if(disposed||!enabled()||ctx.state!=='running'||voices.size>=4)return false
    const now=ctx.currentTime
    if(now-(recent.get(name)??-1)<(name==='reel'?.46:.105))return false
    const alt=fallback[name]&&sample(name)
    const clip=alt||clips.get(fallback[name]||name)
    if(!clip||(!alt&&!buffer))return false
    recent.set(name,now)
    const node=ctx.createBufferSource(),gain=ctx.createGain()
    node.buffer=alt?.buffer||buffer
    node.owner=owner
    if(node.playbackRate)node.playbackRate.value=.97+Math.random()*.06
    gain.gain.value=(alt && details[name] ? .16 : .26)*level
    node.connect(gain);gain.connect(bus)
    const cleanup=()=>{node.disconnect();gain.disconnect();voices.delete(node);node.onended=null}
    node.onended=cleanup
    voices.add(node)
    node.start(now,clip.offset,clip.duration)
    return true
  }
  function stop(owner){
    for(const node of voices)if(!owner||node.owner===owner){
      node.stop()
      node.onended?.()
    }
  }
  function silence(){
    stop()
    recent.clear()
  }
  return {play,take,ready,stop,silence,dispose(){disposed=true;controller.abort();silence();buffer=null}}
}
