import { voices, renderVoice, sampleRate } from './villagerVoices.js'
import { spatial } from './spatial.js'

export function expression(lines, page) {
  const text = lines?.pages?.[page] || ''
  if (lines?.gift) return ({love:'happy',like:'happy',dislike:'sad',neutral:'chat'})[lines.gift] || 'chat'
  if (!page) return 'hello'
  if (/\b(ha ha|hehe|heh|giggl\w*|tickles|laugh\w*|funny)\b/i.test(text)) return 'laugh'
  if (/\b(oops|oh!|wow|goodness|whoa|surprise)\b|!\?/.test(text.toLowerCase())) return 'surprise'
  if (/\b(sorry|sad|disappointed|miss you|too bad)\b/i.test(text)) return 'sad'
  if (text.includes('?')) return 'curious'
  if (text.includes('!')) return 'happy'
  return 'chat'
}

export function dialogueVoice(ctx, bus, radius, enabled, recordings) {
  let live, actor, lines, page, last = -Infinity, bye, take = 0
  const cache = new Map()
  let serial=0, currentPlace
  function stop() {
    serial++
    if (!live) return
    const t = ctx.currentTime
    live.g.gain.setTargetAtTime(0,t,.006)
    live.source.stop(t+.025)
    live = null
  }
  function play(speaker, feeling, place) {
    const key=speaker.key
    const clip=recordings?.clip(key, feeling)
    const variant = take++ % 3
    const id = key+'/'+feeling+'/'+variant
    let buffer = clip?.buffer || cache.get(id)
    if (!buffer) {
      const x = renderVoice(key, feeling, variant)
      buffer = ctx.createBuffer(1,x.length,sampleRate)
      buffer.getChannelData(0).set(x)
      if (cache.size >= 16) cache.delete(cache.keys().next().value)
      cache.set(id,buffer)
    }
    const source = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner?.()
    source.buffer = buffer
    source.connect(g)
    if (p) { g.connect(p); p.connect(bus); p.pan.value = place.pan*.65 }
    else g.connect(bus)
    g.gain.value = .59*place.gain
    live = {source,g,p,actor:speaker}
    source.onended = () => {
      if (live?.source === source) live = null
      source.disconnect(); g.disconnect(); p?.disconnect()
    }
    last = ctx.currentTime
    if (clip) source.start(last,clip.offset,clip.duration)
    else source.start(last)
  }
  function tick(T,L,socialKey) {
    const who = T?.open || null
    const allowed = enabled() && !L.inside && L.mode !== 'orbit'
    const loading = recordings?.warm(allowed ? who?.key || socialKey || T?.near?.key : null)
    const closing = !who && T?.farewell && T.farewell !== bye && T.farewell === actor?.key
    const changed = who !== actor || lines !== T?.lines || page !== T?.page
    const starting = who && (who !== actor || lines !== T?.lines)
    const previous = actor
    actor = who; page = T?.page; lines = T?.lines; bye = T?.farewell
    const speaker = who || (closing ? previous : live?.actor)
    if (!who && !closing && changed) { stop(); return }
    if (!speaker || !Object.hasOwn(voices,speaker.key) || !allowed || speaker.ready === false || speaker.obj?.visible === false) {
      stop()
      return
    }
    const place = spatial(L.n,speaker.n || speaker.obj?.position,L.right,radius,2.8)
    currentPlace = place
    if (!place.gain) { stop(); return }
    if (live) {
      live.g.gain.setTargetAtTime(.59*place.gain,ctx.currentTime,.06)
      live.p?.pan.setTargetAtTime(place.pan*.65,ctx.currentTime,.06)
    }
    if (!changed && !closing) return

    if (!starting && ctx.currentTime-last < .39) {
      if (!who || !live) stop()
      return
    }
    stop()
    const feeling = closing ? 'bye' : expression(lines,page)
    const ticket = serial
    let started=false
    const start = () => {
      if (!started && ticket === serial && enabled()) { started=true; play(speaker,feeling,currentPlace) }
    }
    if (!loading) start()
    else {
      last = ctx.currentTime
      // Bound first-contact latency, even on an offline or slow connection.
      const timeout = setTimeout(start,220)
      loading.then(()=>{
        clearTimeout(timeout)
        if (ticket === serial && !live) start()
      })
    }
  }
  return { tick, stop, dispose() { stop(); recordings?.dispose(); cache.clear() } }
}
