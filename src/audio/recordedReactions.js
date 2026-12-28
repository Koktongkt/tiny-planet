import { banks, order } from './reactionIndex.js'

// A compact mono sprite per resident. Fetch only the nearest speaker, and
// keep at most two decoded sprites while walking between conversations.
const urls = import.meta.glob('./reactions/*.mp3', { eager:true, query:'?url', import:'default' })
export function recordedReactions(ctx) {
  const cache = new Map(), retryAt = new Map()
  // Keep only small take IDs across evictions, never decoded audio.
  const alternateNext = new Set()
  let request
  function cancel() {
    request?.controller.abort()
    request = null
  }
  function warm(key) {
    if (key === request?.key) return request?.promise
    cancel()
    if (!Object.hasOwn(banks,key) || cache.has(key) || Date.now() < retryAt.get(key)) return
    const controller = new AbortController()
    const url = urls['./reactions/'+banks[key].name+'.mp3']
    const promise = fetch(url,{signal:controller.signal}).then(r=>{
      if (!r.ok) throw Error('Voice unavailable')
      return r.arrayBuffer()
    }).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
      if (controller.signal.aborted) return
      if (cache.size>=2) cache.delete(cache.keys().next().value)
      cache.set(key,buffer)
    }).catch(()=>{ if (!controller.signal.aborted) retryAt.set(key,Date.now()+10000) }).finally(()=>{ if (request?.controller===controller) request=null })
    request={key,controller,promise}
    return promise
  }
  function clip(key,feeling) {
    const buffer=cache.get(key)
    if (!buffer) return
    const bank=banks[key]
    let span=bank.spans[order.indexOf(feeling)]
    if (!span) return
    const alt=bank.alternates?.[feeling]
    if (alt) {
      const id=key+'/'+feeling
      if (alternateNext.delete(id)) span=alt
      else alternateNext.add(id)
    }
    return {buffer,offset:span[0],duration:span[1]}
  }
  return { warm, clip, dispose(){ cancel();cache.clear();retryAt.clear();alternateNext.clear() } }
}
