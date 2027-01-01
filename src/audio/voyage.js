import {travelDetail} from './travelDetail.js'
import {spans} from './voyageIndex.js'
import {nextTake} from './foley.js'

// A quarter turn before maximum dip the blades enter the lake.
// Sample the unwrapped angle, never queue missed strikes after a pause.
export function voyageMotion(play,wake){
  let lastRow,beat,mode,driving
  return function tick(player,enabled){
    const row=enabled&&player?.rowing
    const sea=enabled&&player?.sailing&&player.skiff
    const stroke=row&&Math.floor((row.phase+Math.PI/2)/(2*Math.PI))
    const drive=row&&row.castOff===1&&row.fold<.2&&row.power>.15
    if(drive){
      if(row===lastRow&&driving?stroke===beat+1:row.phase<.5)play('oar',.62*row.power)
    }
    if(sea?.mode==='launch'&&mode==='boarded')play('dock',.38)
    if(sea?.mode==='ashore'&&mode==='dock')play('dock',.64)
    const speed=row?row.speed*.43:sea?Math.abs(sea.v):0
    wake(Math.min(1,speed),!!sea)
    lastRow=row
    driving=drive
    beat=stroke
    mode=sea?.mode
  }
}

export function voyage(ctx,bus,sample,ground){
  const detail=travelDetail(ctx,bus,sample,ground)
  const live=new Set(),last={}
  let buffer,loop,request,retry=0,until=0,disposed=false
  const motion=voyageMotion(play,wake)
  function tick(player,enabled,nearWater=false,bike,focused=false){
    if(disposed)return
    detail.tick(enabled&&!focused?player:null,bike)
    const now=ctx.currentTime
    if(enabled&&(nearWater||player?.rowing||player?.sailing)){
      until=now+18
      if(!buffer&&!request&&now>=retry){
        const r=request=new AbortController()
        fetch(new URL('./voyage.mp3',import.meta.url),{signal:r.signal})
          .then(res=>{if(!res.ok)throw Error('Boat audio unavailable');return res.arrayBuffer()})
          .then(data=>ctx.decodeAudioData(data))
          .then(b=>{if(request===r)buffer=b})
          .catch(()=>{if(!r.signal.aborted)retry=ctx.currentTime+10})
          .finally(()=>{if(request===r)request=null})
      }
    }else if(!enabled||now>until)release()
    motion(player,enabled)
  }
  function release(){
    request?.abort()
    request=null
    buffer=null
  }
  function play(key,level){
    if(!buffer)return
    const takes=spans[key]
    const [off,len]=takes[last[key]=nextTake(takes.length,last[key])]
    const s=ctx.createBufferSource(),g=ctx.createGain()
    const voice={s,g}
    s.buffer=buffer
    g.gain.value=level
    s.connect(g);g.connect(bus)
    live.add(voice)
    s.onended=()=>{live.delete(voice);s.disconnect();g.disconnect()}
    if(key==='hull'){
      s.loop=true;s.loopStart=off;s.loopEnd=off+len
      s.start(ctx.currentTime,off)
    }else s.start(ctx.currentTime,off,len)
    return voice
  }
  function wake(speed,sea){
    const t=ctx.currentTime
    if(speed>.015){
      loop??=play('hull',0)
      loop?.g.gain.setTargetAtTime(.41*speed,t,.15)
      loop?.s.playbackRate.setTargetAtTime((sea?.64:.86)+.32*speed,t,.22)
    }else if(loop){
      loop.g.gain.setTargetAtTime(0,t,.065)
      loop.s.stop(t+.34)
      loop=null
    }
  }
  function silence(){
    detail.stop()
    release()
    for(const {s,g} of live){s.stop();s.disconnect();g.disconnect()}
    live.clear();loop=null
    motion(null,false)
  }
  return {tick,play,silence,dispose(){disposed=true;silence()}}
}
